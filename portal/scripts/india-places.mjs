// Writes public/india-places-data.js: every Indian state and union territory with its cities, for the State and City
// lists (public/india-places.js). The data comes from the @vishivish18/india-states-cities library; its version is fixed
// in package.json. The file is kept in the project, so a normal build does not need the library and the page never asks
// another website for the list.
//   npm run places      after changing the library version
import { writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const LIB = '@vishivish18/india-states-cities';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** the text of public/india-places-data.js */
export async function placesFile() {
  const require = createRequire(import.meta.url);
  const { getStates, getCities, findCity } = require(LIB);
  // the library uses its old city names (Bangalore → Bengaluru) but does not export them: read them from its code
  const code = await readFile(require.resolve(LIB), 'utf8');
  const from = code.indexOf('var CITY_ALIASES = '), to = code.indexOf('\n};', from);
  if (from < 0 || to < 0) throw new Error(LIB + ': the list of old city names was not found (the library changed)');
  const old = vm.runInNewContext('(' + code.slice(from + 'var CITY_ALIASES = '.length, to + 2) + ')');
  const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const lines = getStates().map((s) => {
    const row = { c: getCities(s.code).map(upper).join('|') };
    const names = Object.keys(old[s.code] || {});
    if (names.length) row.o = Object.fromEntries(names.map((n) => [n, upper(findCity(s.code, n))]));
    return JSON.stringify(s.name) + ':' + JSON.stringify(row);
  });
  if (lines.length !== 36) throw new Error('expected 28 states and 8 union territories, got ' + lines.length);
  return '/* States and cities of India. Made by scripts/india-places.mjs: do not edit by hand.\n' +
    '   c = cities, o = old or short names. Source: ' + LIB + ' ' + require(LIB + '/package.json').version + ',\n' +
    '   from the countries-states-cities database by Darshan Gada and contributors, Open Database License (ODbL) 1.0:\n' +
    '   https://github.com/dr5hn/countries-states-cities-database */\n' +
    'window.INDIA_PLACES={\n' + lines.join(',\n') + '\n};\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const text = await placesFile();
  await writeFile(join(root, 'public/india-places-data.js'), text);
  console.log('written public/india-places-data.js (' + Math.round(text.length / 1024) + ' KB)');
}
