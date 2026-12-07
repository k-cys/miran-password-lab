// Attacker scenarios and guess rates used for every crack-time estimate in the lab.
// Edit this one file to update the numbers. Each value carries its source and as-of date,
// and the UI shows them in the "assumptions" panel.
//
// All rates are order-of-magnitude figures for teaching. Real attackers vary.

export const ASSUMPTIONS_AS_OF = '2026-12-07';

export const SCENARIOS = Object.freeze([
  {
    id: 'online_lockout',
    kind: 'lockout',
    attemptLimit: 100,
    source: {
      label: 'NIST SP 800-63B rev. 4 (Authenticators): accounts must be disabled after no more than 100 consecutive failed attempts',
      url: 'https://pages.nist.gov/800-63-4/sp800-63b/authenticators',
    },
  },
  {
    id: 'online',
    kind: 'rate',
    guessesPerSecond: 10,
    source: {
      label: 'Classroom assumption for an unprotected login form (network round-trip bound), as used by zxcvbn',
      url: 'https://github.com/dropbox/zxcvbn',
    },
  },
  {
    id: 'sha256',
    kind: 'rate',
    guessesPerSecond: 2.2e11,
    source: {
      label: '8 x RTX 5090: about 221 billion SHA-256 hashes per second (Specops research, reported by CyberInsider, July 2026)',
      url: 'https://cyberinsider.com/argon2-algorithm-dramatically-slows-password-cracking-by-high-end-gpus/',
    },
  },
  {
    id: 'bcrypt',
    kind: 'rate',
    guessesPerSecond: 4.6e4,
    source: {
      label: '1 x RTX 4090: 184,000 bcrypt per second at cost 5 (hashcat 6.2.6). Cost 10 is 32 times slower (about 5,750), times 8 GPUs',
      url: 'https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd',
    },
  },
  {
    id: 'argon2id',
    kind: 'rate',
    guessesPerSecond: 500,
    source: {
      label: '8 x RTX 5090: about 490 Argon2id hashes per second (Specops research, 2026; parameters not published)',
      url: 'https://cyberinsider.com/argon2-algorithm-dramatically-slows-password-cracking-by-high-end-gpus/',
    },
  },
]);

/** Scenario by id. */
export function scenario(id) {
  return SCENARIOS.find((s) => s.id === id);
}

// Rig used in stage 5 to extrapolate brute force beyond this device.
export const FAST_HASH_RIG_RATE = scenario('sha256').guessesPerSecond;

// Safety limits for the in-browser simulations.
export const LIMITS = Object.freeze({
  dictionaryMaxCandidates: 250000,
  dictionaryMaxSeconds: 30,
  bruteForceMaxLength: 4,
  bruteForceMaxSeconds: 30,
});
