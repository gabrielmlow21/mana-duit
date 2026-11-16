// Creates a sign-in account (sign-up is disabled in the app), or resets a
// password with --reset. Writes straight to D1 through wrangler.
//
//   npm run user:create -- --email xh@example.com --name XH [--remote]
//   npm run user:create -- --email xh@example.com --reset [--remote]
//
// The password is read from NEW_USER_PASSWORD, or asked for without echo.

import { execFileSync, execSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { hashPassword } from '../src/lib/password.ts'

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    reset: { type: 'boolean', default: false },
    remote: { type: 'boolean', default: false },
  },
})

const email = values.email?.trim().toLowerCase()
if (!email || (!values.reset && !values.name)) {
  console.error(
    'Usage: npm run user:create -- --email <email> (--name <name> | --reset) [--remote]',
  )
  process.exit(1)
}

async function askPassword(): Promise<string> {
  if (process.env.NEW_USER_PASSWORD) return process.env.NEW_USER_PASSWORD
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  execSync('stty -echo', { stdio: 'inherit' })
  try {
    return await rl.question('Password (min 8 characters): ')
  } finally {
    execSync('stty echo', { stdio: 'inherit' })
    process.stdout.write('\n')
    rl.close()
  }
}

const password = await askPassword()
if (password.length < 8) {
  console.error('Password must be at least 8 characters.')
  process.exit(1)
}

const q = (s: string) => `'${s.replaceAll("'", "''")}'`
const hash = await hashPassword(password)
const now = Date.now()

let statements: string
if (values.reset) {
  statements = `UPDATE account SET password = ${q(hash)}, updated_at = ${now}
  WHERE provider_id = 'credential'
    AND user_id = (SELECT id FROM user WHERE email = ${q(email)});`
} else {
  const userId = crypto.randomUUID()
  statements = `INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
  VALUES (${q(userId)}, ${q(values.name!)}, ${q(email)}, 1, ${now}, ${now});
INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at)
  VALUES (${q(crypto.randomUUID())}, ${q(userId)}, 'credential', ${q(userId)}, ${q(hash)}, ${now}, ${now});`
}

const dir = mkdtempSync(join(tmpdir(), 'mana-duit-'))
const file = join(dir, 'user.sql')
try {
  writeFileSync(file, statements)
  execFileSync(
    'npx',
    [
      'wrangler',
      'd1',
      'execute',
      'mana-duit',
      values.remote ? '--remote' : '--local',
      '--file',
      file,
    ],
    { stdio: 'inherit' },
  )
  console.log(
    values.reset ? `Password reset for ${email}.` : `Created ${email}.`,
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
