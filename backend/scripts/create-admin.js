// Creates an administrator, or sets a new password for an existing one:
//   npm run admin:create -- --email admin@example.com --name "Ali Raza"
// The password is asked for in the terminal (not echoed), or read from ADMIN_PASSWORD when that is set.
import { createInterface } from 'node:readline';
import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { hashPassword } from '../src/security/passwords.js';
import { EMAIL } from '../src/validation.js';

try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optional */ }
const argument = name => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : undefined; };
const email = String(argument('email') || '').trim().toLowerCase();
const name = String(argument('name') || 'Administrator').trim().slice(0, 150);
if (!EMAIL.test(email)) { console.error('Usage: npm run admin:create -- --email admin@example.com [--name "Full Name"]'); process.exit(1); }

function ask(question) {
  return new Promise(resolve => {
    const input = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    input._writeToOutput = text => { if (text.includes(question)) process.stdout.write(text); };
    input.question(question, answer => { input.close(); process.stdout.write('\n'); resolve(answer); });
  });
}

const password = process.env.ADMIN_PASSWORD || await ask('Password (at least 10 characters): ');
if (password.length < 10) { console.error('Use an administrator password of at least 10 characters.'); process.exit(1); }
if (!process.env.ADMIN_PASSWORD && password !== await ask('Repeat the password: ')) { console.error('The passwords do not match.'); process.exit(1); }

const pool = createPool(loadConfig().databaseUrl);
try {
  const hash = await hashPassword(password);
  const { rows: [existing] } = await pool.query('SELECT id, role FROM users WHERE email = $1', [email]);
  if (existing && existing.role !== 'admin') throw new Error('This email belongs to a school account. Use another email for the administrator.');
  if (existing) {
    await pool.query('UPDATE users SET password_hash = $2, name = $3, enabled = true, updated_at = now() WHERE id = $1', [existing.id, hash, name]);
    await pool.query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [existing.id]);
    console.log(`Administrator ${email} updated with the new password.`);
  } else {
    await pool.query("INSERT INTO users (role, email, name, password_hash, all_content) VALUES ('admin', $1, $2, $3, true)", [email, name, hash]);
    console.log(`Administrator ${email} created.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
