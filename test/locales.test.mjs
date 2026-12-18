import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import calendar from 'swedish-calendar';
import en from 'swedish-calendar/locales/en';
import sv from 'swedish-calendar/locales/sv';
import min from 'swedish-calendar/dist/swedish-calendar.min.mjs';

import da from 'swedish-calendar/locales/da';
import fi from 'swedish-calendar/locales/fi';
import icelandic from 'swedish-calendar/locales/is';
import nb from 'swedish-calendar/locales/nb';
import fr from 'swedish-calendar/locales/fr';
import de from 'swedish-calendar/locales/de';

const require = createRequire(import.meta.url);
const english = { locale: 'en' };
const eve = '2026-12-24';

for (const [format, api] of Object.entries({
    esm: calendar,
    cjs: require('swedish-calendar'),
    min,
    minJS: require('swedish-calendar/dist/swedish-calendar.min.js')
})) {
    test(format + ' preserves the original response and localizes all 23 named days', () => {
        const original = api.getSwedishNamedDays(2026);
        assert.equal(original.length, 23);
        assert.equal('name' in original[0], false);
        for (const pack of [sv, en, da, fi, icelandic, nb, fr, de]) {
            const localized = api.getSwedishNamedDays(2026, { locale: pack.locale });
            assert.deepEqual(Object.keys(pack.holidays).sort(), original.map((d) => d.key).sort());
            for (const [index, day] of localized.entries()) {
                const { name, locale, formatLocale, ...record } = day;
                assert.equal(formatLocale, pack.locale);
                assert.equal(locale, pack.locale);
                assert.deepEqual(record, original[index]);
                assert.equal(name, pack.holidays[day.key]);
                assert.ok(name.trim());
                assert.equal(day.nameSv, sv.holidays[day.key]);
                const info = api.getSwedishDayInfo(day.date, { locale });
                assert.equal(info.holidayKey, day.key);
                assert.equal(info.holidayName, name);
                assert.equal(info.holidayNameSv, day.nameSv);
            }
        }
        const originalDay = api.getSwedishDayInfo(eve);
        assert.equal('locale' in originalDay, false);
        assert.equal('formatLocale' in originalDay, false);
        assert.equal(originalDay.holidayName, 'Julafton');
        assert.deepEqual(api.getSwedishDayInfo(eve, {}), originalDay);
    });
    test(format + ' isolates registered languages and falls back per holiday', () => {
        const first = api.createSwedishCalendar({ locale: 'es-MX' });
        const second = api.createSwedishCalendar({ locale: 'es' });
        assert.equal(first.getSwedishDayInfo(eve).locale, 'sv');
        const translations = { christmas_eve: 'Nochebuena' };
        first.registerLocale('es', { holidays: translations });
        translations.christmas_eve = 'changed';
        assert.equal(first.getSwedishDayInfo(eve).holidayName, 'Nochebuena');
        assert.equal(first.getSwedishDayInfo(eve).dayName, 'jueves');
        assert.equal(first.getSwedishDayInfo('2026-12-25').holidayName, 'Juldagen');
        assert.equal(first.getSwedishDayInfo(eve, english).holidayName, 'Christmas Eve');
        assert.equal(first.getSwedishDayInfo(eve).holidayName, 'Nochebuena');
        assert.equal(second.getSwedishDayInfo(eve).holidayName, 'Julafton');
        assert.equal(api.getSwedishDayInfo(eve, { locale: 'es' }).locale, 'sv');
    });
}

test('regional date formatting and language fallback keep ISO fields unchanged', () => {
    for (const [tag, locale] of [
        ['sv-SE', 'sv'],
        ['EN-us', 'en'],
        ['en-GB', 'en'],
        ['xx', 'sv'],
        ['not_valid', 'sv']
    ]) {
        const info = calendar.getSwedishDayInfo(eve, { locale: tag });
        assert.equal(info.locale, locale);
        assert.equal(
            info.formatLocale,
            locale === 'en' || tag === 'sv-SE' ? new Intl.Locale(tag).baseName : 'sv'
        );
        assert.equal(info.date, eve);
        assert.equal(info.dayNameSv, 'Torsdag');
        assert.equal(info.dayName, locale === 'en' ? 'Thursday' : 'Torsdag');
        assert.equal(info.monthName, locale === 'en' ? 'December' : 'december');
    }
    assert.equal(
        calendar.getSwedishDayInfo(eve, { locale: 'en-GB' }).dateLabel,
        '24 December 2026'
    );
    assert.equal(
        calendar.getSwedishDayInfo(eve, { locale: 'en-US' }).dateLabel,
        'December 24, 2026'
    );
    const plain = calendar.getSwedishDayInfo('2026-02-02', english);
    assert.equal(plain.holidayName, null);
    assert.equal(plain.holidayKey, null);
    assert.deepEqual(plain.holidayNames, []);
    assert.deepEqual(plain.holidayNamesSv, []);
});

