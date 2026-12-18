import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function generateNames({ annual }) {
    const rows = Object.entries(annual).map(([date, names]) => {
        const iso = '2000-' + date;
        const parsed = new Date(iso);
        if (
            !Number.isFinite(parsed.getTime()) ||
            parsed.toISOString().slice(0, 10) !== iso ||
            !Array.isArray(names) ||
            !names.length ||
            !names.every((n) => typeof n === 'string' && n.trim())
        ) {
            throw new TypeError('Invalid names or date for ' + date);
        }
        return '    ' + Number(date.replace('-', '')) + ': names(' + JSON.stringify(names) + ')';
    });
    return `// Generated from namedays.json by npm run build:namedays.
function names(values) {
    return Object.freeze({ namedays: Object.freeze(values) });
}

export default Object.freeze({
    __proto__: null,
${rows.join(',\n')}
});
`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const src = new URL('../src/plugins/namedays.json', import.meta.url);
    const dest = new URL('./namedays.mjs', src);
    const output = generateNames(JSON.parse(readFileSync(src, 'utf8')));
    if (process.argv.includes('--check')) {
        if (readFileSync(dest, 'utf8').replaceAll('\r\n', '\n') !== output) {
            throw new Error('Run npm run build:namedays to refresh the name index.');
        }
    } else {
        writeFileSync(dest, output);
    }
}
