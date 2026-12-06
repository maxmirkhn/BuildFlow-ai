<div align="center">

# BuildFlow AI

**Describe it. Watch it build.**

An AI website builder: type one sentence and get a real, multi-file **React + Tailwind** website.
Watch it run live in the browser, refine it by chatting, then publish it to a public link or download the code.

![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat&logo=tailwindcss&logoColor=38BDF8)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat&logo=googlegemini&logoColor=white)

**Live demo:** [build-flow-ai-rust.vercel.app](https://build-flow-ai-rust.vercel.app)

</div>

<!-- Shows the dark screenshot to GitHub users in dark mode, the light one otherwise -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png" />
  <img alt="BuildFlow home page" src="docs/screenshots/home-light.png" />
</picture>

---

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Security](#security)
- [Project structure](#project-structure)
- [Roadmap](#roadmap)

---

## Features

| | |
|---|---|
| **Prompt to website** | Describe a site in plain English. The AI writes a complete React + Tailwind project split into components. |
| **Live preview** | The generated code is bundled and runs **inside the browser** with [Sandpack](https://sandpack.codesandbox.io/). There's no server-side build step. |
| **Chat to edit** | "Make the hero dark." "Add a pricing section." The AI receives the current files and recent chat, and returns **only the files it changed**. |
| **Code editor** | Edit the code by hand with a file explorer. Changes **auto-save** after 1 second of no typing (debounced). |
| **One-click publish** | Publish to a public URL (`/p/:id`) that anyone can open without an account. |
| **Export as ZIP** | Download a ready-to-run Vite project: `npm install && npm run dev`. |
| **Starter templates** | Four detailed, editable prompts to start from (portfolio, café, store, SaaS). |
| **Dashboard** | Search and filter projects (All / Live / Drafts), stats, and today's remaining AI credits. |
| **Day / night mode** | Follows the system theme, remembers your choice and never flashes white on load. |
| **Usage limits** | Each user gets a daily AI quota (default 5), enforced atomically and **refunded if generation fails**. |

<table>
  <tr>
    <td><img alt="Home page in night mode" src="docs/screenshots/home-dark.png" /></td>
    <td><img alt="Login page" src="docs/screenshots/login.png" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Night mode</sub></td>
    <td align="center"><sub>Login</sub></td>
  </tr>
</table>

---

## How it works

The key idea: **the AI doesn't "make a website". It returns code files as JSON.**

```json
{
  "message": "I built a landing page with a hero, menu and story section.",
  "files": [
    { "path": "/App.js", "content": "export default function App() { ... }" },
    { "path": "/components/Hero.js", "content": "..." }
  ],
  "deletedFiles": []
}
```

1. **Generate.** The server sends the prompt to Gemini with a strict system prompt (React + Tailwind only, entry file `/App.js`, an allow-list of npm packages) and a **JSON response schema**.
2. **Validate.** The response is parsed and checked: paths are normalized, `..` and template files are blocked, and `/App.js` must exist. Broken JSON is retried, and an overloaded or rate-limited model **falls back to the next model**.
3. **Store.** The files and the chat history are saved in MongoDB with the project.
4. **Run.** The browser passes the files to Sandpack, which bundles them and renders the site in a sandboxed iframe.
5. **Edit.** On each chat message, the server sends the **current files and the last 6 messages**, so the AI edits the site instead of starting over. Changed files are merged in, and the project version goes up.

All AI code lives in one file, [`server/services/aiService.js`](server/services/aiService.js). Switching to another provider means changing only that file.

---

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, React Router 7, Tailwind CSS 4, Axios, Context API |
| **Live preview & editor** | Sandpack (`@codesandbox/sandpack-react`) |
| **Backend** | Node.js, Express 5 |
| **Database** | MongoDB Atlas with Mongoose |
| **AI** | Google Gemini (`@google/genai`) with structured JSON output |
| **Auth** | JWT in httpOnly cookies, bcrypt |
| **Other** | JSZip + FileSaver (export), react-hot-toast, lucide-react |

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React + Vite)"]
        UI["Pages<br/>Home · Dashboard · Builder"]
        SP["Sandpack<br/>live preview"]
    end

    subgraph Server["Express API"]
        MW["protect (JWT)<br/>aiLimit (daily quota)"]
        PC["Controllers<br/>auth · projects"]
        AI["aiService<br/>prompt · schema · fallback"]
    end

    DB[(MongoDB Atlas<br/>users · projects)]
    GM[[Google Gemini]]

    UI -- "/api/*  (cookie)" --> MW --> PC
    PC --> DB
    PC --> AI --> GM
    PC -- "{ files, messages }" --> UI
    UI -- files --> SP
```

In development, Vite proxies `/api` to the Express server, so the browser sees a single origin and the auth cookie works without CORS issues.

---

## Getting started

### Prerequisites

- **Node.js 20.19+** (or 22.12+)
- A **MongoDB** database: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local install
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone and install

```bash
git clone https://github.com/maxmirkhn/BuildFlow-ai.git
cd BuildFlow-ai

cd server && npm install
cd ../client && npm install
```

### 2. Configure the server

```bash
cd server
cp .env.example .env
```

Then fill in `server/.env`:

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string; required for the API to start |
| `JWT_SECRET` | ✅ | Long random string; required for auth. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `GEMINI_API_KEY` | For generation | Gemini API key; not required for signup or login |
| `PORT` | | API port (default `5000`) |
| `CLIENT_URL` | | Comma-separated frontend origins for CORS (for example `https://build-flow-ai-rust.vercel.app`) |
| `NODE_ENV` | | `development` or `production` (production enables secure cross-site auth cookies) |
| `GEMINI_MODEL` | | Model to try first. Run `npm run models` to list the models your key can use |
| `AI_DAILY_LIMIT` | | AI generations per user per day (default `5`) |

> **Using MongoDB Atlas?** Add your IP address under **Network Access**, or the server can't connect.

### 3. Run it

Use two terminals:

```bash
# Terminal 1 — API on http://localhost:5000
cd server
npm run dev

# Terminal 2 — app on http://localhost:5180
cd client
npm run dev
```

Open **http://localhost:5180**, create an account and describe your first website.

### Production

The live app runs on **Vercel** (frontend), **Render** (API) and **MongoDB Atlas** (database).

| Part | Host | URL |
|---|---|---|
| Frontend | Vercel (root directory `client`) | https://build-flow-ai-rust.vercel.app |
| API | Render web service, **Oregon (US)** region (root directory `server`, `npm install` / `npm start`) | https://buildflow-ai-3.onrender.com |
| Database | MongoDB Atlas | |

**How they connect.** [`client/vercel.json`](client/vercel.json) rewrites `/api/*` to the Render API and serves `index.html` for client-side routes such as `/register`. The browser only ever talks to the Vercel domain, so the auth cookie is first-party and no frontend API URL variable is needed.

**Render environment variables:** `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL` (optional), `NODE_ENV=production` and `CLIENT_URL=https://build-flow-ai-rust.vercel.app`. Don't set `PORT`; Render provides it.

**Deployment notes**

- Both hosts deploy from GitHub `main`. Commit and push before testing a fix.
- Pick a Render region where the Gemini API is available (for example Oregon). From an unsupported region every generation fails with *"Gemini is not available in the server's region."* A Render service can't change region, so create a new service instead.
- Use the project's main Vercel domain. Per-deployment URLs (`*-<hash>-*.vercel.app`) are protected by Vercel Authentication.
- The free Render plan sleeps after about 15 minutes of inactivity, so the first request afterwards can take 30–60 seconds.
- A generation takes around a minute. Wait for it instead of clicking again.

---

## API reference

All routes are under `/api`. Routes marked 🔒 need the login cookie.

| Method | Route | Description |
|---|---|---|
| `POST` | `/auth/register` | Create an account and log in |
| `POST` | `/auth/login` | Log in |
| `POST` | `/auth/logout` | Log out (clears the cookie) |
| `GET` | `/auth/me` 🔒 | Current user and today's AI credits |
| `GET` | `/projects` 🔒 | List your projects |
| `POST` | `/projects` 🔒 ⚡ | Generate a new website from `{ prompt }` |
| `GET` | `/projects/:id` 🔒 | Get a project (owner only) |
| `POST` | `/projects/:id/chat` 🔒 ⚡ | Ask the AI to change the website |
| `PUT` | `/projects/:id/files` 🔒 | Save manually edited files |
| `POST` | `/projects/:id/publish` 🔒 | Make the project public |
| `DELETE` | `/projects/:id` 🔒 | Delete a project |
| `GET` | `/projects/public/:id` | A published site (name and files only) |
| `GET` | `/health` | Health check |

⚡ = uses one AI credit.

---

## Security

- **Passwords** are hashed with bcrypt and never returned by queries (`select: false`).
- **Sessions** use a JWT in an **httpOnly, SameSite** cookie, so page JavaScript can't read the token.
- **Ownership:** every project query is scoped to the logged-in user. Another user's project returns `404`, so it isn't even revealed to exist.
- **Login errors** are the same for an unknown email and a wrong password, so attackers can't discover registered emails.
- **Rate limiting:** 10 failed logins per email per 15 minutes (successful logins don't count), and 5 sign-ups per visitor IP per hour. Limits are keyed by email and by the visitor IP from the proxy headers, because every request reaches Render through the Vercel proxy.
- **Security headers** via [helmet](https://helmetjs.github.io/): HSTS, `nosniff`, frame protection and a Content Security Policy. `X-Powered-By` is removed.
- **The API key stays on the server.** The browser never talks to Gemini directly.
- **AI quota:** the check and the increment happen in **one atomic MongoDB update**, so parallel requests can't get past the limit.
- **Input limits:** prompts up to 2,000 characters, up to 60 files, 2 MB request bodies, and file-path validation.
- **Public pages** expose only a project's name and files: no chat history and no owner.

---

## Project structure

```
BuildFlow-ai/
├── client/                      # React frontend (Vite)
│   └── src/
│       ├── api/api.js           # Axios instance + friendly error handling
│       ├── components/          # ChatPanel, CodePreview, Footer, Logo, ThemeToggle…
│       ├── context/             # Global state: user + theme
│       ├── pages/               # Home, Auth, Dashboard, Builder, Publish, Preview
│       ├── utils/               # Sandpack helpers, ZIP export
│       └── index.css            # Design tokens, day/night theme, component classes
│
└── server/                      # Express API
    ├── config/db.js             # MongoDB connection
    ├── controllers/             # auth + project route handlers
    ├── middleware/              # protect (JWT) + aiLimit (daily quota)
    ├── models/                  # User, Project (Mongoose)
    ├── routes/                  # /api/auth, /api/projects
    ├── services/aiService.js    # The only file that talks to Gemini
    └── server.js                # App setup + central error handler
```

---

## Roadmap

- [x] Deploy (Vercel + Render + MongoDB Atlas)
- [ ] Version history with restore
- [ ] Automated API tests and CI
- [x] Rate limiting on login and security headers
- [ ] Lazy-load the builder to reduce the initial bundle
- [ ] Streaming AI responses

---

<div align="center">

Built by **Mohd Amir Khan** · [GitHub @maxmirkhn](https://github.com/maxmirkhn)

</div>
