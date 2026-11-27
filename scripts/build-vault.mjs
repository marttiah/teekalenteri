#!/usr/bin/env node
/**
 * Encrypts .vault-source/teas.json and .vault-source/images/day-01.webp..day-24.webp
 * into vault/ using AES-256-GCM envelope encryption with PBKDF2-SHA256 key wrapping.
 *
 * Usage:
 *   CALENDAR_PASSWORD="..." PREVIEW_PASSWORD="..." node scripts/build-vault.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, '.vault-source');
const IMG_DIR = path.join(SRC_DIR, 'images');
const OUT_DIR = path.join(ROOT, 'vault');

const PBKDF2_ITERATIONS = 310000;

function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(
    Buffer.from(password, 'utf8'),
    salt,
    PBKDF2_ITERATIONS,
    32,
    'sha256'
  );
}

/**
 * Encrypts plaintext Buffer with AES-256-GCM.
 * Output binary layout: [12-byte IV][ciphertext][16-byte GCM auth tag]
 * Note: Web Crypto API's SubtleCrypto.decrypt expects ciphertext||tag directly.
 */
function aesGcmEncrypt(keyBuf, plaintextBuf) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]);
}

function wrapMasterKey(masterKeyBuf, password, mode) {
  const salt = crypto.randomBytes(16);
  const kek = deriveKey(password, salt);
  const payload = Buffer.from(
    JSON.stringify({
      masterKey: masterKeyBuf.toString('base64'),
      mode,
    }),
    'utf8'
  );
  const wrapped = aesGcmEncrypt(kek, payload);
  return {
    salt: salt.toString('base64'),
    wrapped: wrapped.toString('base64'),
  };
}

async function main() {
  if (!fs.existsSync(path.join(SRC_DIR, 'teas.json'))) {
    console.error('Virhe: .vault-source/teas.json ei löytynyt.');
    process.exit(1);
  }

  let calendarPassword = process.env.CALENDAR_PASSWORD;
  let previewPassword = process.env.PREVIEW_PASSWORD;

  if (!calendarPassword || !previewPassword) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!calendarPassword) {
        calendarPassword = (await rl.question('Anna kalenterin salasana (vaimolle): ')).trim();
      }
      if (!previewPassword) {
        previewPassword = (await rl.question('Anna esikatselutilan salasana (sinulle): ')).trim();
      }
    } finally {
      rl.close();
    }
  }

  if (!calendarPassword || !previewPassword) {
    console.error('Virhe: Molemmat salasanat tarvitaan.');
    process.exit(1);
  }
  if (calendarPassword === previewPassword) {
    console.error('Virhe: Kalenterin salasanan ja esikatselusalasanan tulee olla erilaiset.');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Generate fresh 256-bit Master Content Key
  const masterKey = crypto.randomBytes(32);

  // Encrypt teas.json
  const teasRaw = fs.readFileSync(path.join(SRC_DIR, 'teas.json'));
  const teasData = JSON.parse(teasRaw.toString('utf8'));
  const teasEnc = aesGcmEncrypt(masterKey, teasRaw);
  fs.writeFileSync(path.join(OUT_DIR, 'teas.enc'), teasEnc);

  // Encrypt all 24 day images
  const imageManifest = {};
  for (let day = 1; day <= 24; day++) {
    const dd = String(day).padStart(2, '0');
    const webpPath = path.join(IMG_DIR, `day-${dd}.webp`);
    const jpgPath = path.join(IMG_DIR, `day-${dd}.jpg`);
    let srcFile = null;
    let mime = 'image/webp';
    if (fs.existsSync(webpPath)) {
      srcFile = webpPath;
      mime = 'image/webp';
    } else if (fs.existsSync(jpgPath)) {
      srcFile = jpgPath;
      mime = 'image/jpeg';
    } else {
      console.error(`Virhe: Päivän ${day} kuvaa ei löytynyt (${webpPath})`);
      process.exit(1);
    }

    const rawImg = fs.readFileSync(srcFile);
    const encImg = aesGcmEncrypt(masterKey, rawImg);
    const outName = `day-${dd}.enc`;
    fs.writeFileSync(path.join(OUT_DIR, outName), encImg);
    imageManifest[day] = { file: outName, mime, bytes: rawImg.length };
  }

  // Write vault metadata (contains ONLY salts, iterations, and wrapped master keys)
  const meta = {
    version: 1,
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    calendarYear: teasData.calendarYear || 2026,
    updatedAt: new Date().toISOString(),
    images: imageManifest,
    slots: {
      calendar: wrapMasterKey(masterKey, calendarPassword, 'calendar'),
      preview: wrapMasterKey(masterKey, previewPassword, 'preview'),
    },
  };

  fs.writeFileSync(
    path.join(OUT_DIR, 'vault-meta.json'),
    JSON.stringify(meta, null, 2) + '\n'
  );

  console.log(`Valmis! Salattu 24 teetä ja 24 kuvitusta kansioon vault/ (AES-256-GCM, ${PBKDF2_ITERATIONS} PBKDF2-kierrosta).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
