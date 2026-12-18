// Inline language dictionaries so the classic and ESM downloads need no extra requests.
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

const { exports: entries } = JSON.parse(readFileSync('package.json', 'utf8'));
const packs = {};
for (const path of Object.keys(entries)) {
    if (!path.startsWith('./locales/')) {
        continue;
    }
    const { default: pack } = await import('swedish-calendar/' + path.slice(2));
    if (path !== './locales/' + pack.locale) {
        throw new Error('Locale mismatch in ' + path);
    }
    packs[pack.locale] = pack.holidays;
}

const file = 'src/swedish-calendar.js';
const source = readFileSync(file, 'utf8');
const start = '// Built-in translations (generated from src/locales)';
const end = '// End translations';
const i = source.indexOf(start),
    j = source.indexOf(end);
if (i < 0 || j < i) {
    throw new Error('Missing translation markers');
}
const dictionaries = JSON.stringify(packs);
const block = await format('const translations = ' + dictionaries + ';', {
    ...(await resolveConfig(file)),
    filepath: file,
    printWidth: 96
});
const output =
    source.slice(0, i) +
    start +
    '\n    ' +
    block.trim().replaceAll('\n', '\n    ') +
    '\n    ' +
    source.slice(j);
if (process.argv.includes('--check')) {
    if (source !== output) {
        throw new Error('Stale translations. Run npm run build.');
    }
} else if (source !== output) {
    writeFileSync(file, output);
}
