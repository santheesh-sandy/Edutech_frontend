// The chatbot engine lives in the separate ingage-backend project. Portal tools that need
// them (local dev server, AI checks, course export, chatbot tests) find that project next to ingage-frontend
// (../ingage-backend) or where INGAGE_BACKEND_DIR points. Without it, tests that need it are skipped.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const BACKEND_DIR = resolve(process.env.INGAGE_BACKEND_DIR || join(here, '..', '..', '..', 'ingage-backend'));
const file = (rel) => join(BACKEND_DIR, rel);
const load = async (rel) => (existsSync(file(rel)) ? import(pathToFileURL(file(rel)).href) : null);

export const engine = await load('src/services/chat-engine.service.js');
// test(name, needEngine, fn): skipped, with the reason, when the backend project is not there
export const needEngine = engine ? {} : { skip: 'ingage-backend project not found next to ingage-frontend (or set INGAGE_BACKEND_DIR)' };
export function requireEngine() {
  if (!engine) throw new Error('The chatbot engine is in the ingage-backend project, not found at ' + BACKEND_DIR + '. Put it next to ingage-frontend or set INGAGE_BACKEND_DIR.');
  return engine;
}
