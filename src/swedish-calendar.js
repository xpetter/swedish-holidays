/**
 * SwedishCalendar
 * ===============================================================================
 * Standalone JavaScript library for the Swedish calendar — public holidays,
 * red days, work-free days, and eves. Based on modern Swedish conventions.
 *
 * CLASSIFICATION
 * ---------------------------------------------------------------------------
 * The library distinguishes between four kinds of named days:
 *
 *   - Public holiday (public_holiday)
 *       Named holidays according to Swedish law, e.g. Juldagen, Långfredagen.
 *
 *   - Eve (eve)
 *       Eves that are not holidays themselves, e.g. Skärtorsdagen, Julafton,
 *       Valborgsmässoafton. Some eves are treated as work-free (see below).
 *
 *   - Observance (observance)
 *       Named days that are neither public holidays nor eves but still worth
 *       labeling. Currently: Annandag pingst (was a public holiday until
 *       2005, when it was replaced by Sveriges nationaldag).
 *
 * Two additional properties are exposed as booleans (not as "kind"):
 *
 *   - Red day (röd dag)
 *       All Sundays + all public holidays. Matches "röda dagar" in the
 *       Swedish almanac. Exposed via the isRedDay flag.
 *
 *   - Work-free day (arbetsfri dag)
 *       All red days + all Saturdays + four eves that are not public holidays
 *       but are still treated as time off: Påskafton, Midsommarafton,
 *       Julafton, Nyårsafton. Exposed via the isWorkFreeDay flag.
 *
 * API (all functions on the SwedishCalendar object)
 * ---------------------------------------------------------------------------
 *
 *   getSwedishDayInfo(input)
 *     Full information about a single day. Input: Date object or ISO string
 *     ("YYYY-MM-DD"). Returns an object with:
 *       date, year, month, day, isoWeekYear, isoWeek, isoDayOfWeek,
 *       dayOfWeek, dayNameSv, isSaturday, isSunday, isWeekend,
 *       isPublicHoliday, isRedDay, isWorkFreeDay, isEve, holidayName,
 *       holidayNames, holidayType ('public_holiday' | 'eve' | 'observance'
 *       | 'none'), nextDayIsWorkFree
 *     Swedish-language values: dayNameSv (e.g. "Måndag") and holidayName
 *     (e.g. "Julafton").
 *     Note: two named days can fall on the same date (e.g. in 2008,
 *     Kristi himmelsfärdsdag fell on Första maj). holidayNames lists all of
 *     them, ordered public_holiday > eve > observance; holidayName and
 *     holidayType reflect the first (highest-priority) one.
 *     Note: holidayType reflects only the kind of a named day. For Sundays
 *     that are not named, use isSunday / isRedDay instead.
 *     Note: nextDayIsWorkFree is purely forward-looking — it returns true
 *     whenever the following date is work-free, even if the current day is
 *     itself work-free (e.g. Julafton → true because Juldagen is work-free).
 *
 *   getSwedishDayInfoByIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear)
 *     Same as above, but looked up by ISO week triplet.
 *     isoDayOfWeek: 1 = Monday, 7 = Sunday.
 *     Example: getSwedishDayInfoByIsoWeek(25, 5, 2026) → 2026-06-19 (Midsommarafton).
 *
 *   getIsoDateFromWeek(isoWeek, isoDayOfWeek, isoWeekYear)
 *     Returns an ISO date "YYYY-MM-DD" for a given ISO week triplet.
 *
 *   getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear)
 *     Same as getIsoDateFromWeek but returns a UTC Date object.
 *
 *   getIsoWeeksInYear(year)
 *     Returns the number of ISO weeks in the given year (52 or 53).
 *
 *   isSwedishPublicHoliday(input)
 *   isSwedishRedDay(input)
 *   isSwedishWorkFreeDay(input)
 *   isSwedishHolidayEve(input)
 *     Boolean shortcuts for getSwedishDayInfo.
 *
 *   getSwedishNamedDays(year)
 *     Sorted array of all named days for a year.
 *     Each entry: { key, nameSv, date, kind: 'public_holiday' | 'eve' | 'observance' }.
 *     The nameSv field holds the Swedish display name, e.g. "Julafton".
 *     Two entries can share the same date in years where named days collide.
 *
 *   getSwedishRedDays(year)
 *     Sorted array of ISO dates for every red day in the year.
 *
 *   getSwedishWorkFreeDays(year)
 *     Sorted array of ISO dates for every work-free day in the year.
 *
 * EXAMPLES
 * ---------------------------------------------------------------------------
 *
 *   // Browser (global)
 *   <script src="swedish-calendar.js"></script>
 *   <script>
 *     const info = SwedishCalendar.getSwedishDayInfo('2026-12-24');
 *     console.log(info.holidayName);    // "Julafton"
 *     console.log(info.isWorkFreeDay);  // true
 *     console.log(info.isRedDay);       // false  (Julafton is not a red day)
 *   </script>
 *
 *   // Node.js / CommonJS
 *   const SwedishCalendar = require('./swedish-calendar.js');
 *
 *   // Check whether today is a red day
 *   if (SwedishCalendar.isSwedishRedDay(new Date())) { ... }
 *
 *   // List all named days for 2026
 *   SwedishCalendar.getSwedishNamedDays(2026).forEach(day => {
 *     console.log(day.date, day.nameSv, day.kind);
 *   });
 *
 *   // Convert an ISO week triplet to a calendar date
 *   SwedishCalendar.getIsoDateFromWeek(44, 6, 2026);  // "2026-10-31"
 *
 * SUPPORTED INPUT FORMATS
 * ---------------------------------------------------------------------------
 * All functions that accept "input" take either a Date object or an ISO date
 * string in "YYYY-MM-DD" format (this is the Swedish standard date format).
 * Invalid input throws TypeError. Valid year range: 1583–9999 (Gregorian
 * calendar).
 *
 * ===============================================================================
 */

