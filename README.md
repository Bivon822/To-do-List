# Tick: a to-do list web app

Tick is a simple, fast to-do list app with user accounts. Sign up, make lists, add items, tick them off.
Everything is stored on the server, so your lists are the same on every browser and device.

- **Live app:** <https://todo-app-henna-phi-12.vercel.app> (hosted on Vercel)
- **Repository:** <https://github.com/Bivon822/To-do-List>
- **Test account:** `demo@tick.app` / `TickDemo2026!` (created by `npm run db:seed`; change the password with `SEED_PASSWORD`)

## Contents

1. [What was built](#what-was-built)
2. [Stack and hosting](#stack-and-hosting)
3. [Run it locally](#run-it-locally)
4. [Known issues and limits](#known-issues-and-limits)
5. [Deploying to Vercel](#deploying-to-vercel)
6. [Troubleshooting](#troubleshooting)

---

## What was built

A full-stack to-do app: a Next.js front end and API, a PostgreSQL database, and email-based password reset.

### Core features

| Area | What works |
| --- | --- |
| Accounts | Sign up with email and password, log in, log out. Sessions last 30 days and survive refreshes. |
| Protection | Signed-out visitors are sent to the login page. Every page and API call checks the session on the server. |
| Errors | Clear messages for empty fields, invalid email, short passwords, wrong credentials and duplicate accounts. |
| Lists | Create, rename (click the title), delete with a confirmation step. The sidebar shows each list with a colour dot and its number of open items. |
| Items | Add, edit text, mark done and not done, delete. Open items are grouped into **Overdue**, **Today**, **Coming up** and **Anytime**. Done items are struck through and moved to a **Completed** section. |
| Data isolation | Every query is scoped to the logged-in user. Another user's list or item id returns 404, whether in the URL or in an API request. |

### Extras

- **Due dates** on items: overdue items are highlighted in red, items due today in amber.
- **Progress at a glance**: open, done and overdue counts with a progress bar and percentage.
- **Drag and drop** to reorder items within a group (mouse, touch and keyboard).
- **Filters** for All, Open and Done, plus "Clear completed" with a confirmation step.
- **Undo** after deleting an item.
- **Password reset by email** (Gmail SMTP).
- **Top navigation bar** with the theme switch and Log out always in view.
- **Light and dark themes**: the app always opens in the light theme (green on warm white). The moon/sun button in the top bar switches to dark (navy with a periwinkle accent) for as long as the tab is open.
- **Responsive layout**: sidebar on desktop, list-first home screen on phones.
- **Accessibility**: full keyboard use, labelled controls, screen-reader announcements for reordering, visible focus and reduced-motion support.
- **Quality checks**: automated tests and a GitHub Actions workflow that runs lint, type checks, tests and a production build on every push.

### Security

- Passwords are hashed with bcrypt (12 rounds); plain passwords are never stored or logged.
- Session and reset tokens are random 256-bit values. Only their SHA-256 hashes are stored, so a database leak can't be used to log in.
- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Reset links expire after 1 hour, work once, and resetting signs the user out everywhere else.
- Log-in, sign-up and reset requests are rate-limited to slow down password guessing.
- Ownership is enforced in the data layer (`src/lib/data`), so every page and API route gets the same protection. `tests/data-isolation.test.ts` and `tests/api.test.ts` check it.
- Security headers include HSTS (HTTPS only), `X-Frame-Options: DENY` and `nosniff`.
- Secrets live only in environment variables. `.env`, `.env.local` and every other `.env.*` file except the blank `.env.example` are git-ignored.

---

## Stack and hosting

| Layer | Technology |
| --- | --- |
| Framework | **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript** |
| Styling | **Tailwind CSS 4**, Geist font, Lucide icons |
| Database | **PostgreSQL**, accessed with **Drizzle ORM**; SQL migrations live in `drizzle/` |
| Auth | Custom email and password auth: bcrypt hashing, database-backed sessions in an HTTP-only cookie |
| Validation | **Zod**, shared by forms and the API |
| Email | **Nodemailer** with a Gmail app password |
| Drag and drop | **dnd-kit** |
| Tests | **Vitest**, run in **GitHub Actions** CI against a Postgres 16 service |
| **Hosting** | **Vercel** (app, API routes and server actions) |
| **Database hosting** | **Neon** serverless PostgreSQL, connected over SSL through its connection pooler |

### Project layout

```
src/
  proxy.ts                 Quick redirect to /login when there is no session cookie
  db/schema.ts             Tables: users, sessions, password_reset_tokens, lists, items
  lib/auth/                Password hashing, sessions, server actions for sign up / log in / reset
  lib/data/                All database queries for lists and items, always scoped to a user id
  lib/validation.ts        Input rules and error messages (Zod), shared by forms and API
  app/(auth)/              Log in, sign up, forgot and reset password pages
  app/(app)/lists/         The lists screens (grouped item cards, filters, drag and drop)
  app/api/                 JSON API used by the lists screens
  app/globals.css          Colour tokens for the light and dark themes
  components/              App shell, sidebar, top nav bar, menus, dialogs, toasts
tests/                     Validation, data isolation and API tests
drizzle/                   SQL migrations
```

---

## Run it locally

### Requirements

- **Node.js 20.9 or newer**
- A **PostgreSQL 14+** database: either installed locally, or a free hosted one such as [Neon](https://neon.tech)

### Steps

```bash
# 1. Get the code and install dependencies
git clone https://github.com/Bivon822/To-do-List.git
cd To-do-List
npm install

# 2. Create your environment file from the blank template
cp .env.example .env.local        # Windows (cmd): copy .env.example .env.local

# 3. Edit .env.local and set DATABASE_URL (see the table below)

# 4. Create the tables and the demo account
npm run db:migrate
npm run db:seed

# 5. Start the app
npm run dev                       # open http://localhost:3000
```

Log in with the demo account (`demo@tick.app` / `TickDemo2026!`), or sign up with any email.

**Using a local Postgres instead of a hosted one?** Create a database and a user for it, then put that database's connection string in `DATABASE_URL` in `.env.local`.

> Connection strings contain the database password. Keep them only in `.env.local` and in Vercel's environment settings, never in the README, `.env.example` or any committed file.

### Environment variables

Put real values in `.env.local` (or `.env`). Both are git-ignored and must never be committed.
`.env.example` is the only env file in the repository. It is a blank template, so keep real addresses and passwords out of it.

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Hosted databases such as Neon need `?sslmode=require`. |
| `APP_URL` | Yes in production | Public URL of the app, used to build links in emails. No trailing slash. |
| `GMAIL_USER` | For email | Gmail address that sends password-reset emails. |
| `GMAIL_APP_PASSWORD` | For email | A Google **app password** for that account (not the normal password). |
| `MAIL_FROM_NAME` | No | Sender name on emails. Defaults to "Tick". |
| `SEED_EMAIL`, `SEED_PASSWORD` | No | Override the demo account created by `npm run db:seed`. |
| `TEST_DATABASE_URL` | For tests | Connection string for a separate, empty database used by `npm test`. |

Without the Gmail variables, password-reset emails are **printed in the server console** instead of being sent, so you can still test the flow locally by copying the link from the terminal.

**Setting up Gmail:** turn on 2-Step Verification for the sending Google account, create an app password named "Tick" at <https://myaccount.google.com/apppasswords>, then put the address and the 16-character code in `GMAIL_USER` and `GMAIL_APP_PASSWORD`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:generate` | Create a new migration after changing `src/db/schema.ts` |
| `npm run db:seed` | Create or reset the demo account and its sample lists |
| `npm test` | Run the tests (needs `TEST_DATABASE_URL`) |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks |

Tests need their own empty database, set in `TEST_DATABASE_URL`. **They wipe it on every run**, so never point it at real data.

---

## Known issues and limits

- **Rate limiting is per server instance.** The limiter is kept in memory. On Vercel each serverless instance has its own copy, and it resets on a cold start, so it slows down password guessing but isn't a hard limit. A shared store such as Redis would fix this.
- **Sign-up reveals existing accounts.** The error for an already-registered email confirms that the email has an account. The brief asks for that message, so the trade-off is accepted.
- **No live sync between tabs.** Changes made in one tab or device appear in another after a refresh, not instantly.
- **Reordering is limited to a group.** Drag and drop moves open items within their group (Overdue, Today, Coming up, Anytime). Completed items keep their order at the bottom.
- **No "Keep me logged in" option.** Every session lasts 30 days.
- **The dark theme isn't remembered.** The app ignores the device's dark-mode setting and always opens light. This is on purpose; a dark choice lasts only while the tab is open.
- **Dates use the browser's time zone.** "Today" and "Overdue" are worked out on the device, so the same item can be grouped differently for people in different time zones.
- **No email verification.** Accounts work as soon as they are created; the email address isn't confirmed.
- **Gmail sending limits.** Reset emails go through a personal Gmail account, which has daily sending limits. A transactional email service would be needed at scale.

---

## Deploying to Vercel

The app is deployed on Vercel with a Neon PostgreSQL database.

1. **Database:** create a Neon project and copy its **pooled** connection string (it ends with `?sslmode=require`).
2. **Import the repo:** in Vercel, choose *Add New → Project*, import `Bivon822/To-do-List` and keep the detected **Next.js** preset. The build command is `npm run build` and the Node.js version must be 20.9 or newer.
3. **Environment variables:** under *Settings → Environment Variables*, add `DATABASE_URL`, `APP_URL` (`https://todo-app-henna-phi-12.vercel.app`, no trailing slash), `GMAIL_USER`, `GMAIL_APP_PASSWORD` and optionally `MAIL_FROM_NAME`.
4. **Migrate and seed once** from your machine, with `DATABASE_URL` in `.env.local` pointing at the Neon database:
   ```bash
   npm run db:migrate
   npm run db:seed       # creates the demo/test account
   ```
5. **Deploy.** Every push to `main` triggers a new production deployment, and pull requests get preview deployments.

After changing environment variables in Vercel, redeploy so the new values are used.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `'next' is not recognized as an internal or external command` | Dependencies aren't installed. Run `npm install` (or `npm ci`) first. |
| `Next.js static paths worker exited with code: 3221225794` (Windows) | Windows couldn't start a helper process (error `0xC0000142`), usually because too many Node processes are running. Stop every `npm run dev`, delete the `.next` folder, and start one dev server again. |
| `tsx`, `drizzle-kit` or `vitest` fail with an esbuild error | npm skipped esbuild's install script. Run `npm install-scripts approve esbuild`, then `npm rebuild esbuild`. |
| "Incorrect email or password" for the demo account | The demo user hasn't been created in this database. Run `npm run db:seed`. |
| The app opens in dark mode | Hard-refresh the page (`Ctrl+Shift+R`) so the browser loads the latest code. Dark mode only turns on when you click the moon button. |
| Password-reset links point to `localhost` on Vercel | Set `APP_URL` in Vercel to the live URL and redeploy. |
| Database connection errors on Vercel | Check that `DATABASE_URL` is set for the right environment (Production or Preview) and includes `sslmode=require`. |
