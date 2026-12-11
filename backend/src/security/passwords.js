import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
// N = 2^15, r = 8, p = 1: about 32 MB and some tens of milliseconds per hash
const N = 32768, R = 8, P = 1, KEY_LENGTH = 64, MAX_MEMORY = 64 * 1024 * 1024;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, { N, r: R, p: P, maxmem: MAX_MEMORY });
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const [kind, n, r, p, salt, expected] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !salt || !expected) return false;
  const want = Buffer.from(expected, 'base64');
  const key = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), want.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: MAX_MEMORY });
  return key.length === want.length && timingSafeEqual(key, want);
}

// A hash of a random password: checked against when the email is unknown, so a wrong email takes as long as a
// wrong password and the response time does not reveal which accounts exist.
let decoy = null;
export const decoyHash = async () => decoy || (decoy = await hashPassword(randomBytes(16).toString('hex')));