(function (root, factory) {
    'use strict';

    if (typeof exports === 'object' && typeof module !== 'undefined') {
        // CommonJS / Node.js
        module.exports = factory();
    } else if (typeof define === 'function' && define.amd) {
        // AMD
        define([], factory);
    } else {
        // Browser global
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

    // Per-year cache to avoid rebuilding the named-day map on every lookup.
    const MAX_CACHED_YEARS = 32;
    const NAMED_DAY_CACHE = new Map();

    // -- Public API -----------------------------------------------------------

    /** Describe a YYYY-MM-DD string or the UTC date of an instant. */
    function getSwedishDayInfo(input) {
        const date = normalizeInputDate(input);
        const year = date.getUTCFullYear();
        const isoDate = toIsoDate(date);
        const dayOfWeek = date.getUTCDay();
        const isoWeekData = getIsoWeekData(date);

        const { namedDays, isSaturday, isSunday, isPublicHoliday, isRedDay, isWorkFreeDay, isEve } =
            classify(date, isoDate);
        const primaryNamedDay = namedDays[0] ?? null;
        const isWeekend = isSaturday || isSunday;

        // holidayType reflects the kind of named day only. For Sundays that
        // are not also named, use isSunday / isRedDay instead.
        const holidayType = primaryNamedDay !== null ? primaryNamedDay.kind : 'none';

        return {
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
    }

    /** Describe an ISO week date (Monday = 1). */
    function getSwedishDayInfoByIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear) {
        return getSwedishDayInfo(getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear));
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

    /** List named days in date order, retaining collisions. */
    function getSwedishNamedDays(year) {
        validateYear(year);
        return Array.from(buildNamedDaysMap(year).values())
            .flat()
            .map((day) => ({
                key: day.key,
                nameSv: day.nameSv,
                date: day.date,
                kind: day.kind
            }))
            .sort((a, b) => a.date.localeCompare(b.date));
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
        stockholmFormatter ??= dateFormatter('Europe/Stockholm');
        return toIsoDate(localDate(instant, stockholmFormatter));
    }
    let stockholmFormatter;

    /** Return one entry per named public holiday, including collisions. */
    function getSwedishPublicHolidays(year) {
        return getSwedishNamedDays(year).filter((day) => day.kind === 'public_holiday');
    }

    /** Return all named eves in chronological order. */
    function getSwedishHolidayEves(year) {
        return getSwedishNamedDays(year).filter((day) => day.kind === 'eve');
    }

    /** Return the next named public holiday date, excluding the input date. */
    function getNextHoliday(input) {
        const date = normalizeInputDate(input);
        return toIsoDate(findFollowing(date, 1, (day) => day.isPublicHoliday));
    }

    /** Return full day information for every date in a year. */
    function getSwedishCalendar(year) {
        validateYear(year);
        const days = [];
        for (
            let date = createDate(year, 1, 1);
            date.getUTCFullYear() === year;
            date = addDays(date, 1)
        ) {
            days.push(getSwedishDayInfo(date));
        }
        return days;
    }

    /** Previous named public holiday, strictly before input. */
    function getPreviousHoliday(input) {
        return toIsoDate(
            findFollowing(normalizeInputDate(input), -1, (day) => day.isPublicHoliday)
        );
    }

    /** Calendar days to the next named holiday, excluding today. */
    function getDaysUntilNextHoliday(input) {
        const date = normalizeInputDate(input);
        return (findFollowing(date, 1, (day) => day.isPublicHoliday) - date) / DAY_MS;
    }

    /** Named holiday entries in [start,end), including collisions. */
    function getHolidaysBetween(start, end) {
        const [from, to] = orderedDates(normalizeInputDate(start), normalizeInputDate(end));
        const first = toIsoDate(from),
            last = toIsoDate(to);
        const result = [];
        for (let year = from.getUTCFullYear(); year <= to.getUTCFullYear(); year++) {
            result.push(
                ...getSwedishPublicHolidays(year).filter(
                    (day) => day.date >= first && day.date < last
                )
            );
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
    function getSwedishMonth(year, month) {
        const [from, to] = monthBounds(year, month);
        return Array.from({ length: (to - from) / DAY_MS }, (_, i) =>
            getSwedishDayInfo(addDays(from, i))
        );
    }

    /** Monday to Sunday in an ISO week, clipped to supported dates. */
    function getSwedishWeek(isoWeek, isoWeekYear) {
        const first = isoWeekYear === 1582 ? 6 : 1;
        const last = isoWeekYear === 9999 && isoWeek === 52 ? 5 : 7;
        return Array.from({ length: last - first + 1 }, (_, i) =>
            getSwedishDayInfoByIsoWeek(isoWeek, first + i, isoWeekYear)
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

    function readOptions(options) {
        const allowed = ['daysOff', 'workingDays', 'weekendDays', 'timeZone'];
        if (Object.prototype.toString.call(options) !== '[object Object]') {
            throw new TypeError('Expected an object with calendar options.');
        }
        // Match structural TypeScript inputs without reading inherited values or metadata.
        const owns = (key) => Object.prototype.hasOwnProperty.call(options, key);
        if (Reflect.ownKeys(options).length && !allowed.some(owns)) {
            throw new TypeError('Unknown calendar options. Expected ' + allowed.join(', ') + '.');
        }
        const settings = Object.create(null);
        for (const key of allowed) {
            if (owns(key)) {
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
        const formatter = timeZone === 'UTC' ? null : dateFormatter(timeZone);
        const parse = (input) =>
            formatter && typeof input !== 'string'
                ? localDate(input, formatter)
                : normalizeInputDate(input);
        const skipped = skippedDates(formatter);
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
        return { weekend, parse, overrides, skipped };
    }

    /** Snapshot a reusable working schedule. Calendar holiday classifications stay unchanged. */
    function createSwedishCalendar(options = {}) {
        const { weekend, parse, overrides, skipped } = readOptions(options);
        const years = new Map();
        const regular = (date) => !weekend.has(getIsoDayOfWeek(date));
        // Store only deviations from the repeating weekday pattern.
        function changes(year) {
            if (years.has(year)) {
                return years.get(year);
            }
            const entries = new Map();
            for (const [iso, days] of buildNamedDaysMap(year)) {
                if (days.some(isDayOff)) {
                    entries.set(Date.parse(iso), false);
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
            cacheYear(years, year, entries);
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
        return schedule(options).isSwedishBusinessDay(input);
    }
    /** First working date strictly after input. */
    function getNextBusinessDay(input, options) {
        return schedule(options).getNextBusinessDay(input);
    }
    /** Last working date strictly before input. */
    function getPreviousBusinessDay(input, options) {
        return schedule(options).getPreviousBusinessDay(input);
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
        return schedule(options).getSwedishBridgeDays(year);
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
        return schedule(options).isSwedishBridgeDay(input);
    }

    function cacheYear(cache, year, value) {
        if (cache.size >= MAX_CACHED_YEARS) {
            cache.delete(cache.keys().next().value);
        }
        cache.set(year, value);
    }

    function isDayOff(day) {
        return day.kind === 'public_holiday' || EXTRA_WORK_FREE_EVES.has(day.key);
    }

    function checkedDate(date) {
        validateYear(date.getUTCFullYear());
        return date;
    }

    function findFollowing(date, step, predicate) {
        do {
            date = checkedDate(addDays(date, step));
        } while (!predicate(classify(date)));
        return date;
    }

    function classify(date, isoDate = toIsoDate(date)) {
        const namedDays = buildNamedDaysMap(date.getUTCFullYear()).get(isoDate) ?? [];
        const isSaturday = date.getUTCDay() === 6;
        const isSunday = date.getUTCDay() === 0;
        const isPublicHoliday = namedDays.some((day) => day.kind === 'public_holiday');
        const isRedDay = isSunday || isPublicHoliday;
        const isWorkFreeDay = isSunday || isSaturday || namedDays.some(isDayOff);
        const isEve = namedDays.some((day) => day.kind === 'eve');
        return {
            isoDate,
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
                dates.push(day.isoDate);
            }
        }
        return dates;
    }

    function buildNamedDaysMap(year) {
        validateYear(year);

        const cached = NAMED_DAY_CACHE.get(year);
        if (cached) {
            return cached;
        }

        const easter = computeEasterSunday(year);
        const midsummer = computeMidsummerDay(year);
        const allSaints = computeAllSaintsDay(year);

        const days = [
            namedDay('new_years_day', 'Nyårsdagen', createDate(year, 1, 1), 'public_holiday'),
            namedDay('twelfth_night_eve', 'Trettondagsafton', createDate(year, 1, 5), 'eve'),
            namedDay('epiphany', 'Trettondedag jul', createDate(year, 1, 6), 'public_holiday'),
            namedDay('maundy_thursday', 'Skärtorsdagen', addDays(easter, -3), 'eve'),
            namedDay('good_friday', 'Långfredagen', addDays(easter, -2), 'public_holiday'),
            namedDay('easter_eve', 'Påskafton', addDays(easter, -1), 'eve'),
            namedDay('easter_sunday', 'Påskdagen', easter, 'public_holiday'),
            namedDay('easter_monday', 'Annandag påsk', addDays(easter, 1), 'public_holiday'),
            namedDay('walpurgis_eve', 'Valborgsmässoafton', createDate(year, 4, 30), 'eve'),
            namedDay('may_day', 'Första maj', createDate(year, 5, 1), 'public_holiday'),
            namedDay(
                'ascension_day',
                'Kristi himmelsfärdsdag',
                addDays(easter, 39),
                'public_holiday'
            ),
            namedDay('pentecost_eve', 'Pingstafton', addDays(easter, 48), 'eve'),
            namedDay('pentecost_sunday', 'Pingstdagen', addDays(easter, 49), 'public_holiday'),
            namedDay(
                'whit_monday_observance',
                'Annandag pingst',
                addDays(easter, 50),
                'observance'
            ),
            namedDay(
                'national_day',
                'Sveriges nationaldag',
                createDate(year, 6, 6),
                'public_holiday'
            ),
            namedDay('midsummer_eve', 'Midsommarafton', addDays(midsummer, -1), 'eve'),
            namedDay('midsummer_day', 'Midsommardagen', midsummer, 'public_holiday'),
            namedDay('all_saints_eve', 'Allhelgonaafton', addDays(allSaints, -1), 'eve'),
            namedDay('all_saints_day', 'Alla helgons dag', allSaints, 'public_holiday'),
            namedDay('christmas_eve', 'Julafton', createDate(year, 12, 24), 'eve'),
            namedDay('christmas_day', 'Juldagen', createDate(year, 12, 25), 'public_holiday'),
            namedDay('boxing_day', 'Annandag jul', createDate(year, 12, 26), 'public_holiday'),
            namedDay('new_years_eve', 'Nyårsafton', createDate(year, 12, 31), 'eve')
        ];

        // Several named days can share a date (e.g. Kristi himmelsfärdsdag
        // fell on Första maj in 2008), so each date maps to a list, sorted
        // so the highest-priority kind comes first.
        const map = new Map();
        for (const day of days) {
            const existing = map.get(day.date);
            if (existing) {
                existing.push(day);
                existing.sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]);
            } else {
                map.set(day.date, [day]);
            }
        }
        cacheYear(NAMED_DAY_CACHE, year, map);
        return map;
    }

    function namedDay(key, nameSv, date, kind) {
        return { key, nameSv, date: toIsoDate(date), kind };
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

    // Midsummer Day: the Saturday between June 20 and June 26
    function computeMidsummerDay(year) {
        for (let day = 20; day <= 26; day += 1) {
            const date = createDate(year, 6, day);
            if (date.getUTCDay() === 6) {
                return date;
            }
        }
        throw new TypeError('Could not calculate Midsummer Day.');
    }

    // All Saints' Day: the Saturday between October 31 and November 6
    function computeAllSaintsDay(year) {
        for (let offset = 0; offset <= 6; offset += 1) {
            const date = addDays(createDate(year, 10, 31), offset);
            if (date.getUTCDay() === 6) {
                return date;
            }
        }
        throw new TypeError("Could not calculate All Saints' Day.");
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

    // Returns Swedish weekday names — intentionally Swedish because the
    // library targets Swedish users and domain vocabulary.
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

    // ISO 8601 date format — this is also the Swedish standard date format.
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

    // -- Export ---------------------------------------------------------------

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