test('colliding names, priorities and flags survive translation', () => {
    const collision = calendar.getSwedishDayInfo('2008-05-01', english);
    assert.deepEqual(collision.holidayKeys, ['may_day', 'ascension_day']);
    assert.deepEqual(collision.holidayNames, ['May Day', 'Ascension Day']);
    assert.deepEqual(collision.holidayNamesSv, ['Första maj', 'Kristi himmelsfärdsdag']);
    assert.equal(collision.holidayName, 'May Day');
    const localized = calendar.getSwedishCalendar(2026, english);
    for (const [i, day] of calendar.getSwedishCalendar(2026).entries()) {
        for (const key of Object.keys(day)) {
            if (key !== 'holidayName' && key !== 'holidayNames') {
                assert.equal(localized[i][key], day[key]);
            }
        }
    }
});

test('instance readers use the same locale and convert only instants to the schedule zone', () => {
    const c = calendar.createSwedishCalendar({ locale: 'en', timeZone: 'Europe/Stockholm' });
    const instant = new Date('2026-12-24T23:00Z');
    assert.equal(c.getSwedishDayInfo(instant).holidayName, 'Christmas Day');
    assert.equal(c.getSwedishDayInfoByIsoWeek(52, 4, 2026).holidayName, 'Christmas Eve');
    assert.equal(c.getSwedishWeek(52, 2026)[3].holidayName, 'Christmas Eve');
    assert.equal(c.getSwedishMonth(2026, 12)[23].holidayName, 'Christmas Eve');
    assert.equal(c.getSwedishCalendar(2026).length, 365);
    assert.equal(c.getSwedishPublicHolidays(2026)[0].name, "New Year's Day");
    assert.equal(c.getSwedishHolidayEves(2026).at(-1).name, "New Year's Eve");
    assert.equal(c.getSwedishNamedDays(2026, { locale: 'sv' })[0].name, 'Nyårsdagen');
    assert.deepEqual(
        c.getHolidaysBetween(instant, '2026-12-27').map((d) => d.name),
        ['Christmas Day', 'Boxing Day']
    );
    assert.equal(c.getNextBusinessDay(eve), '2026-12-28');
    assert.equal(calendar.getSwedishDayInfo(instant, english).holidayName, 'Christmas Eve');
});

test('malformed packs cannot replace built-in or custom translations', () => {
    const c = calendar.createSwedishCalendar({ locale: 'es' });
    c.registerLocale('es', { holidays: { christmas_day: 'Navidad' } });
    for (const [tag, pack] of [
        ['sv', sv],
        ['no-NO', nb],
        ['fr', fr],
        ['en-GB', en],
        ['invalid_tag', en],
        ['es', null],
        ['es', { holidays: [] }],
        ['es', { holidays: { unknown: 'test' } }],
        ['es', { holidays: { christmas_day: ' ' } }]
    ]) {
        assert.throws(() => c.registerLocale(tag, pack), TypeError);
    }
    assert.equal(c.getSwedishDayInfo('2026-12-25').holidayName, 'Navidad');
    assert.throws(() => calendar.createSwedishCalendar({ locale: 42 }), TypeError);
    assert.throws(() => calendar.getSwedishDayInfo(eve, { locale: null }), TypeError);
    assert.throws(() => calendar.getSwedishDayInfo(eve, 'en'), TypeError);
});

test('regional tags select the correct holiday, weekday and month on each calendar', () => {
    for (const [locale, language, holiday, weekday, month] of [
        ['nb-NO', 'nb', 'Julaften', 'torsdag', 'desember'],
        ['no-NO', 'nb', 'Julaften', 'torsdag', 'desember'],
        ['da-DK', 'da', 'Juleaften', 'torsdag', 'december'],
        ['fi-FI', 'fi', 'Jouluaatto', 'torstai', 'joulukuu'],
        ['is-IS', 'is', 'Aðfangadagur', 'fimmtudagur', 'desember'],
        ['fr-CA', 'fr', 'Réveillon de Noël', 'jeudi', 'décembre'],
        ['de-AT', 'de', 'Heiligabend', 'Donnerstag', 'Dezember']
    ]) {
        const c = calendar.createSwedishCalendar({ locale });
        const day = c.getSwedishDayInfo(eve);
        assert.equal(day.locale, language);
        assert.equal(day.holidayName, holiday);
        assert.equal(day.dayName, weekday);
        assert.equal(day.monthName, month);
        assert.equal(day.holidayNameSv, 'Julafton');
        assert.equal(c.getSwedishDayInfo('2026-06-06').isPublicHoliday, true);
        assert.equal(c.getSwedishDayInfo('2026-05-17').holidayKey, null);
    }
});

