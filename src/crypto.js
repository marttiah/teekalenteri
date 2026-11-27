/**
 * Browser-side AES-256-GCM envelope decryption using the native Web Crypto API.
 * Matches scripts/build-vault.mjs & scripts/rekey.mjs byte-for-byte.
 */

const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function deriveKek(password, saltBytes, iterations) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

/**
 * Decrypts [12-byte IV][ciphertext + 16-byte GCM auth tag]
 */
async function aesGcmDecrypt(cryptoKey, packedBytes) {
  const iv = packedBytes.slice(0, 12);
  const ciphertextWithTag = packedBytes.slice(12);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    ciphertextWithTag
  );
  return new Uint8Array(plainBuf);
}

export class TeaVault {
  constructor() {
    this.meta = null;
    this.masterKey = null;
    this.mode = null; // 'calendar' | 'preview'
    this.imageUrlCache = new Map();
  }

  async loadMeta() {
    if (this.meta) return this.meta;
    const res = await fetch('./vault/vault-meta.json', { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error('Holvin metatietoja ei voitu ladata.');
    }
    this.meta = await res.json();
    return this.meta;
  }

  /**
   * Attempts to unlock either the calendar slot or the preview slot with the given password.
   * Returns { mode, teasData } on success, or throws on wrong password.
   */
  async unlock(password) {
    const meta = await this.loadMeta();
    const cleaned = password.trim();
    if (!cleaned) {
      throw new Error('Kirjoita salasana.');
    }

    let unwrapped = null;
    for (const slotKey of ['calendar', 'preview']) {
      const slot = meta.slots?.[slotKey];
      if (!slot) continue;
      try {
        const salt = base64ToBytes(slot.salt);
        const kek = await deriveKek(cleaned, salt, meta.iterations);
        const plainBytes = await aesGcmDecrypt(kek, base64ToBytes(slot.wrapped));
        unwrapped = JSON.parse(textDecoder.decode(plainBytes));
        break;
      } catch {
        // Wrong password for this slot — continue checking the other slot
      }
    }

    if (!unwrapped || !unwrapped.masterKey) {
      throw new Error('Salasana ei täsmännyt. Tarkista kirjoitusasu ja yritä uudelleen.');
    }

    const masterRaw = base64ToBytes(unwrapped.masterKey);
    this.masterKey = await crypto.subtle.importKey(
      'raw',
      masterRaw,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    this.mode = unwrapped.mode === 'preview' ? 'preview' : 'calendar';

    const teasRes = await fetch('./vault/teas.enc', { cache: 'no-cache' });
    if (!teasRes.ok) {
      throw new Error('Salattuja teetietoja ei voitu ladata.');
    }
    const teasBytes = new Uint8Array(await teasRes.arrayBuffer());
    const teasPlain = await aesGcmDecrypt(this.masterKey, teasBytes);
    const teasData = JSON.parse(textDecoder.decode(teasPlain));

    return { mode: this.mode, teasData, meta };
  }

  /**
   * Lazily fetches and decrypts a single day's vintage illustration into an object URL.
   */
  async getDayImageUrl(day) {
    if (!this.masterKey || !this.meta) {
      throw new Error('Holvi on lukittu.');
    }
    if (this.imageUrlCache.has(day)) {
      return this.imageUrlCache.get(day);
    }

    const info = this.meta.images?.[String(day)];
    if (!info) {
      throw new Error(`Päivän ${day} kuvitusta ei löytynyt.`);
    }

    const res = await fetch(`./vault/${info.file}`);
    if (!res.ok) {
      throw new Error(`Päivän ${day} kuvituksen lataus epäonnistui.`);
    }
    const encBytes = new Uint8Array(await res.arrayBuffer());
    const imgBytes = await aesGcmDecrypt(this.masterKey, encBytes);
    const blob = new Blob([imgBytes], { type: info.mime || 'image/webp' });
    const url = URL.createObjectURL(blob);
    this.imageUrlCache.set(day, url);
    return url;
  }

  lock() {
    for (const url of this.imageUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.imageUrlCache.clear();
    this.masterKey = null;
    this.mode = null;
  }
}
