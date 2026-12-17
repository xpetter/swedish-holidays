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
    if (bytes > 32 * 1024) {
        throw new Error('npm package exceeds 32 KiB');
    }
    writeFileSync(join(dir, 'package.json'), '{"private":true}');
    npm(
        ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + filename],
        dir
    );
    const esm = "import calendar, {addBusinessDays} from 'swedish-holidays';";
    const cjs = "const calendar = require('swedish-holidays'); const {addBusinessDays} = calendar;";
    for (const [mode, source] of [
        ['module', esm],
        ['commonjs', cjs]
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
        "import c = require('swedish-holidays'); const dates:string[]=c.getSwedishBridgeDays(2026);"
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
