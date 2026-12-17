// Exercise the tarball from outside the checkout so self-references cannot hide missing files.
import { execFileSync } from 'node:child_process';
import { statSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'swedish-holidays-'));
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
    if (bytes > 96 * 1024) {
        throw new Error('npm package exceeds 96 KiB');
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
        import calendar from 'swedish-holidays';
        for(const code of ['sv','en','da','fi','is','nb','de','fr']){
          const {default:pack}=await import('swedish-holidays/locales/'+code);
          if(pack.locale!==code) throw Error('Wrong language pack');
          if(calendar.getSwedishDayInfo('2026-12-24',{locale:pack.locale}).holidayName!==pack.holidays.christmas_eve) throw Error('Locale mismatch');
        }
    `
        ],
        { cwd: dir }
    );
    const esm = "import calendar, {addBusinessDays} from 'swedish-holidays';";
    const cjs = "const calendar = require('swedish-holidays'); const {addBusinessDays} = calendar;";
    const minJS = 'swedish-holidays/dist/swedish-calendar.min.js';
    const minESM = 'swedish-holidays/dist/swedish-calendar.min.mjs';
    for (const entry of [minJS, minESM]) {
        if (!statSync(join(dir, 'node_modules', entry + '.map')).size) {
            throw new Error('Empty source map for ' + entry);
        }
    }
    for (const [mode, source] of [
        ['module', esm],
        ['commonjs', cjs],
        ['module', esm.replace('swedish-holidays', minESM)],
        ['commonjs', cjs.replace('swedish-holidays', minJS)]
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
 import compact from 'swedish-holidays/dist/swedish-calendar.min.mjs';
 const dateFromCompact: string=compact.getEasterSunday(2026);
 import english from 'swedish-holidays/locales/en';
 const englishName:string=english.holidays.christmas_eve;
 const translated=calendar.createSwedishCalendar({locale:'en'});
 const label:string=translated.getSwedishDayInfo('2026-12-24').dayName;
 const month:string=calendar.getSwedishMonth(2026,1,{locale:'sv'})[0].monthName;
 translated.registerLocale('es',{holidays:{christmas_day:'Navidad'}});
 const holiday:string=translated.getSwedishNamedDays(2026,{locale:'fr'})[0].name;
 const mapped:string[]=['2026-12-24'].map(translated.getSwedishDayInfo).map(day=>day.dayName);
 const original:string[]=['2026-12-24'].map(calendar.getSwedishDayInfo).map(day=>day.dayNameSv);
 const fallback:string=translated.getSwedishDayInfo('2026-12-24',undefined).dayName;
 const fromDates:DayInfo[]=Array.from(['2026-12-24'], calendar.getSwedishDayInfo);
 const fromNames:string[]=Array.from([2026],translated.getSwedishNamedDays)[0].map(day=>day.name);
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
 calendar.getSwedishNamedDays(2026,maybeOptions)[0].name;
 // @ts-expect-error a calendar with an optional locale may return a plain day
 calendar.createSwedishCalendar(maybeOptions).getSwedishDayInfo('2026-12-24').dayName;
 // @ts-expect-error locale must be a language tag
 calendar.getSwedishDayInfo('2026-01-01',{locale:42});
 import type {DayInfo, BusinessDayOptions} from 'swedish-holidays';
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
 // @ts-expect-error unknown keys alone are not valid settings
 calendar.createSwedishCalendar({weekends:[6,7]});
 // @ts-expect-error a numeric timestamp is not a date input
 calendar.getSwedishDayInfo(42);
 `
    );
    writeFileSync(
        join(dir, 'consumer.cts'),
        "import c = require('swedish-holidays'); const dates:string[]=c.getSwedishBridgeDays(2026); import compact = require('swedish-holidays/dist/swedish-calendar.min.js'); const day:string=compact.getEasterSunday(2026);"
    );
    for (const compiler of ['typescript5', 'typescript6', 'typescript']) {
        execFileSync(
            process.execPath,
            [
                resolve('node_modules', compiler, 'bin/tsc'),
                '--strict',
                '--noEmit',
                '--module',
                'nodenext',
                'consumer.mts',
                'consumer.cts'
            ],
            { cwd: dir, stdio: 'inherit' }
        );
    }
    console.log('Verified ' + filename + ' (ESM, CommonJS, TypeScript)');
} finally {
    rmSync(dir, { recursive: true, force: true });
}
