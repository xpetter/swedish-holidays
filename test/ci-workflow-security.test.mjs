import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const workflowDirectory = new URL('../.github/workflows/', import.meta.url);

test('external workflow actions use immutable commit SHAs', () => {
    const workflows = readdirSync(workflowDirectory).filter((name) => /\.ya?ml$/.test(name));
    assert.ok(workflows.length > 0, 'Expected at least one workflow to validate');

    for (const name of workflows) {
        const content = readFileSync(new URL(name, workflowDirectory), 'utf8');
        const references = content.matchAll(/^\s*(?:-\s*)?uses:\s*['"]?([^\s'"#]+)/gm);

        for (const [, reference] of references) {
            if (reference.startsWith('./')) {
                continue;
            }

            assert.match(
                reference,
                /^[^@\s]+@[a-fA-F0-9]{40}$/,
                name + ': ' + reference + ' must reference a full 40-character commit SHA'
            );
        }
    }
});

function workflow(name) {
    return readFileSync(new URL(name + '.yml', workflowDirectory), 'utf8').replaceAll('\r\n', '\n');
}

test('CI and release packaging run read-only without saved checkout credentials', () => {
    for (const name of ['ci', 'package']) {
        const source = workflow(name);
        assert.match(source, /^permissions:\n {2}contents: read$/m);
        assert.doesNotMatch(source, /: write\b|write-all/);
        const checkouts = source.match(/- uses: actions\/checkout@/g);
        const safe = source.match(
            /- uses: actions\/checkout@[^\n]*\n +with:\n +persist-credentials: false/g
        );
        assert.ok(checkouts?.length);
        assert.equal(safe?.length, checkouts.length);
    }
});

test('both release paths stage the same verified tarball and browser builds', () => {
    for (const name of ['ci', 'release-assets']) {
        assert.match(workflow(name), /uses: \.\/\.github\/workflows\/package\.yml/);
    }
    const pack = workflow('package');
    assert.match(pack, /test "\$GITHUB_REF" = "refs\/tags\/v\$\(jq -r \.version package\.json\)"/);
    assert.match(pack, /PACK_DESTINATION: .*release-assets/);
    assert.match(
        pack,
        /npm run check:dist[\s\S]*npm run check:package[\s\S]*test -s .*\.tgz"[\s\S]*actions\/upload-artifact@/
    );
    assert.match(
        pack,
        /for asset in "\$PACK_DESTINATION"\/swedish-calendar\.min\.\{js,mjs\}\{,\.map\}/
    );
    for (const file of [
        'swedish-calendar.extras.min.mjs',
        'namedays.min.mjs',
        'flagdays.min.mjs',
        'plugin.schema.json'
    ]) {
        assert.ok(pack.includes(file));
        assert.ok(workflow('release-assets').includes(file));
    }
    assert.match(pack, /test -s "\$asset"/);
    assert.doesNotMatch(pack, /npm (pack|publish)\b/);
});

test('only the isolated upload job can write release assets', () => {
    const [prepare, attach] = workflow('release-assets').split('\n  attach:');
    assert.match(prepare, /types: \[published\]/);
    assert.doesNotMatch(prepare, /: write\b|write-all/);
    assert.match(attach, /needs: package/);
    assert.match(attach, /contents: write/);
    assert.match(attach, /actions\/download-artifact@/);
    assert.doesNotMatch(attach, /actions\/checkout|\b(npm|npx|node)\b/);
    assert.match(attach, /gh release upload "\$TAG".*\.tgz".*\.min\.\{js,mjs\}\{,\.map\}/);
});