for (const [method, collect] of [
    ['Array.map', (values, fn) => values.map(fn)],
    ['Array.from', (values, fn) => Array.from(new Set(values), fn)]
]) {
    test('unary calendar queries remain usable as ' + method + ' callbacks', () => {
        for (const api of [
            calendar,
            calendar.createSwedishCalendar({ locale: 'de' }),
            min,
            require('swedish-calendar')
        ]) {
            for (const name of [
                'getSwedishDayInfo',
                'getSwedishCalendar',
                'getSwedishNamedDays',
                'getSwedishPublicHolidays',
                'getSwedishHolidayEves'
            ]) {
                const values = name === 'getSwedishDayInfo' ? [eve, '2026-12-25'] : [2026, 2027];
                assert.deepEqual(
                    collect(values, api[name]),
                    values.map((value) => api[name](value))
                );
                assert.throws(() => api[name](values[0], -1), TypeError);
                assert.throws(() => api[name](values[0], 0.5), TypeError);
            }
        }
    });
}

test('custom regions are independent and prefer exact matches over a base pack', () => {
    const c = calendar.createSwedishCalendar({ locale: 'pt-PT' });
    const register = (tag, name) => c.registerLocale(tag, { holidays: { christmas_eve: name } });
    register('pt-pt', 'Portugal');
    register('pt-BR', 'Brasil');
    const label = (locale) => c.getSwedishDayInfo(eve, { locale }).holidayName;
    assert.equal(label('pt-AO'), 'Julafton');
    register('pt', 'Base');
    assert.equal(label('pt-AO'), 'Base');
    assert.equal(label('pt-br'), 'Brasil');
    assert.equal(c.getSwedishDayInfo(eve).holidayName, 'Portugal');
    register('pt-PT', 'Updated');
    assert.equal(c.getSwedishDayInfo(eve).holidayName, 'Updated');
    assert.throws(() => c.registerLocale('pt-PT', { holidays: {} }), TypeError);
    assert.throws(
        () =>
            c.registerLocale('pt-PT', Object.create({ holidays: { christmas_eve: 'prototype' } })),
        TypeError
    );
    assert.equal(label('pt-PT'), 'Updated');
});

test('private-use tags coexist with regional packs and stay local to each calendar', () => {
    const c = calendar.createSwedishCalendar({ locale: 'es-ES-x-team' });
    const other = calendar.createSwedishCalendar({ locale: 'es-ES-x-team' });
    c.registerLocale('es-ES', { holidays: { christmas_eve: 'Regional' } });
    c.registerLocale('ES-es-X-TEAM', { holidays: { christmas_eve: 'Team' } });
    other.registerLocale('es-ES', { holidays: { christmas_eve: 'Other' } });
    assert.equal(c.getSwedishDayInfo(eve).holidayName, 'Team');
    assert.equal(c.getSwedishDayInfo(eve, { locale: 'es-ES' }).holidayName, 'Regional');
    assert.equal(c.getSwedishDayInfo(eve, { locale: 'es-ES-x-other' }).holidayName, 'Regional');
    assert.equal(other.getSwedishDayInfo(eve).holidayName, 'Other');
    const named = c.getSwedishHolidayEves(2026).find((day) => day.date === eve);
    assert.equal(named.formatLocale, 'es-ES-x-team');
    assert.equal(named.name, 'Team');
    assert.equal(c.getSwedishDayInfo(eve, { locale: named.formatLocale }).holidayName, named.name);
});

test('Unicode numbering preferences survive formatting while dates remain Gregorian', () => {
    for (const locale of ['en-US-u-nu-arab', 'en-US-u-ca-buddhist-nu-arab', 'en-US']) {
        const day = calendar.getSwedishDayInfo(eve, { locale });
        const expected = new Intl.DateTimeFormat(locale, {
            timeZone: 'UTC',
            calendar: 'gregory',
            dateStyle: 'long'
        });
        assert.equal(day.dateLabel, expected.format(new Date(eve)));
        assert.equal(day.formatLocale, new Intl.Locale(locale).toString());
        assert.equal(day.date, eve);
    }
});

