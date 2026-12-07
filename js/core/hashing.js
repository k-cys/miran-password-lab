// Hashing helpers for the attack simulations.
//
// The lab hashes the fictional account's password with plain, unsalted SHA-256 ON PURPOSE:
// it models a badly stored, leaked database so learners can see why fast hashes are unsafe.
// Real systems must use Argon2id (or bcrypt for legacy systems) with a unique salt.

const encoder = new TextEncoder();

/** SHA-256 of a UTF-8 string, as lowercase hex (Web Crypto). */
export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return bytesToHex(new Uint8Array(digest));
}

export function bytesToHex(bytes) {
  let hex = '';
  for (const b of bytes) hex += b.toString(16).padStart(2, '0');
  return hex;
}

/** Hex string -> 8 big-endian 32-bit words (for fast comparison). */
export function hexToWords(hex) {
  const words = new Uint32Array(8);
  for (let i = 0; i < 8; i += 1) words[i] = parseInt(hex.slice(i * 8, i * 8 + 8), 16) >>> 0;
  return words;
}

// ---------------------------------------------------------------------------
// Fast synchronous SHA-256 for short inputs (up to 55 bytes = one 64-byte block).
// Used by the brute-force worker, where calling Web Crypto per guess would be too slow.
// ---------------------------------------------------------------------------
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);
const W = new Uint32Array(64);
const OUT = new Uint32Array(8);

/**
 * SHA-256 of `len` bytes in `bytes` (len <= 55). Returns a shared Uint32Array(8):
 * copy it if you need to keep it.
 */
export function sha256ShortSync(bytes, len) {
  if (len > 55) throw new RangeError('sha256ShortSync handles at most 55 bytes');
  W.fill(0, 0, 16);
  for (let i = 0; i < len; i += 1) W[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  W[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
  W[15] = len * 8;
  for (let i = 16; i < 64; i += 1) {
    const w15 = W[i - 15];
    const w2 = W[i - 2];
    const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
    const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = H0[0]; let b = H0[1]; let c = H0[2]; let d = H0[3];
  let e = H0[4]; let f = H0[5]; let g = H0[6]; let h = H0[7];
  for (let i = 0; i < 64; i += 1) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const ch = (e & f) ^ (~e & g);
    const t1 = (h + S1 + ch + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0;
    d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  OUT[0] = (H0[0] + a) >>> 0; OUT[1] = (H0[1] + b) >>> 0; OUT[2] = (H0[2] + c) >>> 0;
  OUT[3] = (H0[3] + d) >>> 0; OUT[4] = (H0[4] + e) >>> 0; OUT[5] = (H0[5] + f) >>> 0;
  OUT[6] = (H0[6] + g) >>> 0; OUT[7] = (H0[7] + h) >>> 0;
  return OUT;
}

/** Convenience: synchronous SHA-256 hex of a short ASCII string (tests and demos). */
export function sha256ShortHex(text) {
  const bytes = encoder.encode(text);
  const words = sha256ShortSync(bytes, bytes.length);
  let hex = '';
  for (const w of words) hex += w.toString(16).padStart(8, '0');
  return hex;
}
