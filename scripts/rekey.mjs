#!/usr/bin/env node
/**
 * Rotates the vault Master Key and sets new calendar + preview passwords
 * directly on the encrypted vault/ directory (no unencrypted source folder needed!).
 *
 * Usage:
 *   npm run rekey
 *   # or non-interactive:
 *   OLD_PASSWORD="..." NEW_CALENDAR_PASSWORD="..." NEW_PREVIEW_PASSWORD="..." npm run rekey
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = path.resolve(import.meta.dirname, '..');
const VAULT_DIR = path.join(ROOT, 'vault');
const PBKDF2_ITERATIONS = 310000;

function deriveKey(password, salt, iterations) {
  return crypto.pbkdf2Sync(Buffer.from(password, 'utf8'), salt, iterations, 32, 'sha256');
}

function aesGcmEncrypt(keyBuf, plaintextBuf) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]);
}

function aesGcmDecrypt(keyBuf, blobBuf) {
  const iv = blobBuf.subarray(0, 12);
  const tag = blobBuf.subarray(blobBuf.length - 16);
  const ciphertext = blobBuf.subarray(12, blobBuf.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function unwrapMasterKey(meta, password) {
  for (const slotName of ['calendar', 'preview']) {
    const slot = meta.slots[slotName];
    try {
      const salt = Buffer.from(slot.salt, 'base64');
      const kek = deriveKey(password, salt, meta.iterations);
      const plain = aesGcmDecrypt(kek, Buffer.from(slot.wrapped, 'base64'));
      const parsed = JSON.parse(plain.toString('utf8'));
      return Buffer.from(parsed.masterKey, 'base64');
    } catch {
      // Try next slot
    }
  }
  return null;
}

function wrapMasterKey(masterKeyBuf, password, mode) {
  const salt = crypto.randomBytes(16);
  const kek = deriveKey(password, salt, PBKDF2_ITERATIONS);
  const payload = Buffer.from(
    JSON.stringify({ masterKey: masterKeyBuf.toString('base64'), mode }),
    'utf8'
  );
  return {
    salt: salt.toString('base64'),
    wrapped: aesGcmEncrypt(kek, payload).toString('base64'),
  };
}

async function main() {
  const metaPath = path.join(VAULT_DIR, 'vault-meta.json');
  if (!fs.existsSync(metaPath)) {
    console.error('Virhe: vault/vault-meta.json ei löytynyt.');
    process.exit(1);
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));

  let oldPassword = process.env.OLD_PASSWORD;
  let newCal = process.env.NEW_CALENDAR_PASSWORD;
  let newPrev = process.env.NEW_PREVIEW_PASSWORD;

  if (!oldPassword || !newCal || !newPrev) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!oldPassword) {
        oldPassword = (await rl.question('Nykyinen salasana (kalenteri tai esikatselu): ')).trim();
      }
      if (!newCal) {
        newCal = (await rl.question('Uusi kalenterin salasana (vaimolle): ')).trim();
      }
      if (!newPrev) {
        newPrev = (await rl.question('Uusi esikatselutilan salasana (sinulle): ')).trim();
      }
    } finally {
      rl.close();
    }
  }

  if (!newCal || !newPrev || newCal === newPrev) {
    console.error('Virhe: Molemmat uudet salasanat vaaditaan ja niiden täytyy olla erilaiset.');
    process.exit(1);
  }

  const oldMasterKey = unwrapMasterKey(meta, oldPassword);
  if (!oldMasterKey) {
    console.error('Virhe: Nykyinen salasana ei täsmännyt.');
    process.exit(1);
  }

  // Rotate to a brand-new 256-bit master key and re-encrypt every .enc file
  const newMasterKey = crypto.randomBytes(32);

  const encFiles = ['teas.enc', ...Object.values(meta.images).map((i) => i.file)];
  for (const filename of encFiles) {
    const fullPath = path.join(VAULT_DIR, filename);
    const decrypted = aesGcmDecrypt(oldMasterKey, fs.readFileSync(fullPath));
    const reencrypted = aesGcmEncrypt(newMasterKey, decrypted);
    fs.writeFileSync(fullPath, reencrypted);
  }

  meta.iterations = PBKDF2_ITERATIONS;
  meta.updatedAt = new Date().toISOString();
  meta.slots = {
    calendar: wrapMasterKey(newMasterKey, newCal, 'calendar'),
    preview: wrapMasterKey(newMasterKey, newPrev, 'preview'),
  };

  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
  console.log(`Valmis! Master-avain vaihdettu ja ${encFiles.length} tiedostoa uudelleensalattu.`);
  console.log('Muista viedä muutokset GitHubiin: git add vault/ && git commit -m "Vaihda kalenterin salasanat" && git push');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
