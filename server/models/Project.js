const mongoose = require('mongoose');

// One chat message (user prompt or AI reply)
const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

// One code file. Stored as an ARRAY of { path, content } because MongoDB
// does not like object keys with dots, e.g. { "/App.js": "..." }.
const fileSchema = new mongoose.Schema(
  {
    path: { type: String, required: true },
    content: { type: String, default: '' },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    // Who owns this project. index = fast "find all projects of this user"
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '' },
    version: { type: Number, default: 1 },
    published: { type: Boolean, default: false },
    messages: [messageSchema],
    files: [fileSchema],
  },
  { timestamps: true },
);

// ---------- Convert between the two file formats ----------
// DB:       [{ path: "/App.js", content: "..." }]
// Frontend: { "/App.js": "..." }
projectSchema.statics.filesToArray = (filesObject) =>
  Object.entries(filesObject).map(([path, content]) => ({ path, content }));

// When a project is sent as JSON, give the frontend the object format
projectSchema.set('toJSON', {
  transform(doc, ret) {
    if (Array.isArray(ret.files)) {
      ret.files = Object.fromEntries(ret.files.map((f) => [f.path, f.content]));
    }
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Project', projectSchema);
