// Creates the first owner (Super Admin) account in your Clerk application.
// Usage: npm run create-owner -- you@company.com "a-strong-password" "First" "Last"
const [email, password, firstName = 'Site', lastName = 'Owner'] = process.argv.slice(2);
const key = process.env.CLERK_SECRET_KEY;

if (!key) {
  console.error('CLERK_SECRET_KEY is missing. Add it to the .env file first.');
  process.exit(1);
}
if (!email || !password) {
  console.error('Usage: npm run create-owner -- you@company.com "a-strong-password" "First" "Last"');
  process.exit(1);
}

const response = await fetch('https://api.clerk.com/v1/users', {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email_address: [email], password, first_name: firstName, last_name: lastName, public_metadata: { role: 'super_admin' } }),
});

if (!response.ok) {
  const body = await response.json().catch(() => ({}));
  console.error(`Could not create the account: ${body.errors?.map((e) => e.long_message || e.message).join('; ') || response.status}`);
  process.exit(1);
}
console.log(`Owner account created for ${email}. Sign in at /sign-in?role=admin`);