test('redundant scripts preserve regional choices and distinct scripts select their own packs', () => {
    const c = calendar.createSwedishCalendar();
    const register = (tag, name) => c.registerLocale(tag, { holidays: { christmas_eve: name } });
    const label = (locale) => c.getSwedishDayInfo(eve, { locale }).holidayName;
    register('pt', 'Base');
    register('pt-BR', 'Brasil');
    assert.equal(label('pt-Latn-BR'), 'Brasil');
    assert.equal(label('und-Latn-US'), 'Julafton');
    register('pt-Latn-BR', 'Exact');
    assert.equal(label('pt-Latn-BR'), 'Exact');
    assert.equal(label('pt-BR'), 'Brasil');
    assert.equal(
        c.getSwedishDayInfo(eve, { locale: 'en-Latn-GB' }).dateLabel,
        c.getSwedishDayInfo(eve, { locale: 'en-GB' }).dateLabel
    );
    register('zh', 'Base');
    register('zh-Hant', 'Traditional');
    register('zh-Hans', 'Simplified');
    assert.equal(label('zh-Hant-TW'), 'Traditional');
    assert.equal(label('zh-Hans-TW'), 'Simplified');
    register('zh-TW', 'Taiwan regional');
    assert.equal(label('zh-Hant-TW'), 'Taiwan regional');
    assert.equal(label('zh-Hans-TW'), 'Simplified');
    register('zh-Hant-TW', 'Taiwan');
    assert.equal(label('zh-Hant-TW'), 'Taiwan');
    assert.equal(label('zh-Hans-TW'), 'Simplified');
});

test('locale getters work on class instances without inheriting schedule overrides', () => {
    class Settings {
        name = 'Example';
        get locale() {
            return 'de';
        }
        get workingDays() {
            throw Error('inherited schedule setting');
        }
    }
    const settings = new Settings();
    const c = calendar.createSwedishCalendar(settings);
    assert.equal(c.getSwedishDayInfo(eve).holidayName, 'Heiligabend');
    assert.equal(calendar.getSwedishDayInfo(eve, settings).dayName, 'Donnerstag');
    assert.equal(c.isSwedishBusinessDay('2026-12-25'), false);
});

test('regional formatters are reused and evicted without caching holiday names', () => {
    const original = Intl.DateTimeFormat;
    let calls = 0;
    Intl.DateTimeFormat = new Proxy(original, {
        construct(target, args) {
            calls++;
            return new target(...args);
        }
    });
    try {
        const query = (locale) => calendar.getSwedishDayInfo(eve, { locale }).dateLabel;
        const first = query('en-NZ');
        const before = calls;
        for (let i = 0; i < 10; i++) {
            assert.equal(query('en-NZ'), first);
        }
        assert.equal(calls, before);
        for (let i = 100; i < 135; i++) {
            query('en-' + i);
        }
        const after = calls;
        assert.equal(query('en-NZ'), first);
        assert.ok(calls > after);
    } finally {
        Intl.DateTimeFormat = original;
    }
});

test('Midsummer labels describe the Swedish celebration', () => {
    for (const [locale, name] of [
        ['fr', 'Fête de la mi-été'],
        ['is', 'Miðsumarsdagur'],
        ['de', 'Mittsommertag']
    ]) {
        assert.equal(calendar.getSwedishDayInfo('2026-06-20', { locale }).holidayName, name);
    }
});

test('regional choices can be reused even without a base language pack', () => {
    const c = calendar.createSwedishCalendar();
    c.registerLocale('pt-BR', { holidays: { christmas_eve: 'Véspera de Natal' } });
    const options = { locale: 'pt-br' };
    const day = c.getSwedishDayInfo(eve, options);
    const named = c.getSwedishHolidayEves(2026, options).find((d) => d.date === eve);
    for (const result of [day, named]) {
        assert.equal(result.locale, 'pt');
        assert.equal(result.formatLocale, 'pt-BR');
        assert.equal(
            c.getSwedishDayInfo(eve, { locale: result.formatLocale }).holidayName,
            'Véspera de Natal'
        );
    }
    assert.equal(c.getSwedishDayInfo(eve, { locale: 'pt' }).holidayName, 'Julafton');
});

test('standalone month and weekday labels include locale-specific literals', () => {
    for (const locale of Intl.DateTimeFormat.supportedLocalesOf(['ja', 'dz'])) {
        const c = calendar.createSwedishCalendar({ locale });
        c.registerLocale(locale, { holidays: { christmas_day: 'Christmas' } });
        const options = { timeZone: 'UTC', calendar: 'gregory' };
        const months = new Intl.DateTimeFormat(locale, { ...options, month: 'long' });
        const weekdays = new Intl.DateTimeFormat(locale, { ...options, weekday: 'long' });
        for (const day of c.getSwedishCalendar(2026)) {
            const date = new Date(day.date);
            assert.equal(day.monthName, months.format(date));
            assert.equal(day.dayName, weekdays.format(date));
        }
    }
});
