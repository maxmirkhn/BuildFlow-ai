// ============================================================
//  AI SERVICE — the ONLY file that talks to the AI (Google Gemini).
//  Controllers just call generateWebsite(). To switch to another AI
//  (Groq, Claude...), only this file changes.
// ============================================================
const { GoogleGenAI, ApiError } = require('@google/genai');

// Models we try, in order. GEMINI_MODEL from .env (if set) is tried first.
// Free-tier models are often "overloaded" (503) or out of quota (429) —
// then we automatically try the next model instead of failing.
// Run "npm run models" to see which models your key can use.
const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MAX_ATTEMPTS = 2; // retry once if the AI returns broken JSON

// Errors where another model may still work
const TRY_NEXT_MODEL = [404, 429, 500, 503, 504];

function getModels() {
  const fromEnv = (process.env.GEMINI_MODEL || '').trim();
  return [...new Set([fromEnv, ...FALLBACK_MODELS].filter(Boolean))];
}

// ---------- 1. The rules we give the AI ----------
const SYSTEM_PROMPT = `You are BuildFlow AI, an expert React + Tailwind CSS developer who builds beautiful, modern websites.

The code runs in a browser sandbox (CodeSandbox "react" template). Follow these rules exactly:
- The entry file is "/App.js" and it must "export default function App()".
- Put components in "/components/<Name>.js" and import them with relative paths, e.g. import Hero from './components/Hero';
- Use the .js extension for every component (JSX is allowed in .js files).
- NEVER create "/index.js", "/package.json" or "/public/index.html" — they already exist.
- Style with Tailwind CSS utility classes. Tailwind v4 is already loaded — do not import it or create a config.
- Optional "/styles.css" for small custom CSS (for example a Google Font); import it in App.js with import './styles.css';
- Allowed npm packages: only "lucide-react" (icons) and "framer-motion" (animations). Nothing else.
- Images: use https://picsum.photos/seed/<word>/<width>/<height> (e.g. https://picsum.photos/seed/coffee/800/600).
- No backend, no API calls, no localStorage. Use realistic content (real-sounding names, prices, text) — never lorem ipsum.
- Make it responsive (mobile first), accessible (alt text, labels, contrast) and visually polished.
- Every file you return must be COMPLETE. Never write "..." or "rest of code unchanged".

Answer ONLY with JSON in this shape:
{
  "message": "1-3 friendly sentences telling the user what you built or changed",
  "files": [{ "path": "/App.js", "content": "full file content" }],
  "deletedFiles": ["/components/Old.js"]
}
- For a NEW website: return all files.
- For an EDIT: return only the files you created or changed (full content). Files you don't return stay as they are. List removed files in "deletedFiles".`;

// JSON Schema: Gemini is forced to answer in exactly this structure
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    message: { type: 'string' },
    files: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          content: { type: 'string' },
        },
        required: ['path', 'content'],
      },
    },
    deletedFiles: { type: 'array', items: { type: 'string' } },
  },
  required: ['message', 'files'],
};

// ---------- 2. Errors the user is allowed to see ----------
// expose = true -> server.js sends this message to the frontend
class AiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'AiError';
    this.status = status;
    this.expose = true;
  }
}

// ---------- 3. Gemini client (created on first use) ----------
let client = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new AiError(503, 'AI is not configured on the server (GEMINI_API_KEY is missing).');
  }
  if (!client) {
    client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      // Only used by automated tests to point at a fake Gemini server
      httpOptions: process.env.GEMINI_BASE_URL ? { baseUrl: process.env.GEMINI_BASE_URL } : undefined,
    });
  }
  return client;
}

// ---------- 4. Build what we send to the AI ----------
function buildRequest(prompt, currentFiles, history) {
  if (!currentFiles) {
    return `Create a new website.\n\nUSER REQUEST:\n${prompt}`;
  }

  // Last few chat messages give the AI context ("make it darker" -> darker than what?)
  const recentChat = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'You'}: ${m.content}`)
    .join('\n');

  return `Edit the existing website.

RECENT CONVERSATION:
${recentChat || '(none)'}

CURRENT FILES (JSON):
${JSON.stringify(currentFiles)}

