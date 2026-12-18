import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import * as esm from 'swedish-calendar';
import * as minESM from 'swedish-calendar/dist/swedish-calendar.min.mjs';

const require = createRequire(import.meta.url);
const commonjs = require('swedish-calendar');
const source = readFileSync(new URL('../src/swedish-calendar.js', import.meta.url), 'utf8');
const argumentsByName = {
    createSwedishCalendar: [],
    getPreviousHoliday: ['2026-03-01'],
    getDaysUntilNextHoliday: ['2026-03-01'],
    getHolidaysBetween: ['2026-01-01', '2026-02-01'],
    getSwedishMonth: [2026, 1],
    getSwedishWeek: [1, 2026],
    getEasterSunday: [2026],
    getMidsummerDay: [2026],
    getAllSaintsDay: [2026],
    getBusinessDays: ['2026-01-01', '2026-02-01'],
    getBusinessDaysInMonth: [2026, 2],
    getLastBusinessDayOfMonth: [2026, 2],
    isSwedishBridgeDay: ['2026-01-02'],
    getStockholmDate: [new Date(0)],
    isSwedishBusinessDay: ['2026-01-02'],
    getNextBusinessDay: ['2026-01-02'],
    getPreviousBusinessDay: ['2026-01-02'],
    addBusinessDays: ['2026-01-02', 3],
    countBusinessDays: ['2026-01-02', '2026-01-08'],
    getNextHoliday: ['2026-01-02'],
    getSwedishBridgeDays: [2026],
    getSwedishCalendar: [2026],
    getSwedishPublicHolidays: [2026],
    getSwedishHolidayEves: [2026],
    getSwedishDayInfo: ['2008-05-01'],
    getSwedishDayInfoByIsoWeek: [25, 5, 2026],
    getIsoDateFromWeek: [25, 5, 2026],
    getDateFromIsoWeek: [25, 5, 2026],
    getIsoWeeksInYear: [2026],
    isSwedishPublicHoliday: ['2026-12-25'],
    isSwedishRedDay: ['2026-12-25'],
    isSwedishWorkFreeDay: ['2026-12-24'],
    isSwedishHolidayEve: ['2026-12-24'],
    getSwedishNamedDays: [2026],
    getSwedishRedDays: [2026],
    getSwedishWorkFreeDays: [2026]
};

function checkApi(api) {
    assert.deepEqual(Object.keys(api).sort(), Object.keys(argumentsByName).sort());
    for (const [name, args] of Object.entries(argumentsByName)) {
        assert.equal(typeof api[name], 'function', name);
        assert.equal(
            JSON.stringify(api[name](...args)),
            JSON.stringify(commonjs[name](...args)),
            name
        );
    }
}

test('minified CommonJS and ESM match all source exports', () => {
    const minJS = require('swedish-calendar/dist/swedish-calendar.min.js');
    checkApi(minJS);
    checkApi(minESM.default);
    assert.deepEqual(Object.keys(minESM), Object.keys(esm));
    const settings = { locale: 'en', daysOff: ['2026-01-05'], timeZone: 'Europe/Stockholm' };
    const reference = commonjs.createSwedishCalendar(settings);
    for (const api of [minJS, minESM.default]) {
        for (const name of Object.keys(commonjs)) {
            assert.equal(api[name].name, commonjs[name].name);
            assert.equal(minESM[name], minESM.default[name]);
        }
        const schedule = api.createSwedishCalendar(settings);
        assert.deepEqual(Object.keys(schedule), Object.keys(reference));
        for (const name of Object.keys(schedule)) {
            const args =
                name === 'registerLocale'
                    ? ['es', { holidays: { christmas_eve: 'Nochebuena' } }]
                    : argumentsByName[name];
            assert.deepEqual(schedule[name](...args), reference[name](...args));
        }
        assert.throws(() => api.getSwedishDayInfo('2026-02-29'), TypeError);
    }
});

test('both minified builds link to maps referencing the packaged sources', () => {
    const version = require('../package.json').version;
    for (const ext of ['js', 'mjs']) {
        const file = 'swedish-calendar.min.' + ext;
        const url = new URL('../dist/' + file, import.meta.url);
        const code = readFileSync(url, 'utf8');
        assert.ok(code.startsWith('/*! swedish-calendar v' + version + ' | Copyright'));
        assert.ok(code.includes('MIT License */'));
        assert.ok(code.trimEnd().endsWith('//# sourceMappingURL=' + file + '.map'));
        const map = JSON.parse(readFileSync(new URL(file + '.map', url), 'utf8'));
        assert.equal(map.version, 3);
        assert.equal(map.file, file);
        assert.ok(map.mappings.length > 0);
        assert.deepEqual(map.sources, ['../src/swedish-calendar.' + ext]);
        assert.equal(map.sourcesContent, undefined);
        assert.ok(readFileSync(new URL(map.sources[0], url), 'utf8').length > 0);
    }
});

