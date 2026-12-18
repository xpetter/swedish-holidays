// Exercise the tarball from outside the checkout so self-references cannot hide missing files.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
    copyFileSync,
    mkdirSync,
    statSync,
    readdirSync,
    readFileSync,
    mkdtempSync,
    writeFileSync,
    rmSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import sv from '../src/locales/sv.mjs';

const dir = mkdtempSync(join(tmpdir(), 'swedish-calendar-'));
const compile = (compiler, args) =>
    execFileSync(
        process.execPath,
        [
            resolve('node_modules', compiler, 'bin/tsc'),
            '--strict',
            '--noUncheckedIndexedAccess',
            ...args
        ],
        { cwd: dir, stdio: 'inherit' }
    );
const npm = (args, cwd) =>
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' });
try {
    npm(['pack', '--ignore-scripts', '--silent', '--pack-destination', dir], process.cwd());
    const filename = readdirSync(dir).find((name) => name.endsWith('.tgz'));
    if (!filename) {
        throw new Error('Missing npm tarball');
    }
    const bytes = statSync(join(dir, filename)).size;
    console.log('Tarball bytes', bytes);
    if (bytes > 72 * 1024) {
        throw new Error('npm package exceeds 72 KiB');
    }
    writeFileSync(join(dir, 'package.json'), '{"private":true}');
    npm(
        ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + filename],
        dir
    );
    execFileSync(
        process.execPath,
        [
            '--input-type=module',
            '-e',
            `
        import calendar from 'swedish-calendar';
        for(const code of ['sv','en','da','fi','is','nb','de','fr']){
          const {default:pack}=await import('swedish-calendar/locales/'+code);
          if(pack.locale!==code) throw Error('Wrong language pack');
          if(calendar.getSwedishDayInfo('2026-12-24',{locale:pack.locale}).holidayName!==pack.holidays.christmas_eve) throw Error('Locale mismatch');
        }
    `
        ],
        { cwd: dir }
    );
    const esm = "import calendar, {addBusinessDays} from 'swedish-calendar';";
    const cjs = "const calendar = require('swedish-calendar'); const {addBusinessDays} = calendar;";
    const minJS = 'swedish-calendar/dist/swedish-calendar.min.js';
    const minESM = 'swedish-calendar/dist/swedish-calendar.min.mjs';
    for (const [mode, source] of [
        ['module', esm],
        ['commonjs', cjs],
        ['module', esm.replace('swedish-calendar', minESM)],
        ['commonjs', cjs.replace('swedish-calendar', minJS)]
    ]) {
        execFileSync(
            process.execPath,
            [
                '--input-type=' + mode,
                '-e',
                source +
                    "if (calendar.addBusinessDays !== addBusinessDays || addBusinessDays('2026-12-23',1) !== '2026-12-28') throw Error('Invalid calendar export');"
            ],
            { cwd: dir }
        );
    }
    writeFileSync(
        join(dir, 'consumer.mts'),
        esm +
            `
 import compact from 'swedish-calendar/dist/swedish-calendar.min.mjs';
 const dateFromCompact: string=compact.getEasterSunday(2026);
 // @ts-expect-error the default export is the calendar object, not another module namespace
 calendar.default.getEasterSunday(2026);
 // @ts-expect-error the minified ESM build has the same default export
 compact.default.getEasterSunday(2026);
 import english from 'swedish-calendar/locales/en';
 const englishName:string=english.holidays.christmas_eve;
 import type {HolidayKey, LocalePack} from 'swedish-calendar';
 const dictionary:Record<HolidayKey,string>=${JSON.stringify(sv.holidays)};
 const partial:LocalePack={locale:'es',holidays:{christmas_eve:'Nochebuena'}};
 const christmas=calendar.getSwedishDayInfo('2026-12-24',{locale:'en-GB'});
 const key:HolidayKey|null=christmas.holidayKey;
 const keys:HolidayKey[]=christmas.holidayKeys;
 const formatLocale:string=christmas.formatLocale;
 const named=calendar.getSwedishNamedDays(2026,{locale:'fr-CA'})[0]!;
 const namedLocale:string=named.formatLocale;
 const name:string=english.holidays[named.key];
 // @ts-expect-error a misspelling is not a holiday key
 english.holidays.christmas_evee;
 // @ts-expect-error custom translations also use known holiday keys
 calendar.createSwedishCalendar().registerLocale('pt',{holidays:{christmas_evee:'Natal'}});
 const translated=calendar.createSwedishCalendar({locale:'en'});
 const label:string=translated.getSwedishDayInfo('2026-12-24').dayName;
 const month:string=calendar.getSwedishMonth(2026,1,{locale:'sv'})[0]!.monthName;
 translated.registerLocale(partial.locale,partial);
 translated.registerLocale('es',{holidays:{christmas_day:'Navidad'}});
 const regional = {holidays:{christmas_day:'Natal',christmas_eve:'Véspera de Natal'}} as const;
 translated.registerLocale('pt-BR',regional);
 translated.registerLocale('pt',{holidays:{...english.holidays,christmas_day:'Natal'}});
 // @ts-expect-error a custom pack must supply at least one translation
 const emptyPack:LocalePack={locale:'pt', holidays:{}};
 // @ts-expect-error an empty dictionary cannot be registered
 translated.registerLocale('pt',{holidays:{}});
 const typo = {holidays:{christmas_day:'Natal',christmas_evee:'Véspera de Natal'}};
 // @ts-expect-error a recognized translation does not excuse a misspelled key
 translated.registerLocale('pt',typo);
 const undefinedName = {christmas_day:'Navidad',christmas_eve:undefined};
 // @ts-expect-error every supplied translation must be a string, even without exactOptionalPropertyTypes
 translated.registerLocale('es',{holidays:undefinedName});
 declare const validChoices: {christmas_day:string} | {easter_sunday:string};
 translated.registerLocale('es',{holidays:validChoices});
 declare const invalidChoices: {christmas_day:string;christmas_evee:string} | {christmas_day:string;easter_sunday:string};
 // @ts-expect-error a misspelling in one union branch must still be rejected
 translated.registerLocale('es',{holidays:invalidChoices});
 declare const overlapping: {christmas_day:string;christmas_evee:string} | {christmas_day:string};
 // @ts-expect-error check all keys even when the valid branch is structurally compatible
 translated.registerLocale('es',{holidays:overlapping});
 const holiday:string=translated.getSwedishNamedDays(2026,{locale:'fr'})[0]!.name;
 const mapped:string[]=['2026-12-24'].map(translated.getSwedishDayInfo).map(day=>day.dayName);
 const original:string[]=['2026-12-24'].map(calendar.getSwedishDayInfo).map(day=>day.dayNameSv);
 const fallback:string=translated.getSwedishDayInfo('2026-12-24',undefined).dayName;
 const fromDates:DayInfo[]=Array.from(['2026-12-24'], calendar.getSwedishDayInfo);
 const fromNames:string[]=Array.from([2026],translated.getSwedishNamedDays)[0]!.map(day=>day.name);
 const plainArgs:Parameters<typeof calendar.getSwedishDayInfo>=['2026-12-24'];
 const localizedArgs:Parameters<typeof calendar.getSwedishDayInfo>=['2026-12-24',{locale:'de'}];
 calendar.getSwedishDayInfo(...plainArgs);
 calendar.getSwedishDayInfo(...localizedArgs);
 const listArgs:Parameters<typeof translated.getSwedishNamedDays>=[2026,{locale:'fr'}];
 translated.getSwedishNamedDays(...listArgs);
 const weekArgs:Parameters<typeof calendar.getSwedishWeek>=[1,2026,{locale:'en'}];
 const factoryArgs:Parameters<typeof calendar.createSwedishCalendar>=[{locale:'fr',timeZone:'UTC'}];
 calendar.createSwedishCalendar(...factoryArgs).getSwedishWeek(...weekArgs);
 // @ts-expect-error a numeric index is not a public locale option
 const invalidArgs:Parameters<typeof calendar.getSwedishDayInfo>=['2026-12-24',0];
 declare const maybeOptions: {locale:string} | undefined;
 // @ts-expect-error an omitted locale has no localized fields
 calendar.getSwedishDayInfo('2026-12-24',maybeOptions).dayName;
 // @ts-expect-error an omitted locale has no localized names
 calendar.getSwedishNamedDays(2026,maybeOptions)[0]!.name;
 // @ts-expect-error a calendar with an optional locale may return a plain day
 calendar.createSwedishCalendar(maybeOptions).getSwedishDayInfo('2026-12-24').dayName;
 // @ts-expect-error locale must be a language tag
 calendar.getSwedishDayInfo('2026-01-01',{locale:42});
 import type {DayInfo, BusinessDayOptions} from 'swedish-calendar';
 const options:BusinessDayOptions={daysOff:['2026-05-15']};
 const date:string=addBusinessDays(new Date(),1,options);
 const day:DayInfo=calendar.getSwedishDayInfo(date);
 const cal = calendar.createSwedishCalendar({weekendDays:[6,7],timeZone:'Europe/Stockholm'});
 const last: string|null=cal.getLastBusinessDayOfMonth(2026,1);
 const count: number=cal.getBusinessDaysInMonth(2026,1);
 const schedule = {daysOff:['2026-01-05'], name:'Stockholm'};
 const typed: BusinessDayOptions=schedule;
 calendar.isSwedishBusinessDay(date,typed);
 calendar.isSwedishBusinessDay(date,schedule);
 const dates = ['2026-01-02','2026-05-15'];
 const working:string[]=dates.filter(calendar.isSwedishBusinessDay);
 const bridges:string[]=dates.filter(calendar.isSwedishBridgeDay);
 const after:string[]=dates.map(calendar.getNextBusinessDay);
 const before:string[]=Array.from(dates,calendar.getPreviousBusinessDay);
 const annual:string[][]=Array.from([2026,2027],calendar.getSwedishBridgeDays);
 const dayArgs:Parameters<typeof calendar.isSwedishBusinessDay>=[date];
 const shiftArgs:Parameters<typeof calendar.getNextBusinessDay>=[date,typed];
 const bridgeArgs:Parameters<typeof calendar.getSwedishBridgeDays>=[2026,typed];
 calendar.isSwedishBusinessDay(...dayArgs);
 calendar.getNextBusinessDay(...shiftArgs);
 calendar.getSwedishBridgeDays(...bridgeArgs);
 // @ts-expect-error callback indices are not public schedule options
 calendar.isSwedishBridgeDay(date,0);
 // @ts-expect-error unknown keys alone are not valid settings
 calendar.createSwedishCalendar({weekends:[6,7]});
 // @ts-expect-error a numeric timestamp is not a date input
 calendar.getSwedishDayInfo(42);
 `
    );
    writeFileSync(
        join(dir, 'invalid.cts'),
        `
        // @ts-expect-error language packs are ESM-only, use dynamic import from CommonJS
        import de from 'swedish-calendar/locales/de';
        console.log(de.holidays.christmas_eve);
        `
    );
    writeFileSync(
        join(dir, 'runtime.cts'),
        `
        import calendar = require('swedish-calendar');
        import compact = require('${minJS}');
        const dates:string[] = calendar.getSwedishBridgeDays(2026);
        const easter:string = compact.getEasterSunday(2026);
        if (easter !== '2026-04-05') throw Error('Invalid CommonJS export');
        import('swedish-calendar/locales/de').then(({default: de}) => {
            if (de.holidays.christmas_eve !== 'Heiligabend') throw Error('Invalid dynamic import');
        });
        `
    );
    writeFileSync(
        join(dir, 'runtime.mts'),
        `
        import calendar from 'swedish-calendar';
        import { getEasterSunday } from '${minJS}';
        import compact from '${minESM}';
        import de from 'swedish-calendar/locales/de';
        if (getEasterSunday(2026) !== compact.getEasterSunday(2026)) throw Error('Invalid ESM export');
        const eve = calendar.getSwedishDayInfo('2026-12-24', {locale: 'de-DE'});
        if (eve.formatLocale !== "de-DE" || eve.holidayName !== de.holidays.christmas_eve) throw Error('Invalid locale import');
        `
    );
    compile('typescript5', [
        '--noEmit',
        '--module',
        'esnext',
        '--moduleResolution',
        'bundler',
        '--allowSyntheticDefaultImports',
        'false',
        'runtime.mts'
    ]);
    for (const compiler of ['typescript5', 'typescript6', 'typescript']) {
        compile(compiler, [
            '--module',
            'nodenext',
            '--noEmit',
            '--exactOptionalPropertyTypes',
            'consumer.mts'
        ]);
        compile(compiler, [
            '--module',
            'nodenext',
            'consumer.mts',
            'invalid.cts',
            'runtime.mts',
            'runtime.cts'
        ]);
        for (const script of ['runtime.mjs', 'runtime.cjs']) {
            execFileSync(process.execPath, [script], { cwd: dir, stdio: 'inherit' });
        }
    }
    const destination = process.env.PACK_DESTINATION;
    if (destination) {
        mkdirSync(destination, { recursive: true });
    }
    for (const entry of [minJS, minESM]) {
        const script = join(dir, 'node_modules', entry);
        const file = basename(script);
        const map = JSON.parse(readFileSync(script + '.map', 'utf8'));
        const source = '../src/' + file.replace('.min.', '.');
        assert.equal(map.file, file);
        assert.deepEqual(map.sources, [source]);
        assert.ok(map.mappings.length > 0);
        assert.equal(map.sourcesContent, undefined);
        const code = readFileSync(join(dirname(script), source), 'utf8').replaceAll('\r\n', '\n');
        assert.ok(code.length > 0);
        if (destination) {
            // Standalone downloads don't have the package's adjacent src directory.
            copyFileSync(script, join(destination, file));
            map.sourcesContent = [code];
            writeFileSync(join(destination, file + '.map'), JSON.stringify(map) + '\n');
        }
    }
    if (destination) {
        copyFileSync(join(dir, filename), join(destination, filename));
    }
    console.log('Verified ' + filename + ' (ESM, CommonJS, TypeScript)');
} finally {
    rmSync(dir, { recursive: true, force: true });
}
