# BuildFlow AI — Build Plan (Today)

> **Goal:** A user types a prompt → AI (Gemini, free) creates a React website → user sees a live preview, chats to change it, publishes it, or downloads it as a ZIP.

**Total time:** about 8–9 hours. Do the phases **in order**. Every phase ends with a **✅ Check**. Do not start the next phase until the check works.

**Must finish today:** P0 → P6
**If time is left:** P7, P8

---

## The Big Picture (read this first)

```
 Browser (React, port 5173)                Server (Express, port 5000)            Outside
 ─────────────────────────                 ───────────────────────────            ───────
 HomePage / AuthPage  ──── /api/auth ────►  authRoutes → authController  ──►  MongoDB (users)
 DashboardPage        ──── /api/projects ►  projectRoutes → projectController ► MongoDB (projects)
 BuilderPage (chat)   ──── /:id/chat ────►  projectController → aiService  ──►  Gemini API
 BuilderPage (preview) ◄── { files } ─────  (AI returns the code files as JSON)
 PreviewPage /p/:id   ──── /public/:id ──►  projectController (only if published)
```

**The most important idea:** the AI does not "make a website". It returns **JSON with code files**:
```json
{ "files": { "/App.js": "...code...", "/components/Hero.js": "...code..." },
  "message": "I built a landing page with a hero and pricing section." }
```
We save these files in MongoDB, and **Sandpack** runs them inside the browser as a live preview.

---

## P0 — Fix Bugs & Setup (20 min)

**What:** Fix the small bugs before building anything new.

| # | Task | File |
|---|------|------|
| 1 | `npm uninstall file-server` then `npm i file-saver` (in `client/`) | `client/package.json` |
| 2 | `classname` → `className`, `anime-spin` → `animate-spin` | `client/src/components/Loading.jsx` |
| 3 | Add a Vite **proxy** so `/api` goes to `localhost:5000` (cookies then work without CORS problems) | `client/vite.config.js` |
| 4 | Delete the duplicate `client/src/services/api.js` (we keep `client/src/api/api.js`) | — |

**Learn:** Why a proxy? The browser thinks `/api/...` is on the same site (5173), and Vite forwards it to 5000 behind the scenes.

✅ **Check:** `npm run dev` starts with no errors and the Home page opens.

---

## P1 — Login State & Dashboard (1 hour) — *uses the mock API*

**What:** After login, the app must "know" the user, and show their projects.

| # | Task | File |
|---|------|------|
| 1 | On app start, call `GET /api/auth/me` → `setUser`, then `setLoadingUser(false)` | `context/AppContext.jsx` |
| 2 | After login/register, call `setUser(data.user)` | `pages/AuthPage.jsx` |
| 3 | Navbar: if logged in show **name + Logout**, else show Log in / Create account | `pages/Layout.jsx` |
| 4 | New page: prompt box ("Describe your website") + grid of project cards (open / delete) | `pages/DashboardPage.jsx` (new) |
| 5 | Routes: `/dashboard` and `/builder/:id` inside `AuthLayout` (protected); `/login`, `/register` inside `GuestLayout` | `App.jsx` |
| 6 | Add `react-hot-toast` `<Toaster />` for success / error messages | `main.jsx` |

**Learn:** React Context (global state), protected routes, `useEffect` for loading data.

✅ **Check:** Log in → you land on `/dashboard` → you see the 2 demo projects → typing a prompt creates a new card.

---

## P2 — Builder Page (2 hours) ⭐ the main screen

**What:** Left side = chat. Right side = code editor + live preview.

```
┌───────────────┬───────────────────────────────────────┐
│ Chat history  │  [Preview] [Code]   [Download] [Publish]│
│ user: ...     │                                        │
│ ai: ...       │        Sandpack live preview           │
│               │                                        │
│ [type here ]  │                                        │
└───────────────┴───────────────────────────────────────┘
```

| # | Task | File |
|---|------|------|
| 1 | Load the project: `GET /api/projects/:id` | `pages/BuilderPage.jsx` |
| 2 | Chat panel: list `messages`, input box → `POST /api/projects/:id/chat` | `components/ChatPanel.jsx` (new) |
| 3 | Sandpack: `<SandpackProvider template="react" files={...}>` + editor + preview. Add Tailwind CDN through `externalResources` | `components/CodePreview.jsx` (new) |
| 4 | Pass extra npm packages with `detectDependencies(files)` | uses `utils/sandpackUtils.js` |
| 5 | Auto-save code edits with `lodash.debounce` (1 second) → `PUT /api/projects/:id/files` | `components/CodePreview.jsx` |
| 6 | Buttons: **Download ZIP** (`exportProjectZip`) and **Publish** | `pages/BuilderPage.jsx` |

**Learn:** How Sandpack runs code in the browser, debounce (do not save on every key press), splitting a page into components.

✅ **Check:** Open a demo project → preview shows the SaaSify page → edit code → preview changes → reload → edit is still there.

---

## P3 — Preview & Publish Pages (45 min)

| # | Task | File |
|---|------|------|
| 1 | Full-screen preview of a published site: `GET /api/projects/public/:id` (no login needed) | `pages/PreviewPage.jsx` → route `/p/:id` |
| 2 | "Your site is live!" page with the link + **Copy link** button | `pages/PublishPage.jsx` |

