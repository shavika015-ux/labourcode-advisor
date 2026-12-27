# Run Labour Code Advisor on Windows

## Install once
1. **Node.js 24 LTS** from https://nodejs.org (npm comes with it).
2. **PostgreSQL 16** from https://www.postgresql.org/download/windows/. Remember the password you choose.
3. A **Clerk** application from https://dashboard.clerk.com, with email and password sign-in turned on.

## Set up the project
Open PowerShell in the project folder.

```powershell
npm ci
copy .env.example .env
notepad .env
```

Fill in the database password, the two Clerk keys and a session secret. Then create the database in **pgAdmin**
(or **SQL Shell**) with the name `labour_code_advisor`, and run:

```powershell
npm run db:push
npm run create-owner -- you@company.com "a-strong-password" "First" "Last"
```

## Start
```powershell
npm run dev
```
Open http://localhost:5173. The owner login is at http://localhost:5173/sign-in?role=admin.
In development, the second sign-in code is shown on screen. Press Ctrl+C to stop.

## Good to know
- The database starts empty. Records, users and uploaded files on Replit are not copied to your computer.
- Uploaded files are kept in the `.data\uploads` folder. Back it up with the database.
- This guide is for development. A live server also needs real email (SMTP) settings, HTTPS, and file
  storage and backups that suit your host. Online payment is still a test version.
- If `npm` says scripts are disabled in PowerShell, use Command Prompt instead.
