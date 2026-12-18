/**
 * SwedishCalendar
 *
 * Swedish public holidays, business days and ISO week utilities.
 * Uses modern Swedish calendar conventions.
 *
 * Supported years: 1583–9999.
 * Documentation: https://github.com/xpetter/swedish-calendar
 *
 * @license MIT
 */

(function (root, factory) {
    'use strict';

    if (typeof exports === 'object' && typeof module !== 'undefined') {
        module.exports = factory();
    } else if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else {
        root.SwedishCalendar = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const EXTRA_WORK_FREE_EVES = new Set([
        'easter_eve',
        'midsummer_eve',
        'christmas_eve',
        'new_years_eve'
    ]);

    // Display priority when several named days share a date.
    const KIND_PRIORITY = {
        public_holiday: 0,
        eve: 1,
        observance: 2
    };

    const MAX_CACHE_ENTRIES = 32;

    // Built-in translations (generated from src/locales)
    const translations = {
        sv: {
            new_years_day: 'Nyårsdagen',
            twelfth_night_eve: 'Trettondagsafton',
            epiphany: 'Trettondedag jul',
            maundy_thursday: 'Skärtorsdagen',
            good_friday: 'Långfredagen',
            easter_eve: 'Påskafton',
            easter_sunday: 'Påskdagen',
            easter_monday: 'Annandag påsk',
            walpurgis_eve: 'Valborgsmässoafton',
            may_day: 'Första maj',
            ascension_day: 'Kristi himmelsfärdsdag',
            pentecost_eve: 'Pingstafton',
            pentecost_sunday: 'Pingstdagen',
            whit_monday_observance: 'Annandag pingst',
            national_day: 'Sveriges nationaldag',
            midsummer_eve: 'Midsommarafton',
            midsummer_day: 'Midsommardagen',
            all_saints_eve: 'Allhelgonaafton',
            all_saints_day: 'Alla helgons dag',
            christmas_eve: 'Julafton',
            christmas_day: 'Juldagen',
            boxing_day: 'Annandag jul',
            new_years_eve: 'Nyårsafton'
        },
        en: {
            new_years_day: "New Year's Day",
            twelfth_night_eve: 'Twelfth Night',
            epiphany: 'Epiphany',
            maundy_thursday: 'Maundy Thursday',
            good_friday: 'Good Friday',
            easter_eve: 'Easter Eve',
            easter_sunday: 'Easter Sunday',
            easter_monday: 'Easter Monday',
            walpurgis_eve: 'Walpurgis Night',
            may_day: 'May Day',
            ascension_day: 'Ascension Day',
            pentecost_eve: 'Pentecost Eve',
            pentecost_sunday: 'Pentecost Sunday',
            whit_monday_observance: 'Whit Monday',
            national_day: 'National Day of Sweden',
            midsummer_eve: 'Midsummer Eve',
            midsummer_day: 'Midsummer Day',
            all_saints_eve: "All Saints' Eve",
            all_saints_day: "All Saints' Day",
            christmas_eve: 'Christmas Eve',
            christmas_day: 'Christmas Day',
            boxing_day: 'Boxing Day',
            new_years_eve: "New Year's Eve"
        },
        nb: {
            new_years_day: 'Første nyttårsdag',
            twelfth_night_eve: 'Trettendedagsaften',
            epiphany: 'Helligtrekongersdag',
            maundy_thursday: 'Skjærtorsdag',
            good_friday: 'Langfredag',
            easter_eve: 'Påskeaften',
            easter_sunday: 'Første påskedag',
            easter_monday: 'Andre påskedag',
            walpurgis_eve: 'Valborgsaften',
            may_day: 'Første mai',
            ascension_day: 'Kristi himmelfartsdag',
            pentecost_eve: 'Pinseaften',
            pentecost_sunday: 'Første pinsedag',
            whit_monday_observance: 'Andre pinsedag',
            national_day: 'Sveriges nasjonaldag',
            midsummer_eve: 'Midtsommeraften',
            midsummer_day: 'Midtsommerdagen',
            all_saints_eve: 'Allehelgensaften',
            all_saints_day: 'Allehelgensdag',
            christmas_eve: 'Julaften',
            christmas_day: 'Første juledag',
            boxing_day: 'Andre juledag',
            new_years_eve: 'Nyttårsaften'
        },
        da: {
            new_years_day: 'Nytårsdag',
            twelfth_night_eve: 'Helligtrekongersaften',
            epiphany: 'Helligtrekongersdag',
            maundy_thursday: 'Skærtorsdag',
            good_friday: 'Langfredag',
            easter_eve: 'Påskelørdag',
            easter_sunday: 'Påskedag',
            easter_monday: 'Anden påskedag',
            walpurgis_eve: 'Valborgsaften',
            may_day: 'Første maj',
            ascension_day: 'Kristi himmelfartsdag',
            pentecost_eve: 'Pinseaften',
            pentecost_sunday: 'Pinsedag',
            whit_monday_observance: 'Anden pinsedag',
            national_day: 'Sveriges nationaldag',
            midsummer_eve: 'Midsommeraften',
            midsummer_day: 'Midsommerdag',
            all_saints_eve: 'Allehelgensaften',
            all_saints_day: 'Allehelgensdag',
            christmas_eve: 'Juleaften',
            christmas_day: 'Juledag',
            boxing_day: 'Anden juledag',
            new_years_eve: 'Nytårsaften'
        },
        fi: {
            new_years_day: 'Uudenvuodenpäivä',
            twelfth_night_eve: 'Loppiaisaatto',
            epiphany: 'Loppiainen',
            maundy_thursday: 'Kiirastorstai',
            good_friday: 'Pitkäperjantai',
            easter_eve: 'Pääsiäislauantai',
            easter_sunday: 'Pääsiäispäivä',
            easter_monday: 'Toinen pääsiäispäivä',
            walpurgis_eve: 'Vappuaatto',
            may_day: 'Vappu',
            ascension_day: 'Helatorstai',
            pentecost_eve: 'Helluntaiaatto',
            pentecost_sunday: 'Helluntaipäivä',
            whit_monday_observance: 'Toinen helluntaipäivä',
            national_day: 'Ruotsin kansallispäivä',
            midsummer_eve: 'Juhannusaatto',
            midsummer_day: 'Juhannuspäivä',
            all_saints_eve: 'Pyhäinpäivän aatto',
            all_saints_day: 'Pyhäinpäivä',
            christmas_eve: 'Jouluaatto',
            christmas_day: 'Joulupäivä',
            boxing_day: 'Tapaninpäivä',
            new_years_eve: 'Uudenvuodenaatto'
        },
        is: {
            new_years_day: 'Nýársdagur',
            twelfth_night_eve: 'Kvöldið fyrir þrettándann',
            epiphany: 'Þrettándinn',
            maundy_thursday: 'Skírdagur',
            good_friday: 'Föstudagurinn langi',
            easter_eve: 'Páskaaftan',
            easter_sunday: 'Páskadagur',
            easter_monday: 'Annar í páskum',
            walpurgis_eve: 'Valborgarmessuaftan',
            may_day: 'Fyrsti maí',
            ascension_day: 'Uppstigningardagur',
            pentecost_eve: 'Hvítasunnuaftan',
            pentecost_sunday: 'Hvítasunnudagur',
            whit_monday_observance: 'Annar í hvítasunnu',
            national_day: 'Þjóðhátíðardagur Svíþjóðar',
            midsummer_eve: 'Miðsumarsaftan',
            midsummer_day: 'Miðsumarsdagur',
            all_saints_eve: 'Allraheilagramessuaftan',
            all_saints_day: 'Allraheilagramessa',
            christmas_eve: 'Aðfangadagur',
            christmas_day: 'Jóladagur',
            boxing_day: 'Annar í jólum',
            new_years_eve: 'Gamlársdagur'
        },
        fr: {
            new_years_day: 'Jour de l’an',
            twelfth_night_eve: 'Veille de l’Épiphanie',
            epiphany: 'Épiphanie',
            maundy_thursday: 'Jeudi saint',
            good_friday: 'Vendredi saint',
            easter_eve: 'Samedi saint',
            easter_sunday: 'Dimanche de Pâques',
            easter_monday: 'Lundi de Pâques',
            walpurgis_eve: 'Nuit de Walpurgis',
            may_day: 'Fête du Travail',
            ascension_day: 'Ascension',
            pentecost_eve: 'Veille de la Pentecôte',
            pentecost_sunday: 'Dimanche de Pentecôte',
            whit_monday_observance: 'Lundi de Pentecôte',
            national_day: 'Fête nationale suédoise',
            midsummer_eve: 'Veille de la fête de la mi-été',
            midsummer_day: 'Fête de la mi-été',
            all_saints_eve: 'Veille de la Toussaint',
            all_saints_day: 'Toussaint',
            christmas_eve: 'Réveillon de Noël',
            christmas_day: 'Noël',
            boxing_day: 'Lendemain de Noël',
            new_years_eve: 'Saint-Sylvestre'
        },
        de: {
            new_years_day: 'Neujahr',
            twelfth_night_eve: 'Vorabend des Dreikönigstags',
            epiphany: 'Heilige Drei Könige',
            maundy_thursday: 'Gründonnerstag',
            good_friday: 'Karfreitag',
            easter_eve: 'Karsamstag',
            easter_sunday: 'Ostersonntag',
            easter_monday: 'Ostermontag',
            walpurgis_eve: 'Walpurgisnacht',
            may_day: 'Tag der Arbeit',
            ascension_day: 'Christi Himmelfahrt',
            pentecost_eve: 'Pfingstsamstag',
            pentecost_sunday: 'Pfingstsonntag',
            whit_monday_observance: 'Pfingstmontag',
            national_day: 'Schwedischer Nationalfeiertag',
            midsummer_eve: 'Mittsommerabend',
            midsummer_day: 'Mittsommertag',
            all_saints_eve: 'Vorabend von Allerheiligen',
            all_saints_day: 'Allerheiligen',
            christmas_eve: 'Heiligabend',
            christmas_day: 'Erster Weihnachtsfeiertag',
            boxing_day: 'Zweiter Weihnachtsfeiertag',
            new_years_eve: 'Silvester'
        }
    };
    // End translations

    function parseLocale(locale) {
        if (typeof locale !== 'string') {
            throw new TypeError('locale must be a language tag.');
        }
        try {
            return new Intl.Locale(locale);
        } catch {
            return null;
        }
    }

    // Drop a redundant script for Intl only when the region implies that script.
    // Some runtimes otherwise format en-Latn-GB like en-US.
    function compatibleRegion(tag) {
        if (tag.script && tag.region) {
            const region = tag.language + '-' + tag.region;
            if (new Intl.Locale(region).maximize().script === tag.script) {
                return region;
            }
        }
    }

    const dateFormats = new Map();
    function formatsFor(locale) {
        let formats = dateFormats.get(locale);
        if (!formats) {
            const tag = new Intl.Locale(locale);
            const dateLocale = compatibleRegion(tag)
                ? locale.replace('-' + tag.script + '-', '-')
                : locale;
            const options = { timeZone: 'UTC', calendar: 'gregory' };
            const month = new Intl.DateTimeFormat(dateLocale, { ...options, month: 'long' });
            const weekday = new Intl.DateTimeFormat(dateLocale, { ...options, weekday: 'long' });
            const months = [];
            const weekdays = [];
            formats = {
                month: (date) => (months[date.getUTCMonth()] ??= month.format(date)),
                weekday: (date) => (weekdays[date.getUTCDay()] ??= weekday.format(date)),
                longDate: new Intl.DateTimeFormat(dateLocale, { ...options, dateStyle: 'long' })
            };
            cacheEntry(dateFormats, locale, formats);
        }
        return formats;
    }

    // Only presentation depends on locale. Shared date caches contain Swedish records.
    class DisplayLanguage {
        constructor(locale, holidays, formatLocale = locale) {
            this.formatLocale = formatLocale;
            this.locale = locale;
            this.holidays = holidays;
        }

        dateFields(date) {
            const formats = formatsFor(this.formatLocale);
            return {
                dayName:
                    this.locale === 'sv'
                        ? getSwedishWeekdayName(date.getUTCDay())
                        : formats.weekday(date),
                monthName: formats.month(date),
                dateLabel: formats.longDate.format(date)
            };
        }

        name(day) {
            return this.holidays[day.key] ?? day.nameSv;
        }
    }

    const builtins = new Map(
        Object.entries(translations).map(([code, names]) => [
            code,
            new DisplayLanguage(code, names)
        ])
    );
    // Array.from, map and filter pass a zero-based index as the second argument.
    function queryOptions(options) {
        return Number.isSafeInteger(options) && options >= 0 ? undefined : options;
    }

    function hasLocale(options) {
        for (let obj = options; obj && obj !== Object.prototype; obj = Object.getPrototypeOf(obj)) {
            const descriptor = Object.getOwnPropertyDescriptor(obj, 'locale');
            if (descriptor) {
                return obj === options || typeof descriptor.get === 'function';
            }
        }
        return false;
    }

    function localeOption(options) {
        if (options === undefined) {
            return undefined;
        }
        if (!options || typeof options !== 'object' || Array.isArray(options)) {
            throw new TypeError('Expected locale options.');
        }
        return hasLocale(options) ? options.locale : undefined;
    }

    function display(options, custom, fallback) {
        if (options instanceof DisplayLanguage) {
            return options;
        }
        const requested = localeOption(options);
        const locale = requested === undefined ? fallback : requested;
        if (locale === undefined) {
            return undefined;
        }
        const tag = parseLocale(locale);
        if (!tag?.language) {
            return builtins.get('sv');
        }
        const full = tag.toString();
        const code = tag.language === 'no' ? 'nb' : tag.language;
        let language = custom?.get(full) ?? custom?.get(tag.baseName);
        if (!language && custom?.size && tag.script) {
            const region = compatibleRegion(tag);
            language = (region && custom.get(region)) ?? custom.get(code + '-' + tag.script);
        }
        language ??= custom?.get(code) ?? builtins.get(code);
        if (!language) {
            return builtins.get('sv');
        }
        return full === language.formatLocale
            ? language
            : new DisplayLanguage(code, language.holidays, full);
    }

    function localeMethods(parse, defaultLocale) {
        const custom = new Map();
        let selected = display(undefined, custom, defaultLocale);
        const select = (options) =>
            options === undefined ? selected : display(options, custom, defaultLocale);
        return {
            registerLocale(locale, pack) {
                const tag = parseLocale(locale);
                const code = tag?.language;
                if (
                    !code ||
                    code === 'no' ||
                    builtins.has(code) ||
                    !Intl.DateTimeFormat.supportedLocalesOf([code]).length
                ) {
                    throw new TypeError(
                        'Expected a supported language other than the built-in languages.'
                    );
                }
                const holidays =
                    pack && Object.prototype.hasOwnProperty.call(pack, 'holidays')
                        ? pack.holidays
                        : undefined;
                if (
                    Object.prototype.toString.call(holidays) !== '[object Object]' ||
                    !Object.keys(holidays).length
                ) {
                    throw new TypeError('Expected a non-empty holidays dictionary.');
                }
                const names = Object.create(null);
                for (const [key, name] of Object.entries(holidays)) {
                    if (
                        !Object.prototype.hasOwnProperty.call(translations.sv, key) ||
                        typeof name !== 'string' ||
                        !name.trim()
                    ) {
                        throw new TypeError('Invalid translation for ' + key);
                    }
                    names[key] = name;
                }
                const full = tag.toString();
                custom.set(full, new DisplayLanguage(code, names, full));
                selected = display(undefined, custom, defaultLocale);
            },
            getSwedishDayInfo: (input, opts) =>
                describeDay(parse(input), select(queryOptions(opts))),
            getSwedishDayInfoByIsoWeek: (week, day, year, opts) =>
                getSwedishDayInfoByIsoWeek(week, day, year, select(opts)),
            getSwedishCalendar: (year, opts) =>
                getSwedishCalendar(year, select(queryOptions(opts))),
            getSwedishMonth: (year, month, opts) => getSwedishMonth(year, month, select(opts)),
            getSwedishWeek: (week, year, opts) => getSwedishWeek(week, year, select(opts)),
            getSwedishNamedDays: (year, opts) =>
                getSwedishNamedDays(year, select(queryOptions(opts))),
            getSwedishPublicHolidays: (year, opts) =>
                getSwedishPublicHolidays(year, select(queryOptions(opts))),
            getSwedishHolidayEves: (year, opts) =>
                getSwedishHolidayEves(year, select(queryOptions(opts))),
            getHolidaysBetween: (start, end, opts) =>
                holidaysBetweenDates(parse(start), parse(end), select(opts))
        };
    }

    // Public API

    /** Describe a calendar date, optionally adding localized names and a formatted date. */
    function getSwedishDayInfo(input, options) {
        const lang = display(queryOptions(options));
        return describeDay(normalizeInputDate(input), lang);
    }

    // Internal callers already have a validated calendar date at midnight UTC.
    function describeDay(date, lang) {
        const year = date.getUTCFullYear();
        const isoDate = toIsoDate(date);
        const dayOfWeek = date.getUTCDay();
        const isoWeekData = getIsoWeekData(date);

        const { namedDays, isSaturday, isSunday, isPublicHoliday, isRedDay, isWorkFreeDay, isEve } =
            classify(date);
        const primaryNamedDay = namedDays[0] ?? null;
        const isWeekend = isSaturday || isSunday;

        // holidayType reflects the kind of named day only. For Sundays that
        // are not also named, use isSunday / isRedDay instead.
        const holidayType = primaryNamedDay !== null ? primaryNamedDay.kind : 'none';

        const info = {
            date: isoDate,
            year,
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
            isoWeekYear: isoWeekData.isoWeekYear,
            isoWeek: isoWeekData.isoWeek,
            isoDayOfWeek: isoWeekData.isoDayOfWeek,
            dayOfWeek,
            dayNameSv: getSwedishWeekdayName(dayOfWeek),
            isSaturday,
            isSunday,
            isWeekend,
            isPublicHoliday,
            isRedDay,
            isWorkFreeDay,
            isEve,
            holidayName: primaryNamedDay ? primaryNamedDay.nameSv : null,
            holidayNames: namedDays.map((day) => day.nameSv),
            holidayType,
            // January 1 is always work-free, including beyond our upper bound.
            nextDayIsWorkFree: isoDate === '9999-12-31' || classify(addDays(date, 1)).isWorkFreeDay
        };
        if (lang) {
            Object.assign(info, lang.dateFields(date), {
                locale: lang.locale,
                formatLocale: lang.formatLocale,
                holidayKey: primaryNamedDay?.key ?? null,
                holidayKeys: namedDays.map((day) => day.key),
                holidayNameSv: info.holidayName,
                holidayNamesSv: info.holidayNames,
                holidayName: primaryNamedDay ? lang.name(primaryNamedDay) : null,
                holidayNames: namedDays.map((day) => lang.name(day))
            });
        }
        return info;
    }

    /** Describe an ISO week date (Monday = 1). */
    function getSwedishDayInfoByIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear, options) {
        const date = getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear);
        return describeDay(date, display(queryOptions(options)));
    }

    /** Convert an ISO week date to YYYY-MM-DD. */
    function getIsoDateFromWeek(isoWeek, isoDayOfWeek, isoWeekYear) {
        return toIsoDate(getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear));
    }

    /** Convert an ISO week date to midnight UTC. */
    function getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear) {
        // January 1–2, 1583 belong to the last ISO week of 1582.
        if (isoWeekYear !== 1582) {
            validateYear(isoWeekYear);
        }

        if (
            !Number.isInteger(isoWeek) ||
            isoWeek < 1 ||
            isoWeek > getIsoWeekData(createDate(isoWeekYear, 12, 28)).isoWeek
        ) {
            throw new TypeError('Invalid ISO week number for the given year.');
        }

        if (!Number.isInteger(isoDayOfWeek) || isoDayOfWeek < 1 || isoDayOfWeek > 7) {
            throw new TypeError('ISO weekday must be an integer between 1 and 7.');
        }

        const januaryFourth = createDate(isoWeekYear, 1, 4);
        const januaryFourthIsoDay = getIsoDayOfWeek(januaryFourth);
        const startOfIsoWeekOne = addDays(januaryFourth, 1 - januaryFourthIsoDay);

        return checkedDate(addDays(startOfIsoWeekOne, (isoWeek - 1) * 7 + (isoDayOfWeek - 1)));
    }

    /** Count ISO weeks in a year. */
    function getIsoWeeksInYear(year) {
        validateYear(year);
        return getIsoWeekData(createDate(year, 12, 28)).isoWeek;
    }

    /** Check for a named public holiday. */
    function isSwedishPublicHoliday(input) {
        return classify(normalizeInputDate(input)).isPublicHoliday;
    }

    /** Check for a Sunday or named public holiday. */
    function isSwedishRedDay(input) {
        return classify(normalizeInputDate(input)).isRedDay;
    }

    /** Check for a red day, Saturday or work-free eve. */
    function isSwedishWorkFreeDay(input) {
        return classify(normalizeInputDate(input)).isWorkFreeDay;
    }

    /** Check for a named eve. */
    function isSwedishHolidayEve(input) {
        return classify(normalizeInputDate(input)).isEve;
    }

    function namedEntry(day, year, lang) {
        const entry = { key: day.key, nameSv: day.nameSv, date: year + day.suffix, kind: day.kind };
        if (lang) {
            entry.name = lang.name(day);
            entry.locale = lang.locale;
            entry.formatLocale = lang.formatLocale;
        }
        return entry;
    }

    function listNamedDays(year, options, kind) {
        const lang = display(queryOptions(options));
        const result = [];
        for (const day of namedDaysForYear(year).days) {
            if (!kind || day.kind === kind) {
                result.push(namedEntry(day, year, lang));
            }
        }
        return result;
    }

    /** List named days in date order, retaining collisions. */
    function getSwedishNamedDays(year, options) {
        return listNamedDays(year, options);
    }

    /** List red dates in chronological order. */
    function getSwedishRedDays(year) {
        return collectMatchingDates(year, (day) => day.isRedDay);
    }

    /** List work-free dates in chronological order. */
    function getSwedishWorkFreeDays(year) {
        return collectMatchingDates(year, (day) => day.isWorkFreeDay);
    }

    /** Convert an instant to its calendar date in Europe/Stockholm. */
    function getStockholmDate(instant) {
        return toIsoDate(localDate(instant, zoneRules('Europe/Stockholm').formatter));
    }

    /** Return one entry per named public holiday, including collisions. */
    function getSwedishPublicHolidays(year, options) {
        return listNamedDays(year, options, 'public_holiday');
    }

    /** Return all named eves in chronological order. */
    function getSwedishHolidayEves(year, options) {
        return listNamedDays(year, options, 'eve');
    }

    /** Return the next named public holiday date, excluding the input date. */
    function getNextHoliday(input) {
        return nearestHoliday(normalizeInputDate(input), 1);
    }

    /** Return full day information for every date in a year. */
    function getSwedishCalendar(year, options) {
        const lang = display(queryOptions(options));
        validateYear(year);
        const days = [];
        for (
            let date = createDate(year, 1, 1);
            date.getUTCFullYear() === year;
            date = addDays(date, 1)
        ) {
            days.push(describeDay(date, lang));
        }
        return days;
    }

    /** Previous named public holiday, strictly before input. */
    function getPreviousHoliday(input) {
        return nearestHoliday(normalizeInputDate(input), -1);
    }

    /** Calendar days to the next named holiday, excluding today. */
    function getDaysUntilNextHoliday(input) {
        const date = normalizeInputDate(input);
        return (Date.parse(nearestHoliday(date, 1)) - date.getTime()) / DAY_MS;
    }

    /** Named holiday entries in [start,end), including collisions. */
    function getHolidaysBetween(start, end, options) {
        const lang = display(options);
        return holidaysBetweenDates(normalizeInputDate(start), normalizeInputDate(end), lang);
    }

    function holidaysBetweenDates(start, end, lang) {
        const [from, to] = orderedDates(start, end);
        if (from.getTime() === to.getTime()) {
            return [];
        }
        const firstYear = from.getUTCFullYear(),
            lastYear = to.getUTCFullYear();
        const firstDay = monthDayKey(from),
            lastDay = monthDayKey(to);
        const result = [];
        for (let year = firstYear; year <= lastYear; year++) {
            for (const day of namedDaysForYear(year).days) {
                if (year === lastYear && day.monthDay >= lastDay) {
                    break;
                }
                if (
                    day.kind === 'public_holiday' &&
                    (year !== firstYear || day.monthDay >= firstDay)
                ) {
                    result.push(namedEntry(day, year, lang));
                }
            }
        }
        return result;
    }

    function orderedDates(from, to) {
        if (from > to) {
            throw new TypeError('Start date must not follow end date.');
        }
        return [from, to];
    }

    function monthBounds(year, month) {
        validateYear(year);
        if (!Number.isInteger(month) || month < 1 || month > 12) {
            throw new TypeError('Month must be 1–12.');
        }
        return [createDate(year, month, 1), createDate(year, month + 1, 1)];
    }

    /** All dates in a calendar month (1–12), with full day information. */
    function getSwedishMonth(year, month, options) {
        const lang = display(options);
        const [from, to] = monthBounds(year, month);
        return Array.from({ length: (to - from) / DAY_MS }, (_, i) =>
            describeDay(addDays(from, i), lang)
        );
    }

    /** Monday to Sunday in an ISO week, clipped to supported dates. */
    function getSwedishWeek(isoWeek, isoWeekYear, options) {
        const lang = display(options);
        const first = isoWeekYear === 1582 ? 6 : 1;
        const last = isoWeekYear === 9999 && isoWeek === 52 ? 5 : 7;
        const from = getDateFromIsoWeek(isoWeek, first, isoWeekYear);
        return Array.from({ length: last - first + 1 }, (_, i) =>
            describeDay(addDays(from, i), lang)
        );
    }

    /** Easter Sunday as YYYY-MM-DD. */
    function getEasterSunday(year) {
        validateYear(year);
        return toIsoDate(computeEasterSunday(year));
    }
    /** Midsummer Day as YYYY-MM-DD. */
    function getMidsummerDay(year) {
        validateYear(year);
        return toIsoDate(computeMidsummerDay(year));
    }
    /** All Saints' Day as YYYY-MM-DD. */
    function getAllSaintsDay(year) {
        validateYear(year);
        return toIsoDate(computeAllSaintsDay(year));
    }

    const DAY_MS = 86400000;
    const MIN_DATE = Date.UTC(1583, 0, 1);
    const MAX_DATE = Date.UTC(9999, 11, 31);

    // Check the built-in Date slot rather than the constructor of this window.
    function instantTime(input) {
        const time = Date.prototype.getTime.call(input);
        if (!Number.isFinite(time)) {
            throw new TypeError('Invalid Date object.');
        }
        return time;
    }

    function dateFormatter(timeZone) {
        if (typeof timeZone !== 'string') {
            throw new TypeError('Expected a time zone name.');
        }
        try {
            return new Intl.DateTimeFormat('sv-SE', {
                timeZone,
                calendar: 'gregory',
                numberingSystem: 'latn',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch {
            throw new TypeError('Unsupported time zone: ' + timeZone);
        }
    }

    function localDate(input, formatter) {
        const time = instantTime(input);
        if (time < MIN_DATE - DAY_MS || time > MAX_DATE + 2 * DAY_MS) {
            throw new TypeError('Date outside supported range.');
        }
        const parts = Object.fromEntries(
            formatter.formatToParts(time).map(({ type, value }) => [type, value])
        );
        return normalizeInputDate(parts.year + '-' + parts.month + '-' + parts.day);
    }

    // Whole dates removed by forward date-line changes in the IANA tz database.
    // Probe the host rules so aliases and different ICU data sets work too.
    const dateLineChanges = ['1844-12-31', '1993-08-21', '1994-12-31', '2011-12-30'];
    function skippedDates(formatter) {
        const skipped = new Set();
        if (formatter) {
            for (const iso of dateLineChanges) {
                const midnight = Date.parse(iso);
                // Across UTC offsets -12 through +14, one of these instants
                // falls inside a normal local day, including 23-hour DST days.
                const exists = [0, 12, 24].some(
                    (hour) =>
                        localDate(new Date(midnight + hour * 3600000), formatter).getTime() ===
                        midnight
                );
                if (!exists) {
                    skipped.add(midnight);
                }
            }
        }
        return skipped;
    }

    const zones = new Map();
    function zoneRules(timeZone) {
        let rules = zones.get(timeZone);
        if (!rules) {
            const formatter = timeZone === 'UTC' ? null : dateFormatter(timeZone);
            rules = { formatter, skipped: skippedDates(formatter) };
            cacheEntry(zones, timeZone, rules);
        }
        return rules;
    }

    function readOptions(options, extension) {
        const allowed = ['daysOff', 'workingDays', 'weekendDays', 'timeZone', 'locale'];
        if (!options || typeof options !== 'object' || Array.isArray(options)) {
            throw new TypeError('Expected an object with calendar options.');
        }
        // Only locale can come from an inherited getter. Never read a custom toStringTag.
        const recognized = (key) =>
            key === 'locale'
                ? hasLocale(options)
                : Object.prototype.hasOwnProperty.call(options, key);
        const tagged = Symbol.toStringTag in options;
        if (!tagged && Object.prototype.toString.call(options) !== '[object Object]') {
            throw new TypeError('Expected an object with calendar options.');
        }
        // The optional loader can supply its own key as the only setting.
        const extended = extension === 'plugins' && recognized(extension);
        if (!extended && (tagged || Reflect.ownKeys(options).length) && !allowed.some(recognized)) {
            throw new TypeError('Unknown calendar options. Expected ' + allowed.join(', ') + '.');
        }
        const settings = Object.create(null);
        for (const key of allowed) {
            if (recognized(key)) {
                settings[key] = options[key];
            }
        }
        const { daysOff = [], workingDays = [], weekendDays = [6, 7], timeZone = 'UTC' } = settings;
        for (const [key, value] of Object.entries({ daysOff, workingDays, weekendDays })) {
            if (!Array.isArray(value)) {
                throw new TypeError(key + ' must be an array.');
            }
        }
        const weekend = new Set(weekendDays);
        for (const day of weekend) {
            if (!Number.isInteger(day) || day < 1 || day > 7) {
                throw new TypeError('Weekend days must be ISO weekdays.');
            }
        }
        if (weekend.size === 7) {
            throw new TypeError('At least one weekday must be available.');
        }
        const { formatter, skipped } = zoneRules(timeZone);
        const parse = (input) =>
            formatter && typeof input !== 'string'
                ? localDate(input, formatter)
                : normalizeInputDate(input);
        const overrides = new Map();
        for (const [inputs, working] of [
            [daysOff, false],
            [workingDays, true]
        ]) {
            for (const input of inputs) {
                const date = parse(input);
                if (skipped.has(date.getTime())) {
                    throw new TypeError(toIsoDate(date) + ' does not exist in ' + timeZone + '.');
                }
                const year = date.getUTCFullYear();
                if (!overrides.has(year)) {
                    overrides.set(year, new Map());
                }
                const entries = overrides.get(year);
                if (working && entries.get(date.getTime()) === false) {
                    throw new TypeError(
                        toIsoDate(date) + ' cannot appear in both daysOff and workingDays.'
                    );
                }
                entries.set(date.getTime(), working);
            }
        }
        return { weekend, parse, overrides, skipped, locale: settings.locale };
    }

    /** Create a working schedule with its own locale, translations and time zone. */
    function createSwedishCalendar(options = {}, extension) {
        const { weekend, parse, overrides, skipped, locale } = readOptions(options, extension);
        const years = new Map();
        const regular = (date) => !weekend.has(getIsoDayOfWeek(date));
        // Store only deviations from the repeating weekday pattern.
        function changes(year) {
            if (years.has(year)) {
                return years.get(year);
            }
            const entries = new Map();
            for (const day of namedDaysForYear(year).days) {
                if (isDayOff(day)) {
                    entries.set(Date.UTC(year, day.month - 1, day.day), false);
                }
            }
            for (const [time, working] of overrides.get(year) ?? []) {
                entries.set(time, working);
            }
            for (const time of skipped) {
                if (new Date(time).getUTCFullYear() === year) {
                    entries.set(time, false);
                }
            }
            cacheEntry(years, year, entries);
            return entries;
        }
        function works(date) {
            return changes(date.getUTCFullYear()).get(date.getTime()) ?? regular(date);
        }
        function neighbor(date, step) {
            const next = addDays(date, step);
            return skipped.has(next.getTime()) ? addDays(next, step) : next;
        }
        function bridge(date) {
            return (
                date.getTime() > MIN_DATE &&
                date.getTime() < MAX_DATE &&
                works(date) &&
                !works(neighbor(date, -1)) &&
                !works(neighbor(date, 1))
            );
        }
        // Both limits are midnight UTC. The upper limit is exclusive.
        function count(from, to) {
            let start = from;
            let total = 0;
            while (start < to) {
                const year = start.getUTCFullYear();
                const stop = Math.min(to.getTime(), Date.UTC(year + 1, 0, 1));
                const days = (stop - start) / DAY_MS;
                total += Math.floor(days / 7) * (7 - weekend.size);
                for (let i = 0; i < days % 7; i++) {
                    if (regular(addDays(start, i))) {
                        total++;
                    }
                }
                for (const [time, working] of changes(year)) {
                    if (time >= start.getTime() && time < stop) {
                        total += Number(working) - Number(regular(new Date(time)));
                    }
                }
                start = new Date(stop);
            }
            return total;
        }
        function shift(input, amount) {
            let date = parse(input);
            if (
                !Number.isSafeInteger(amount) ||
                Math.abs(amount) > (MAX_DATE - MIN_DATE) / DAY_MS
            ) {
                throw new TypeError('Invalid business day offset.');
            }
            if (amount === 0 && skipped.has(date.getTime())) {
                throw new TypeError(toIsoDate(date) + ' does not exist in this time zone.');
            }
            const step = Math.sign(amount);
            let remaining = Math.abs(amount);
            while (remaining > 0) {
                date = checkedDate(addDays(date, step));
                // Skip entire years on long searches, in either direction.
                if (
                    remaining > 31 &&
                    ((step > 0 && date.getUTCDate() === 1 && date.getUTCMonth() === 0) ||
                        (step < 0 && date.getUTCDate() === 31 && date.getUTCMonth() === 11))
                ) {
                    const year = date.getUTCFullYear();
                    const size = count(createDate(year, 1, 1), createDate(year + 1, 1, 1));
                    if (size < remaining) {
                        remaining -= size;
                        date = step > 0 ? createDate(year, 12, 31) : createDate(year, 1, 1);
                        continue;
                    }
                }
                if (works(date)) {
                    remaining--;
                }
            }
            return toIsoDate(date);
        }
        function list(from, to, predicate) {
            const result = [];
            for (let date = from; date < to; date = addDays(date, 1)) {
                if (predicate(date)) {
                    result.push(toIsoDate(date));
                }
            }
            return result;
        }
        return Object.freeze({
            ...localeMethods(parse, locale),
            isSwedishBusinessDay: (input) => works(parse(input)),
            getNextBusinessDay: (input) => shift(input, 1),
            getPreviousBusinessDay: (input) => shift(input, -1),
            addBusinessDays: shift,
            countBusinessDays(start, end) {
                const a = parse(start),
                    b = parse(end);
                return a > b ? -count(b, a) || 0 : count(a, b);
            },
            getBusinessDays(start, end) {
                const [a, b] = orderedDates(parse(start), parse(end));
                return list(a, b, works);
            },
            getBusinessDaysInMonth(year, month) {
                return count(...monthBounds(year, month));
            },
            getLastBusinessDayOfMonth(year, month) {
                const [from, to] = monthBounds(year, month);
                for (let date = addDays(to, -1); date >= from; date = addDays(date, -1)) {
                    if (works(date)) {
                        return toIsoDate(date);
                    }
                }
                return null;
            },
            isSwedishBridgeDay: (input) => bridge(parse(input)),
            getSwedishBridgeDays(year) {
                validateYear(year);
                return list(createDate(year, 1, 1), createDate(year + 1, 1, 1), bridge);
            }
        });
    }

    const defaultSchedule = createSwedishCalendar();
    function schedule(options) {
        return options === undefined ? defaultSchedule : createSwedishCalendar(options);
    }

    /** Check whether the date is a working day. */
    function isSwedishBusinessDay(input, options) {
        return schedule(queryOptions(options)).isSwedishBusinessDay(input);
    }
    /** First working date strictly after input. */
    function getNextBusinessDay(input, options) {
        return schedule(queryOptions(options)).getNextBusinessDay(input);
    }
    /** Last working date strictly before input. */
    function getPreviousBusinessDay(input, options) {
        return schedule(queryOptions(options)).getPreviousBusinessDay(input);
    }
    /** Shift by a signed number of working days. Zero preserves input. */
    function addBusinessDays(input, amount, options) {
        return schedule(options).addBusinessDays(input, amount);
    }
    /** Signed count including the earlier date and excluding the later date. */
    function countBusinessDays(start, end, options) {
        return schedule(options).countBusinessDays(start, end);
    }
    /** List single working days between days off. */
    function getSwedishBridgeDays(year, options) {
        return schedule(queryOptions(options)).getSwedishBridgeDays(year);
    }
    /** List working dates from start inclusive to end exclusive. */
    function getBusinessDays(start, end, options) {
        return schedule(options).getBusinessDays(start, end);
    }
    /** Count working days in a month (1–12). */
    function getBusinessDaysInMonth(year, month, options) {
        return schedule(options).getBusinessDaysInMonth(year, month);
    }
    /** Last working date in the month, or null if none. */
    function getLastBusinessDayOfMonth(year, month, options) {
        return schedule(options).getLastBusinessDayOfMonth(year, month);
    }
    /** Check whether one working day falls between two days off. */
    function isSwedishBridgeDay(input, options) {
        return schedule(queryOptions(options)).isSwedishBridgeDay(input);
    }

    function cacheEntry(cache, key, value) {
        if (cache.size >= MAX_CACHE_ENTRIES) {
            cache.delete(cache.keys().next().value);
        }
        cache.set(key, value);
    }

    function isDayOff(day) {
        return day.kind === 'public_holiday' || EXTRA_WORK_FREE_EVES.has(day.key);
    }

    function checkedDate(date) {
        validateYear(date.getUTCFullYear());
        return date;
    }

    function nearestHoliday(date, step) {
        const year = date.getUTCFullYear();
        const suffix = toIsoDate(date).slice(4);
        const dates = namedDaysForYear(year).publicDates;
        if (step > 0) {
            const next = dates.find((day) => day > suffix);
            if (next) {
                return year + next;
            }
        } else {
            for (let i = dates.length - 1; i >= 0; i--) {
                if (dates[i] < suffix) {
                    return year + dates[i];
                }
            }
        }
        const adjacentYear = year + step;
        const adjacent = namedDaysForYear(adjacentYear).publicDates;
        return adjacentYear + (step > 0 ? adjacent[0] : adjacent[adjacent.length - 1]);
    }

    function classify(date) {
        const namedDays =
            namedDaysForYear(date.getUTCFullYear()).byDate.get(monthDayKey(date)) ?? [];
        const isSaturday = date.getUTCDay() === 6;
        const isSunday = date.getUTCDay() === 0;
        const isPublicHoliday = namedDays.some((day) => day.kind === 'public_holiday');
        const isRedDay = isSunday || isPublicHoliday;
        const isWorkFreeDay = isSunday || isSaturday || namedDays.some(isDayOff);
        const isEve = namedDays.some((day) => day.kind === 'eve');
        return {
            namedDays,
            isSaturday,
            isSunday,
            isPublicHoliday,
            isRedDay,
            isWorkFreeDay,
            isEve
        };
    }

    function collectMatchingDates(year, predicate) {
        validateYear(year);
        const dates = [];
        for (
            let date = createDate(year, 1, 1);
            date.getUTCFullYear() === year;
            date = addDays(date, 1)
        ) {
            const day = classify(date);
            if (predicate(day, date)) {
                dates.push(toIsoDate(date));
            }
        }
        return dates;
    }

    function monthDayKey(date) {
        return (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
    }

    // Easter has 35 possible dates. Its month and day also fix the weekdays of
    // Midsummer and All Saints. All named days before March have fixed dates.
    const patternsByEaster = new Map();
    let lastYear, lastPattern;

    function namedDaysForYear(year) {
        validateYear(year);
        if (year === lastYear) {
            return lastPattern;
        }
        const easter = computeEasterSunday(year);
        const key = monthDayKey(easter);
        let pattern = patternsByEaster.get(key);
        if (!pattern) {
            pattern = buildPattern(year, easter);
            patternsByEaster.set(key, pattern);
        }
        lastYear = year;
        lastPattern = pattern;
        return pattern;
    }

    function buildPattern(year, easter) {
        const midsummer = computeMidsummerDay(year);
        const allSaints = computeAllSaintsDay(year);

        const days = [
            namedDay('new_years_day', createDate(year, 1, 1), 'public_holiday'),
            namedDay('twelfth_night_eve', createDate(year, 1, 5), 'eve'),
            namedDay('epiphany', createDate(year, 1, 6), 'public_holiday'),
            namedDay('maundy_thursday', addDays(easter, -3), 'eve'),
            namedDay('good_friday', addDays(easter, -2), 'public_holiday'),
            namedDay('easter_eve', addDays(easter, -1), 'eve'),
            namedDay('easter_sunday', easter, 'public_holiday'),
            namedDay('easter_monday', addDays(easter, 1), 'public_holiday'),
            namedDay('walpurgis_eve', createDate(year, 4, 30), 'eve'),
            namedDay('may_day', createDate(year, 5, 1), 'public_holiday'),
            namedDay('ascension_day', addDays(easter, 39), 'public_holiday'),
            namedDay('pentecost_eve', addDays(easter, 48), 'eve'),
            namedDay('pentecost_sunday', addDays(easter, 49), 'public_holiday'),
            namedDay('whit_monday_observance', addDays(easter, 50), 'observance'),
            namedDay('national_day', createDate(year, 6, 6), 'public_holiday'),
            namedDay('midsummer_eve', addDays(midsummer, -1), 'eve'),
            namedDay('midsummer_day', midsummer, 'public_holiday'),
            namedDay('all_saints_eve', addDays(allSaints, -1), 'eve'),
            namedDay('all_saints_day', allSaints, 'public_holiday'),
            namedDay('christmas_eve', createDate(year, 12, 24), 'eve'),
            namedDay('christmas_day', createDate(year, 12, 25), 'public_holiday'),
            namedDay('boxing_day', createDate(year, 12, 26), 'public_holiday'),
            namedDay('new_years_eve', createDate(year, 12, 31), 'eve')
        ];

        // A date can carry several names. Preserve their order within each kind.
        days.sort(
            (a, b) => a.monthDay - b.monthDay || KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]
        );
        const byDate = new Map();
        const publicDates = [];
        for (const day of days) {
            const existing = byDate.get(day.monthDay);
            if (existing) {
                existing.push(day);
            } else {
                byDate.set(day.monthDay, [day]);
                if (day.kind === 'public_holiday') {
                    publicDates.push(day.suffix);
                }
            }
        }
        return { days, byDate, publicDates };
    }

    function namedDay(key, date, kind) {
        return {
            key,
            nameSv: translations.sv[key],
            kind,
            monthDay: monthDayKey(date),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
            suffix: toIsoDate(date).slice(4)
        };
    }

    // Meeus/Jones/Butcher — Gregorian Easter algorithm
    function computeEasterSunday(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;

        return createDate(year, month, day);
    }

    function firstSaturday(year, month, day) {
        const start = createDate(year, month, day);
        return addDays(start, 6 - start.getUTCDay());
    }

    function computeMidsummerDay(year) {
        return firstSaturday(year, 6, 20);
    }

    function computeAllSaintsDay(year) {
        return firstSaturday(year, 10, 31);
    }

    function getIsoWeekData(date) {
        const isoDayOfWeek = getIsoDayOfWeek(date);
        const thursday = addDays(date, 4 - isoDayOfWeek);
        const isoWeekYear = thursday.getUTCFullYear();
        const januaryFirst = createDate(isoWeekYear, 1, 1);
        const dayDifference = Math.floor((thursday.getTime() - januaryFirst.getTime()) / 86400000);
        const isoWeek = Math.floor(dayDifference / 7) + 1;

        return { isoWeekYear, isoWeek, isoDayOfWeek };
    }

    function getIsoDayOfWeek(date) {
        const day = date.getUTCDay();
        return day === 0 ? 7 : day;
    }

    function getSwedishWeekdayName(dayOfWeek) {
        const names = ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'];
        return names[dayOfWeek] ?? '';
    }

    function addDays(date, days) {
        const result = new Date(date.getTime());
        result.setUTCDate(result.getUTCDate() + days);
        return result;
    }

    function createDate(year, month, day) {
        return new Date(Date.UTC(year, month - 1, day));
    }

    function toIsoDate(date) {
        return date.toISOString().slice(0, 10);
    }

    function normalizeInputDate(input) {
        if (typeof input !== 'string') {
            const instant = new Date(instantTime(input));
            validateYear(instant.getUTCFullYear());
            return createDate(
                instant.getUTCFullYear(),
                instant.getUTCMonth() + 1,
                instant.getUTCDate()
            );
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) {
            throw new TypeError('Date string must use the format YYYY-MM-DD.');
        }
        const [yearString, monthString, dayString] = input.split('-');
        const year = Number.parseInt(yearString, 10);
        validateYear(year);
        const month = Number.parseInt(monthString, 10);
        const day = Number.parseInt(dayString, 10);
        const date = createDate(year, month, day);

        if (
            date.getUTCFullYear() !== year ||
            date.getUTCMonth() + 1 !== month ||
            date.getUTCDate() !== day
        ) {
            throw new TypeError('Invalid calendar date.');
        }
        return date;
    }

    function validateYear(year) {
        if (!Number.isInteger(year) || year < 1583 || year > 9999) {
            throw new TypeError('Year must be an integer between 1583 and 9999.');
        }
    }

    // Exports

    return {
        createSwedishCalendar,
        getPreviousHoliday,
        getDaysUntilNextHoliday,
        getHolidaysBetween,
        getSwedishMonth,
        getSwedishWeek,
        getEasterSunday,
        getMidsummerDay,
        getAllSaintsDay,
        getBusinessDays,
        getBusinessDaysInMonth,
        getLastBusinessDayOfMonth,
        isSwedishBridgeDay,
        getStockholmDate,
        isSwedishBusinessDay,
        getNextBusinessDay,
        getPreviousBusinessDay,
        addBusinessDays,
        countBusinessDays,
        getNextHoliday,
        getSwedishBridgeDays,
        getSwedishCalendar,
        getSwedishPublicHolidays,
        getSwedishHolidayEves,
        getSwedishDayInfo,
        getSwedishDayInfoByIsoWeek,
        getIsoDateFromWeek,
        getDateFromIsoWeek,
        getIsoWeeksInYear,
        isSwedishPublicHoliday,
        isSwedishRedDay,
        isSwedishWorkFreeDay,
        isSwedishHolidayEve,
        getSwedishNamedDays,
        getSwedishRedDays,
        getSwedishWorkFreeDays
    };
});
