// Lists the Gemini models your API key can use for text generation.
// Run from the server folder:  npm run models
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

(async () => {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is missing in server/.env');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const pager = await ai.models.list();

  console.log('Models that support generateContent:\n');
  for await (const model of pager) {
    if (model.supportedActions?.includes('generateContent')) {
      console.log(`  ${model.name.replace('models/', '').padEnd(40)} ${model.displayName || ''}`);
    }
  }
  console.log('\nPut one of these in server/.env as GEMINI_MODEL=... (or leave it empty to use the fallback list in services/aiService.js)');
})().catch((error) => {
  console.error('Could not list models:', error.message);
  process.exit(1);
});
