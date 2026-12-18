// Förordning (1982:270) om allmänna flaggdagar, through SFS 2023:516.
function flag(...reasons) {
    return Object.freeze({ flagdays: Object.freeze(reasons) });
}

const fixed = {
    101: flag('Nyårsdagen'),
    128: flag('Kung Carl XVI Gustafs namnsdag'),
    312: flag('Kronprinsessan Victorias namnsdag'),
    430: flag('Kung Carl XVI Gustafs födelsedag'),
    501: flag('Första maj'),
    529: flag('Veterandagen'),
    606: flag('Sveriges nationaldag och svenska flaggans dag'),
    714: flag('Kronprinsessan Victorias födelsedag'),
    808: flag('Drottning Silvias namnsdag'),
    1024: flag('FN-dagen'),
    1106: flag('Gustav Adolfsdagen'),
    1210: flag('Nobeldagen'),
    1223: flag('Drottning Silvias födelsedag'),
    1225: flag('Juldagen')
};

// EU election dates are decided separately. Add only confirmed Swedish dates.
const special = {
    20181217: flag('Minnesdag för demokratins genombrott'),
    20230915: flag('Minnesdag för Kung Carl XVI Gustafs trontillträde'),
    20240609: flag('Sveriges val till Europaparlamentet')
};

function election({ year, month, day, isSunday }) {
    if (month !== 9 || !isSunday) {
        return false;
    }
    const first = year >= 2014 ? 8 : 15;
    const interval = year <= 1994 ? 3 : 4;
    return day >= first && day < first + 7 && (year - 1994) % interval === 0;
}

const parliament = flag('Val till riksdagen');
const movable = new Map(
    ['Påskdagen', 'Pingstdagen', 'Midsommardagen'].map((name) => [name, flag(name)])
);

// Reuse normalized dates and the original Swedish names, even on translated calendars.
export default function flagdays(day, key, extra, empty) {
    if (day.year < 1982) {
        return extra;
    }
    let entry = key === 529 && day.year < 2018 ? undefined : fixed[key];
    if (!entry) {
        entry = election(day) ? parliament : special[day.year * 10000 + key];
    }
    if (day.isPublicHoliday) {
        for (const name of day.holidayNamesSv ?? day.holidayNames) {
            const moving = movable.get(name);
            if (moving) {
                entry = entry ? flag(...entry.flagdays, name) : moving;
            }
        }
    }
    if (!entry) {
        return extra;
    }
    return extra === empty ? entry : Object.freeze({ ...extra, ...entry });
}
