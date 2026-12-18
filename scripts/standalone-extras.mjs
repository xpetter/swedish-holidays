import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { minify } from 'terser';

// Release downloads share a directory. Keep both data and code out of the core bundle.
export async function standaloneExtras(root) {
    const read = (path) => readFileSync(join(root, 'src', path), 'utf8');
    const source = read('extras.mjs')
        .replace('./swedish-calendar.mjs', './swedish-calendar.min.mjs')
        .replace('./plugins/flagdays.mjs', './flagdays.min.mjs')
        .replace('./plugins/namedays.mjs', './namedays.min.mjs');
    const options = { module: true, compress: { passes: 2 } };
    const { code } = await minify(source, options);
    const flags = (await minify(read('plugins/flagdays.mjs'), options)).code;
    const data = (await minify(read('plugins/namedays.mjs'), options)).code;
    const script = '/*! swedish-calendar | MIT License */\n' + code + '\n';
    const jsBytes = gzipSync(script).length;
    const dataBytes = gzipSync(data).length;
    const flagBytes = gzipSync(flags).length;
    console.log('Optional plugin downloads (gzip bytes)', { jsBytes, dataBytes, flagBytes });
    if (jsBytes > 2048 || dataBytes > 4096 || flagBytes > 1024) {
        throw new Error('Optional browser assets exceed their download budgets');
    }
    return {
        'swedish-calendar.extras.min.mjs': script,
        'namedays.min.mjs': data,
        'flagdays.min.mjs': flags,
        'plugin.schema.json': read('plugins/plugin.schema.json')
    };
}