✅ **Check:** Click Publish → copy link → open it in a private window → the site shows.

> 🎉 **At this point the whole frontend works using the fake (mock) API.** Now we build the real backend.

---

## P4 — Backend Setup + Auth (1.5 hours)

**Install (in `server/`):** `npm i bcryptjs jsonwebtoken cookie-parser`

| # | Task | File |
|---|------|------|
| 1 | Create `.env`: `PORT`, `MONGODB_URI` (free MongoDB Atlas), `JWT_SECRET`, `GEMINI_API_KEY`. Add `.env` to `.gitignore`! | `server/.env` |
| 2 | Connect to MongoDB with mongoose | `server/config/db.js` |
| 3 | `User` model: name, email (unique), password (hashed) | `server/models/User.js` |
| 4 | register / login / logout / me. Password hashed with **bcrypt**; token in an **httpOnly cookie** | `server/controllers/authController.js` |
| 5 | `protect` middleware: reads the cookie → verifies JWT → sets `req.user` | `server/middleware/auth.js` |
| 6 | Mount routes in `server.js` + `cookieParser()` | `server/routes/authRoutes.js`, `server.js` |

**Learn:** Why hash passwords? Why an httpOnly cookie is safer than localStorage for tokens (JavaScript cannot read it).

✅ **Check:** With Postman / Thunder Client: register → login → `GET /api/auth/me` returns your user.

---

## P5 — Projects API (1 hour)

| # | Task | File |
|---|------|------|
| 1 | `Project` model: `user` (ref User), name, description, version, published, `messages[]`, `files` (Object) | `server/models/Project.js` |
| 2 | Routes (all `protect` except public): list, get one, create, chat, save files, publish, delete, public | `server/routes/projectRoutes.js` |
| 3 | Always check **the project belongs to `req.user`** before reading / changing it | `server/controllers/projectController.js` |

At first, `create` and `chat` can return **fixed demo files** (copy them from the mock). AI comes in P6.

✅ **Check:** Create, list, and delete projects with Postman. Another user cannot open your project.

---

## P6 — AI with Gemini (1 hour) 🤖

**Install:** `npm i @google/genai` · Get a free key from **Google AI Studio**.

| # | Task | File |
|---|------|------|
| 1 | `generateWebsite(prompt, currentFiles, history)` → calls Gemini → returns `{ files, message }` | `server/services/aiService.js` |
| 2 | **System prompt** rules: React + Tailwind only, entry file `/App.js`, components in `/components/`, answer **only JSON** | same file |
| 3 | Ask for JSON output (Gemini supports a JSON response mode); `JSON.parse` inside `try/catch` | same file |
| 4 | Use it in `create` and `chat` controllers; on chat, send the **current files** so AI edits, not restarts | `projectController.js` |
| 5 | **Limit:** max 5 AI requests per user per day (protects your free quota) | `server/middleware/rateLimit.js` |

**Learn:** Prompt engineering, why the AI must return strict JSON, why all AI code lives in one file (easy to switch to Groq / Claude later).

✅ **Check:** Postman `POST /api/projects` with a prompt → real AI-generated files come back.

---

## P7 — Connect Frontend to Real Backend (30 min) *(if time)*

| # | Task | File |
|---|------|------|
| 1 | Remove the mock adapter (`api.defaults.adapter = ...`) and the demo data | `client/src/api/api.js` |
| 2 | Show a "Generating your website…" loader while AI works (it takes 10–30 s) | `BuilderPage.jsx`, `DashboardPage.jsx` |

✅ **Check:** Full flow in the browser: register → prompt → AI site appears → chat "make it dark" → it changes → publish → link works.

---

## P8 — Polish & Deploy (1 hour) *(if time, or tomorrow)*

- Frontend → **Vercel** · Backend → **Render** · Database → **MongoDB Atlas**
- Write a good `README.md`: screenshots, features, tech stack, architecture diagram, how to run
- Record a 1-minute demo GIF/video for your portfolio

---

## Today's Timeline (example)

| Time | Phase |
|------|-------|
| 10:00 – 10:20 | P0 Fixes |
| 10:20 – 11:20 | P1 Login state + Dashboard |
| 11:20 – 13:20 | P2 Builder page ⭐ |
| 13:20 – 14:00 | Lunch break |
| 14:00 – 14:45 | P3 Preview / Publish |
| 14:45 – 16:15 | P4 Backend + Auth |
| 16:15 – 17:15 | P5 Projects API |
| 17:15 – 18:15 | P6 Gemini AI |
| 18:15 – 18:45 | P7 Connect everything |
| later | P8 Deploy |

---

## Interview Questions You Should Be Able to Answer

1. How does the live preview work? → *Sandpack bundles and runs the React files inside an iframe in the browser.*
2. Why does the AI return JSON? → *So the server can save files reliably and the frontend knows exactly what to render.*
3. Where is the API key and why? → *Only on the server in `.env`; if it were in React, anyone could steal it.*
4. How is auth done? → *bcrypt-hashed passwords, JWT stored in an httpOnly cookie, `protect` middleware.*
5. How do you stop abuse of the free AI quota? → *Per-user daily rate limit.*
6. How would you switch AI providers? → *Only change `aiService.js`; the rest of the app does not care.*