test('installed and copied entry points load in a type module application', () => {
    const dir = mkdtempSync(join(tmpdir(), 'swedish-calendar-module-'));
    try {
        const pkg = join(dir, 'node_modules', 'swedish-calendar');
        mkdirSync(join(pkg, 'src'), { recursive: true });
        mkdirSync(join(dir, 'src'));
        writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
        copyFileSync(new URL('../package.json', import.meta.url), join(pkg, 'package.json'));
        for (const ext of ['js', 'mjs']) {
            const src = new URL('../src/swedish-calendar.' + ext, import.meta.url);
            copyFileSync(src, join(pkg, 'src', 'swedish-calendar.' + ext));
            copyFileSync(
                src,
                join(dir, 'src', 'swedish-calendar.' + (ext === 'js' ? 'cjs' : 'mjs'))
            );
        }
        writeFileSync(
            join(dir, 'app.cjs'),
            `
            const assert = require('node:assert/strict');
            const calendar = require('swedish-calendar');
            const copied = require('./src/swedish-calendar.cjs');
            assert.equal(calendar.getEasterSunday(2026), '2026-04-05');
            assert.equal(copied.isSwedishRedDay('2026-12-25'), true);
        `
        );
        writeFileSync(
            join(dir, 'app.js'),
            `
            import './app.cjs';
            import assert from 'node:assert/strict';
            import calendar from 'swedish-calendar';
            import copied, { isSwedishRedDay } from './src/swedish-calendar.mjs';
            assert.equal(calendar.getEasterSunday(2026), '2026-04-05');
            assert.equal(isSwedishRedDay('2026-12-25'), true);
            assert.equal(copied.getSwedishDayInfo('2026-12-24').holidayName, 'Julafton');
        `
        );
        const result = spawnSync(process.execPath, ['app.js'], { cwd: dir, encoding: 'utf8' });
        assert.equal(result.status, 0, result.stderr || String(result.error));
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('package ESM exports preserve every CommonJS API', () => {
    checkApi(esm.default);
    assert.deepEqual(Object.keys(esm).sort(), ['default', ...Object.keys(commonjs)].sort());
    for (const name of Object.keys(commonjs)) {
        assert.equal(esm[name], esm.default[name], name);
    }
});

for (const [build, script] of [
    ['source', source],
    ['minified', readFileSync(new URL('../dist/swedish-calendar.min.js', import.meta.url), 'utf8')]
]) {
    test(build + ' browser global and AMD preserve every API', () => {
        const context = { self: {} };
        runInNewContext(script, context);
        checkApi(context.self.SwedishCalendar);
        let amd;
        const define = (dependencies, factory) => {
            assert.equal(dependencies.length, 0);
            amd = factory();
        };
        define.amd = {};
        runInNewContext(script, { define });
        checkApi(amd);
    });
}

test('ESM dependency graph loads with browser module semantics and no CommonJS globals', () => {
    const entry = new URL('../src/swedish-calendar.mjs', import.meta.url).href;
    const result = spawnSync(
        process.execPath,
        [
            '--experimental-vm-modules',
            '--input-type=module',
            '-e',
            `
            import { readFileSync } from 'node:fs';
            import { createContext, SourceTextModule } from 'node:vm';
            import assert from 'node:assert/strict';
            const context = createContext({});
            const modules = new Map();
            function load(url) {
                if (!modules.has(url)) {
                    modules.set(url, new SourceTextModule(readFileSync(new URL(url), 'utf8'), {
                        context,
                        identifier: url
                    }));
                }
                return modules.get(url);
            }
            const module = load(${JSON.stringify(entry)});
            await module.link((specifier, parent) => load(new URL(specifier, parent.identifier).href));
            await module.evaluate();
            const api = module.namespace.default;
            const argsByName = ${JSON.stringify(argumentsByName)};
            argsByName.getStockholmDate = [new Date(0)];
            const expected = JSON.parse(readFileSync(0,'utf8'));
            assert.deepEqual(Object.keys(module.namespace).sort(), ['default', ...Object.keys(argsByName)].sort());
            for (const [name, args] of Object.entries(argsByName)) {
                assert.equal(module.namespace[name], api[name], name);
                assert.equal(JSON.stringify(api[name](...args)), expected[name], name);
            }
            assert.equal('SwedishCalendar' in context, false);
            `
        ],
        {
            encoding: 'utf8',
            input: JSON.stringify(
                Object.fromEntries(
                    Object.entries(argumentsByName).map(([name, args]) => [
                        name,
                        JSON.stringify(commonjs[name](...args))
                    ])
                )
            )
        }
    );
    assert.equal(result.status, 0, result.stderr || String(result.error));
});

test('1.1.1 exports and day records remain compatible', () => {
    const baseline = JSON.parse(readFileSync(new URL('./api-1.1.1.json', import.meta.url), 'utf8'));
    for (const api of [commonjs, esm, esm.default]) {
        for (const name of baseline.exports) {
            assert.equal(typeof api[name], 'function', name);
        }
        for (const expected of baseline.days) {
            const actual = api.getSwedishDayInfo(expected.date);
            for (const [field, value] of Object.entries(expected)) {
                assert.deepEqual(actual[field], value, expected.date + ' ' + field);
            }
        }
    }
});
