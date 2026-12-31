// Bootstrap the first app-owned Super Admin account in the local PostgreSQL database.
// Usage: npm run create-owner -- owner@example.com "a-strong-password" "First" "Last"
import { randomUUID, randomBytes, scryptSync } from "node:crypto";
import { Pool } from "pg";

const [rawEmail, password, firstName = "Site", lastName = "Owner"] = process.argv.slice(2);
const email = String(rawEmail || "").trim().toLowerCase();
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("DATABASE_URL is missing. Add your local PostgreSQL URL to .env.");
  process.exit(1);
}
if (!email.includes("@") || !password || password.length < 12 ||
    !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
  console.error('Usage: npm run create-owner -- owner@example.com "At-least-12-chars" "First" "Last"');
  console.error("Use at least 12 characters, including lowercase, uppercase, and a number.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });
try {
  const existingOwner = await pool.query(
    "SELECT id FROM app_users WHERE role = 'super_admin' AND status = 'active' LIMIT 1",
  );
  if (existingOwner.rowCount) {
    console.error("A Super Admin already exists. Ask that admin to invite additional users.");
    process.exitCode = 1;
  } else {
    const existingEmail = await pool.query("SELECT id FROM app_users WHERE email = $1 LIMIT 1", [email]);
    if (existingEmail.rowCount) {
      console.error("That email already has an account. Use the account recovery flow instead.");
      process.exitCode = 1;
    } else {
      const salt = randomBytes(16);
      const key = scryptSync(password, salt, 64, {
        N: 16_384,
        r: 8,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      });
      const passwordHash = `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
      await pool.query(
        `INSERT INTO app_users
          (id, email, first_name, last_name, role, assigned_client_ids, password_hash, status)
         VALUES ($1, $2, $3, $4, 'super_admin', '[]'::jsonb, $5, 'active')`,
        [randomUUID(), email, firstName.trim(), lastName.trim(), passwordHash],
      );
      console.log(`Local Super Admin account created for ${email}. Sign in at /sign-in?role=admin.`);
    }
  }
} finally {
  await pool.end();
}
