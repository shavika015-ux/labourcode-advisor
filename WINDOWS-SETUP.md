# Run Labour Code Advisor on Windows

## Install once
1. **Node.js 24 LTS** from https://nodejs.org (npm comes with it).
2. **PostgreSQL 16** from https://www.postgresql.org/download/windows/. Remember the password you choose.

## Set up the project
Open PowerShell in the project folder.

```powershell
npm ci
copy .env.example .env
notepad .env
```

Fill in the database password and a session secret. No Clerk keys or third-party login account are needed.
Then create the database in **pgAdmin**
(or **SQL Shell**) with the name `labour_code_advisor`, and run:

```powershell
npm run db:push
npm run create-owner -- you@company.com "a-strong-password" "First" "Last"
npm run dev
```

Open http://localhost:5173. The owner login is at http://localhost:5173/sign-in?role=admin.
In development, the owner authenticator code and staff email codes are shown on screen.
The owner can create staff and client invitations from **Users & Roles**. Local invitation links
are shown after creating an invitation. Press Ctrl+C to stop.

## Good to know
- The database starts empty. Records, users and uploaded files are not copied from any other environment.
- Existing Clerk accounts are not imported. Create the local owner, then invite staff and client users;
  each invitee creates a new password.
- Uploaded files are kept in the `.data\uploads` folder. Back it up with the database.
- This guide is for development. A live server also needs real email (SMTP) settings, HTTPS, and file
  storage and backups that suit your host. Online payment is still a test version.
- If `npm` says scripts are disabled in PowerShell, use Command Prompt instead.
