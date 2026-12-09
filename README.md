# Tick: a to-do list web app

Tick is a simple, fast to-do list app with user accounts. Sign up, make lists, add items, tick them off.
Everything is stored on the server, so your lists are the same on every browser and device.

- **Live URL:** _add after deploying_
- **Test account:** `demo@tick.app` / `TickDemo2026!` (created by `npm run db:seed`; change the password with `SEED_PASSWORD`)

## What was built

**Required features**

| Area | What works |
| --- | --- |
| Accounts | Sign up with email and password, log in, log out. Sessions last 30 days and survive refreshes. |
| Protection | Signed-out visitors are sent to the login page. Every page and API call checks the session on the server. |
| Errors | Clear messages for empty fields, invalid email, short passwords, wrong credentials and duplicate accounts. |
| Lists | Create, rename (click the title), delete with a confirmation step. Each list shows how many items are open. |
| Items | Add, edit text, mark done and not done, delete. Done items are struck through and moved to a "Completed" section. |
| Data isolation | Every query is scoped to the logged-in user. Another user's list or item id returns 404, whether in the URL or in an API request. |

**Stretch goals included**

- Due dates on items; overdue items are highlighted in red, items due today in amber
- Drag and drop to reorder (mouse, touch and keyboard)
- Filter by All, Open and Done; "Clear completed" with confirmation
- Password reset by email (Gmail SMTP)
- Undo after deleting an item
- Dark mode (follows the system setting, with a manual switch in the account menu)
- Accessibility: full keyboard use, labelled controls, screen-reader announcements for reordering, visible focus, reduced-motion support
- Automated tests and a GitHub Actions workflow that runs lint, type checks, tests and a build on every push

## Stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **PostgreSQL** with **Drizzle ORM** and SQL migrations in `drizzle/`
- **Tailwind CSS 4** for styling, Geist font, Lucide icons
- **bcrypt** password hashing (12 rounds), database-backed sessions in an HTTP-only cookie
- **Nodemailer** with Gmail for password-reset emails
- **Vitest** for tests
- **Hosting:** _add after deploying_

## Run it locally

You need **Node.js 20.9+** and **PostgreSQL 14+**.

```bash
# 1. Install dependencies
npm install

# 2. Create a database (any name works; this matches .env.example)
createuser -P todo          # password: todo
createdb -O todo todo_app

# 3. Configure environment variables
cp .env.example .env        # then edit DATABASE_URL if yours differs

# 4. Create the tables and the demo account
npm run db:migrate
npm run db:seed

# 5. Start the app
npm run dev                 # http://localhost:3000
```

Log in with the demo account above, or sign up with any email.

### Environment variables

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Add `?sslmode=require` for hosted databases that need SSL. |
| `APP_URL` | Yes in production | The public URL of the app, used to build links in emails. No trailing slash. |
| `GMAIL_USER` | For email | The Gmail address that sends password-reset emails. |
| `GMAIL_APP_PASSWORD` | For email | A Google **App password** for that account (not the normal password). |
| `MAIL_FROM_NAME` | No | Sender name on emails. Defaults to "Tick". |
| `SEED_EMAIL`, `SEED_PASSWORD` | No | Override the demo account created by `npm run db:seed`. |

Without the Gmail variables, password-reset emails are **printed in the server console** instead of sent, so you can still test the flow locally by copying the link from the terminal.

### Setting up Gmail for password-reset emails

1. Turn on 2-Step Verification for the Google account that will send the emails.
2. Go to <https://myaccount.google.com/apppasswords>, create an app password named "Tick", and copy the 16-character code.
3. Set `GMAIL_USER` to the Gmail address and `GMAIL_APP_PASSWORD` to the code. Keep them in `.env` locally and in your host's environment settings in production, never in the repository.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:generate` | Create a new migration after changing `src/db/schema.ts` |
| `npm run db:seed` | Create or reset the demo account and its sample lists |
| `npm test` | Run tests (uses `TEST_DATABASE_URL`, default `postgres://todo:todo@localhost:5432/todo_test`) |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks |

Tests need their own empty database: `createdb -O todo todo_test`. They wipe it on every run.

## How it is put together

```
src/
  proxy.ts                 Quick redirect to /login when there is no session cookie
  db/schema.ts             Tables: users, sessions, password_reset_tokens, lists, items
  lib/auth/                Password hashing, sessions, server actions for sign up / log in / reset
  lib/data/                All database queries for lists and items, always scoped to a user id
  lib/validation.ts        Input rules and error messages (Zod), shared by forms and API
  app/(auth)/              Log in, sign up, forgot and reset password pages
  app/(app)/lists/         The lists screens
  app/api/                 JSON API used by the lists screens
tests/                     Validation, data isolation and API tests
drizzle/                   SQL migrations
```

**Security notes**

- Passwords are hashed with bcrypt; plain passwords are never stored or logged.
- Session and reset tokens are random 256-bit values. Only their SHA-256 hashes are stored, so a database leak can't be used to log in.
- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Reset links expire after 1 hour, work once, and resetting signs the user out everywhere else.
- Log-in, sign-up and reset requests are rate-limited to slow down password guessing.
- Ownership is enforced in the data layer (`src/lib/data`), so every page and API route gets the same protection. Tests in `tests/data-isolation.test.ts` and `tests/api.test.ts` check it.
- Security headers include HSTS (force HTTPS), `X-Frame-Options: DENY` and `nosniff`.
- Secrets live in environment variables; `.env` is git-ignored.

## Deployment checklist

Deployment is left to do by hand. Whatever host you pick, the app needs:

1. A PostgreSQL database and its connection string in `DATABASE_URL`.
2. The environment variables above set in the host's dashboard (`APP_URL` set to the live HTTPS URL).
3. `npm run db:migrate` run once against the production database (and `npm run db:seed` for the judges' test account).
4. Build command `npm run build`, start command `npm start`.

## Known issues and limits

- The rate limiter is kept in memory, so it resets when the server restarts and isn't shared between multiple server instances.
- The sign-up error for an existing email reveals that the email has an account. The brief asks for that message; the trade-off is accepted.
- Changes made in one browser tab show in another tab after a refresh, not instantly.
- Drag and drop reorders open items only; completed items keep their order at the bottom.
