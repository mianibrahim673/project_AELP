# SkillLoop (working name)

A web platform that joins e-learning, skill exchange and freelancing.

- `server`: Node.js, Express and MongoDB (Mongoose)
- `web`: React with Vite

## What you need

- Node.js 26 (the version is in `.node-version`)
- Git
- A MongoDB database, either installed locally or on MongoDB Atlas

## Run the server

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Before `npm run dev`, open `server/.env` and fill in your own values.
Check it at http://localhost:5000/api/health

## Run the website

In a second terminal:

```powershell
cd web
npm install
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. The home page shows whether the server answers.

## Create the first Super admin

Staff accounts are separate from user accounts. Run this once in `server`, with an email that has no account
on the website, then open the link that it prints:

```powershell
npm.cmd run create-super-admin -- email@example.com Full Name
```

Staff log in at `/staff/login`. The Super admin invites the others on the Staff page. More is in `docs/STAFF.md`.

## Put it online

`docker-compose.yml` starts the website, the API and Caddy (HTTPS) on one Linux server. The steps are in `docs/DEPLOY.md`.

## Settings

| File | Name | Meaning |
| --- | --- | --- |
| `server/.env` | `PORT` | Port the server listens on |
| `server/.env` | `MONGO_URI` | MongoDB connection string. Payments need a replica set, which Atlas always is |
| `server/.env` | `JWT_SECRET` | Long random text for signing logins (used from the login story on) |
| `server/.env` | `WEB_URL` | Website address allowed to call the server |
| `server/.env` | `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME` | Optional in development: send real emails through Brevo |
| `server/.env` | `UPLOADS_DIR` | Optional: folder for uploaded photos, `server/uploads` when not set. Private files go in a folder beside it with `-private` in its name |
| `web/.env` | `VITE_API_URL` | Server address, ending in `/api`. Only for development |

Never commit a `.env` file. Values starting with `VITE_` are visible in the browser, so never put a secret there.

## Branches

One branch per Jira story, for example `feature/AELP-13-registration`, merged into `main` through a pull request.

## Product name

Change it in `web/src/config/brand.js`.
