const Project = require('../models/Project');
const { generateWebsite } = require('../services/aiService');

const MAX_PROMPT_LENGTH = 2000;
const MAX_FILES = 60;

// ---------- Helpers ----------

function readPrompt(req, res) {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Please describe what you want' });
    return null;
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({ error: `Prompt is too long (max ${MAX_PROMPT_LENGTH} characters)` });
    return null;
  }
  return prompt;
}

// Find a project that belongs to the logged-in user.
// Someone else's project -> 404 (we don't even admit it exists).
async function findOwnProject(req, res) {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return null;
  }
  return project;
}

// Call the AI. If it fails, give the user's daily credit back, then let
// the error go to the error handler in server.js.
async function runAi(req, prompt, currentFiles, history) {
  try {
    return await generateWebsite(prompt, currentFiles, history);
  } catch (error) {
    await req.refundAiCredit?.();
    throw error;
  }
}

// Files must look like { "/App.js": "code", ... }
function isValidFiles(files) {
  if (!files || typeof files !== 'object' || Array.isArray(files)) return false;
  const entries = Object.entries(files);
  return (
    entries.length > 0 &&
    entries.length <= MAX_FILES &&
    entries.every(
      ([path, content]) =>
        path.startsWith('/') && !path.includes('..') && typeof content === 'string',
    )
  );
}

// ---------- Handlers ----------

// GET /api/projects  -> list (small: no files, no messages)
async function listProjects(req, res) {
  const projects = await Project.find({ user: req.user._id })
    .select('name description version published createdAt updatedAt')
    .sort({ updatedAt: -1 });
  res.json(projects);
}

// POST /api/projects  body: { prompt }  -> generate a new website
async function createProject(req, res) {
  const prompt = readPrompt(req, res);
  if (!prompt) return;

  const { files, message } = await runAi(req, prompt, null, []);

  const project = await Project.create({
    user: req.user._id,
    name: prompt.length > 40 ? `${prompt.slice(0, 40)}…` : prompt,
    description: prompt,
    files: Project.filesToArray(files),
    messages: [
      { role: 'user', content: prompt },
      { role: 'assistant', content: message },
    ],
  });

  res.status(201).json(project);
}

// GET /api/projects/:id  -> full project (owner only)
async function getProject(req, res) {
  const project = await findOwnProject(req, res);
  if (project) res.json(project);
}

// POST /api/projects/:id/chat  body: { prompt }  -> AI changes the website
async function chatProject(req, res) {
  const prompt = readPrompt(req, res);
  if (!prompt) return;
  const project = await findOwnProject(req, res);
  if (!project) return;

  const { files: currentFiles, messages } = project.toJSON(); // object format for the AI
  const { files, message } = await runAi(req, prompt, currentFiles, messages);

  project.files = Project.filesToArray(files);
  project.messages.push({ role: 'user', content: prompt }, { role: 'assistant', content: message });
  project.version += 1;
  await project.save();

  res.json(project);
}

// PUT /api/projects/:id/files  body: { files }  -> save manual code edits
async function saveFiles(req, res) {
  if (!isValidFiles(req.body?.files)) {
    return res.status(400).json({ error: 'Invalid files' });
  }
  const project = await findOwnProject(req, res);
  if (!project) return;

  project.files = Project.filesToArray(req.body.files);
  await project.save();
  res.json({ success: true });
}

// POST /api/projects/:id/publish
async function publishProject(req, res) {
  const project = await findOwnProject(req, res);
  if (!project) return;

  project.published = true;
  await project.save();
  res.json({ published: true });
}

// DELETE /api/projects/:id
async function deleteProject(req, res) {
  const result = await Project.deleteOne({ _id: req.params.id, user: req.user._id });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ message: 'Project deleted' });
}

// GET /api/projects/public/:id  -> NO login. Only published projects,
// and only what's needed to show the site (no chat history, no owner).
async function getPublicProject(req, res) {
  const project = await Project.findOne({ _id: req.params.id, published: true }).select(
    'name files',
  );
  if (!project) {
    return res.status(404).json({ error: 'Website unavailable or not published yet' });
  }
  res.json(project);
}

module.exports = {
  listProjects,
  createProject,
  getProject,
  chatProject,
  saveFiles,
  publishProject,
  deleteProject,
  getPublicProject,
};
