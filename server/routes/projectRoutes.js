const express = require('express');
const {
  listProjects,
  createProject,
  getProject,
  chatProject,
  saveFiles,
  publishProject,
  deleteProject,
  getPublicProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { aiLimit } = require('../middleware/aiLimit');

const router = express.Router();

// PUBLIC — must come BEFORE router.use(protect) and before "/:id",
// otherwise Express would think "public" is a project id.
router.get('/public/:id', getPublicProject);

// Everything below needs a logged-in user
router.use(protect);

router.get('/', listProjects);
router.post('/', aiLimit, createProject); // aiLimit: max N AI calls per day
router.get('/:id', getProject);
router.delete('/:id', deleteProject);
router.post('/:id/chat', aiLimit, chatProject);
router.put('/:id/files', saveFiles);
router.post('/:id/publish', publishProject);

module.exports = router;
