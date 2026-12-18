import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { minify } from 'terser';
import calendar from '../src/swedish-calendar.js';

const publicNames = new RegExp('^(' + Object.keys(calendar).join('|') + ')$');

const root = new URL('../', import.meta.url);
const { name, version, license } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const copyright = readFileSync(new URL('LICENSE', root), 'utf8').split(/\r?\n/)[2];
const banner = `/*! ${name} v${version} | ${copyright} | ${license} License */`;
const check = process.argv.includes('--check');
const dist = new URL('dist/', root);
if (!check) {
    mkdirSync(dist, { recursive: true });
}

function emit(file, content) {
    const target = new URL(file, dist);
    if (!check) {
        writeFileSync(target, content);
    } else if (readFileSync(target, 'utf8') !== content) {
        throw new Error(`Stale dist/${file}. Run npm run build.`);
    }
}

for (const ext of ['js', 'mjs']) {
    const source = `../src/swedish-calendar.${ext}`;
    const filename = `swedish-calendar.min.${ext}`;
    const input = readFileSync(new URL(source, dist), 'utf8').replaceAll('\r\n', '\n');
    const { code, map } = await minify(
        { [source]: input },
        {
            module: ext === 'mjs',
            keep_fnames: publicNames,
            format: { comments: false, preamble: banner },
            sourceMap: { filename, url: filename + '.map' }
        }
    );
    const output = code + '\n';
    const bytes = Buffer.byteLength(output);
    const gzip = gzipSync(output).length;
    console.log(`${filename}: ${Buffer.byteLength(input)} -> ${bytes} bytes (${gzip} gzip)`);
    if (check && (bytes > 27 * 1024 || gzip > 8 * 1024 || bytes >= Buffer.byteLength(input))) {
        throw new Error(filename + ' exceeds the browser size budget');
    }
    emit(filename, output);
    emit(filename + '.map', map + '\n');
}