USER REQUEST:
${prompt}`;
}

// ---------- 5. Check and clean what the AI sent back ----------
function parseAiJson(text) {
  if (!text) return null;
  // Sometimes models wrap JSON in ```json ... ``` — remove that
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

const FORBIDDEN = ['/index.js', '/package.json', '/public/index.html'];

function normalizePath(path) {
  if (typeof path !== 'string') return null;
  let p = path.trim().replace(/\\/g, '/');
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.includes('..') || FORBIDDEN.includes(p)) return null;
  return p;
}

// Merge the AI's changed files into the current files
function mergeFiles(currentFiles, result) {
  const files = { ...(currentFiles || {}) };

  for (const removed of result.deletedFiles || []) {
    const p = normalizePath(removed);
    if (p && p !== '/App.js') delete files[p];
  }
  for (const file of result.files || []) {
    const p = normalizePath(file?.path);
    if (p && typeof file.content === 'string') files[p] = file.content;
  }
  return files;
}

// ---------- 6. Turn Gemini errors into clear messages ----------
// First line of the underlying error, so the cause is visible in the app too
function shortReason(error) {
  let text = String(error?.message || error || 'unknown error');
  try {
    text = JSON.parse(text)?.error?.message || text; // Gemini often sends a JSON body
  } catch {
    // not JSON, keep the plain text
  }
  const cause = error?.cause?.code || error?.cause?.message;
  return `${text.split('\n')[0].slice(0, 160)}${cause ? ` [${cause}]` : ''}`;
}

function toAiError(error) {
  if (error instanceof AiError) return error;
  if (error instanceof ApiError) {
    console.error(`Gemini API error ${error.status}: ${error.message}`);
    if (error.status === 429) {
      return new AiError(429, 'The free AI limit was reached. Please wait a minute and try again.');
    }
    if (error.status === 400 && /api key/i.test(error.message)) {
      return new AiError(503, 'The AI key on the server is invalid.');
    }
    if (error.status === 404) {
      return new AiError(503, 'AI model not found. Check GEMINI_MODEL in server/.env.');
    }
    if (error.status === 503) {
      return new AiError(503, 'The AI is overloaded right now. Please try again in a moment.');
    }
    if (error.status === 403) {
      return new AiError(503, 'The AI key on the server was rejected by Google (permission denied).');
    }
    if (error.status === 400 && /location/i.test(error.message)) {
      return new AiError(503, 'Gemini is not available in the server\'s region.');
    }
    return new AiError(502, `The AI could not generate the website (Gemini ${error.status}: ${shortReason(error)}).`);
  }
  console.error('AI request failed:', error);
  return new AiError(502, `The AI could not generate the website (${shortReason(error)}).`);
}

// ---------- 7. Main function ----------
/**
 * @param {string} prompt        what the user asked for
 * @param {object|null} currentFiles  { "/App.js": "..." } or null for a new website
 * @param {Array} history        previous chat messages [{ role, content }]
 * @returns {Promise<{ files: object, message: string }>}
 */
async function generateWebsite(prompt, currentFiles = null, history = []) {
  const ai = getClient();
  const contents = buildRequest(prompt, currentFiles, history);
  let lastError = null;

  // Outer loop: try each model until one works
  for (const model of getModels()) {
    // Inner loop: same model again if it sent broken JSON
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      let response;
      try {
        response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_PROMPT,
            responseMimeType: 'application/json',
            responseJsonSchema: RESPONSE_SCHEMA,
            temperature: 0.7,
          },
        });
      } catch (error) {
        const canTryNext = error instanceof ApiError && TRY_NEXT_MODEL.includes(error.status);
        if (!canTryNext) throw toAiError(error); // e.g. invalid key -> no point trying other models
        console.warn(`Model ${model} failed (${error.status}), trying the next model...`);
        lastError = error;
        break; // go to the next model
      }

      const result = parseAiJson(response.text);
      if (result && Array.isArray(result.files)) {
        const files = mergeFiles(currentFiles, result);
        if (typeof files['/App.js'] === 'string') {
          console.log(`Website generated with ${model}`);
          return {
            files,
            message: (typeof result.message === 'string' && result.message.trim()) || 'Done!',
          };
        }
      }
      console.warn(`${model} returned invalid output (attempt ${attempt}/${MAX_ATTEMPTS})`);
      lastError = new AiError(502, 'The AI returned an incomplete website. Please try again.');
    }
  }

  throw toAiError(lastError);
}

module.exports = { generateWebsite, AiError };
