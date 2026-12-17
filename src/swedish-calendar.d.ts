export as namespace SwedishCalendar;
export type DateInput = string | Date;
export interface LocaleOptions {
    locale?: string;
}
export interface LocalePack {
    locale: string;
    holidays: Readonly<Record<string, string>>;
}
export interface BusinessDayOptions extends LocaleOptions {
    weekendDays?: readonly number[];
    timeZone?: string;
    daysOff?: readonly DateInput[];
    workingDays?: readonly DateInput[];
}
export interface NamedDay {
    key: string;
    date: string;
    nameSv: string;
    kind: 'public_holiday' | 'eve' | 'observance';
}
export interface DayInfo {
    date: string;
    year: number;
    month: number;
    day: number;
    isoWeekYear: number;
    isoWeek: number;
    isoDayOfWeek: number;
    dayOfWeek: number;
    dayNameSv: string;
    isSaturday: boolean;
    isSunday: boolean;
    isWeekend: boolean;
    isPublicHoliday: boolean;
    isRedDay: boolean;
    isWorkFreeDay: boolean;
    isEve: boolean;
    holidayName: string | null;
    holidayNames: string[];
    holidayType: NamedDay['kind'] | 'none';
    nextDayIsWorkFree: boolean;
}
export interface LocalizedDayInfo extends DayInfo {
    locale: string;
    dayName: string;
    monthName: string;
    dateLabel: string;
    holidayKey: string | null;
    holidayKeys: string[];
    holidayNameSv: string | null;
    holidayNamesSv: string[];
}
export interface LocalizedNamedDay extends NamedDay {
    locale: string;
    name: string;
}
export type DayResult<O> = O extends { locale: string } ? LocalizedDayInfo : DayInfo;
export type NamedResult<O> = O extends { locale: string } ? LocalizedNamedDay : NamedDay;
export function getSwedishDayInfo<O extends LocaleOptions = LocaleOptions>(
    input: DateInput,
    options?: O
): DayResult<O>;
export function getStockholmDate(instant: Date): string;
export function getSwedishDayInfoByIsoWeek<O extends LocaleOptions = LocaleOptions>(
    week: number,
    weekday: number,
    year: number,
    options?: O
): DayResult<O>;
export function getIsoDateFromWeek(week: number, weekday: number, year: number): string;
export function getDateFromIsoWeek(week: number, weekday: number, year: number): Date;
export function getIsoWeeksInYear(year: number): number;
export function isSwedishPublicHoliday(input: DateInput): boolean;
export function isSwedishRedDay(input: DateInput): boolean;
export function isSwedishWorkFreeDay(input: DateInput): boolean;
export function isSwedishHolidayEve(input: DateInput): boolean;
export function getSwedishNamedDays<O extends LocaleOptions = LocaleOptions>(
    year: number,
    options?: O
): NamedResult<O>[];
export function getSwedishPublicHolidays<O extends LocaleOptions = LocaleOptions>(
    year: number,
    options?: O
): NamedResult<O>[];
export function getSwedishHolidayEves<O extends LocaleOptions = LocaleOptions>(
    year: number,
    options?: O
): NamedResult<O>[];
export function getSwedishRedDays(year: number): string[];
export function getSwedishWorkFreeDays(year: number): string[];
export function getSwedishCalendar<O extends LocaleOptions = LocaleOptions>(
    year: number,
    options?: O
): DayResult<O>[];
export function getNextHoliday(input: DateInput): string;

export function getPreviousHoliday(input: DateInput): string;
export function getDaysUntilNextHoliday(input: DateInput): number;
export function getHolidaysBetween<O extends LocaleOptions = LocaleOptions>(
    start: DateInput,
    end: DateInput,
    options?: O
): NamedResult<O>[];
export function getSwedishMonth<O extends LocaleOptions = LocaleOptions>(
    year: number,
    month: number,
    options?: O
): DayResult<O>[];
export function getSwedishWeek<O extends LocaleOptions = LocaleOptions>(
    isoWeek: number,
    isoWeekYear: number,
    options?: O
): DayResult<O>[];
export function getEasterSunday(year: number): string;
export function getMidsummerDay(year: number): string;
export function getAllSaintsDay(year: number): string;
export interface BusinessCalendar<Defaults extends LocaleOptions = LocaleOptions> {
    registerLocale(locale: string, pack: Pick<LocalePack, 'holidays'>): void;
    getSwedishDayInfo<O extends LocaleOptions = Defaults>(
        input: DateInput,
        options?: O
    ): DayResult<O>;
    getSwedishDayInfoByIsoWeek<O extends LocaleOptions = Defaults>(
        week: number,
        weekday: number,
        year: number,
        options?: O
    ): DayResult<O>;
    getSwedishNamedDays<O extends LocaleOptions = Defaults>(
        year: number,
        options?: O
    ): NamedResult<O>[];
    getSwedishPublicHolidays<O extends LocaleOptions = Defaults>(
        year: number,
        options?: O
    ): NamedResult<O>[];
    getSwedishHolidayEves<O extends LocaleOptions = Defaults>(
        year: number,
        options?: O
    ): NamedResult<O>[];
    getSwedishCalendar<O extends LocaleOptions = Defaults>(
        year: number,
        options?: O
    ): DayResult<O>[];
    getHolidaysBetween<O extends LocaleOptions = Defaults>(
        start: DateInput,
        end: DateInput,
        options?: O
    ): NamedResult<O>[];
    getSwedishMonth<O extends LocaleOptions = Defaults>(
        year: number,
        month: number,
        options?: O
    ): DayResult<O>[];
    getSwedishWeek<O extends LocaleOptions = Defaults>(
        isoWeek: number,
        isoWeekYear: number,
        options?: O
    ): DayResult<O>[];
    isSwedishBusinessDay(input: DateInput): boolean;
    getNextBusinessDay(input: DateInput): string;
    getPreviousBusinessDay(input: DateInput): string;
    addBusinessDays(input: DateInput, amount: number): string;
    countBusinessDays(start: DateInput, end: DateInput): number;
    getSwedishBridgeDays(year: number): string[];
    getBusinessDays(start: DateInput, end: DateInput): string[];
    getBusinessDaysInMonth(year: number, month: number): number;
    getLastBusinessDayOfMonth(year: number, month: number): string | null;
    isSwedishBridgeDay(input: DateInput): boolean;
}
export function createSwedishCalendar<T extends BusinessDayOptions = BusinessDayOptions>(
    options?: T
): BusinessCalendar<T & LocaleOptions>;
/** Check whether the date is a working day. */
export function isSwedishBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): boolean;
/** First working date strictly after input. */
export function getNextBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): string;
/** Last working date strictly before input. */
export function getPreviousBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): string;
/** Shift by a signed number of working days. Zero preserves input. */
export function addBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    amount: number,
    options?: T
): string;
/** Signed count including the earlier date and excluding the later date. */
export function countBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    start: DateInput,
    end: DateInput,
    options?: T
): number;
/** List single working days between days off. */
export function getSwedishBridgeDays<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    options?: T
): string[];
/** List working dates from start inclusive to end exclusive. */
export function getBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    start: DateInput,
    end: DateInput,
    options?: T
): string[];
/** Count working days in a month (1–12). */
export function getBusinessDaysInMonth<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    month: number,
    options?: T
): number;
/** Last working date in the month, or null if none. */
export function getLastBusinessDayOfMonth<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    month: number,
    options?: T
): string | null;
/** Check whether one working day falls between two days off. */
export function isSwedishBridgeDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): boolean;
