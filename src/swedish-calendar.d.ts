export as namespace SwedishCalendar;
export type DateInput = string | Date;
export interface LocaleOptions {
    locale?: string;
}
export type HolidayKey =
    | 'new_years_day'
    | 'twelfth_night_eve'
    | 'epiphany'
    | 'maundy_thursday'
    | 'good_friday'
    | 'easter_eve'
    | 'easter_sunday'
    | 'easter_monday'
    | 'walpurgis_eve'
    | 'may_day'
    | 'ascension_day'
    | 'pentecost_eve'
    | 'pentecost_sunday'
    | 'whit_monday_observance'
    | 'national_day'
    | 'midsummer_eve'
    | 'midsummer_day'
    | 'all_saints_eve'
    | 'all_saints_day'
    | 'christmas_eve'
    | 'christmas_day'
    | 'boxing_day'
    | 'new_years_eve';
export type HolidayTranslations = Readonly<Partial<Record<HolidayKey, string>>> &
    {
        [K in HolidayKey]: Readonly<Record<K, string>>;
    }[HolidayKey];
export interface LocalePack {
    locale: string;
    holidays: HolidayTranslations;
}
export interface BuiltInLocalePack extends LocalePack {
    holidays: Readonly<Record<HolidayKey, string>>;
}
export interface BusinessDayOptions extends LocaleOptions {
    weekendDays?: readonly number[];
    timeZone?: string;
    daysOff?: readonly DateInput[];
    workingDays?: readonly DateInput[];
}
export interface NamedDay {
    key: HolidayKey;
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
    formatLocale: string;
    dayName: string;
    monthName: string;
    dateLabel: string;
    holidayKey: HolidayKey | null;
    holidayKeys: HolidayKey[];
    holidayNameSv: string | null;
    holidayNamesSv: string[];
}
export interface LocalizedNamedDay extends NamedDay {
    locale: string;
    formatLocale: string;
    name: string;
}
export type DayResult<O> = O extends { locale: string } ? LocalizedDayInfo : DayInfo;
export type NamedResult<O> = O extends { locale: string } ? LocalizedNamedDay : NamedDay;
export function getSwedishDayInfo<O extends LocaleOptions | undefined>(
    input: DateInput,
    options: O
): DayResult<O>;
export function getSwedishDayInfo(input: DateInput): DayInfo;
export function getSwedishDayInfo(input: DateInput, options?: LocaleOptions): DayInfo;
export function getStockholmDate(instant: Date): string;
export function getSwedishDayInfoByIsoWeek<O extends LocaleOptions | undefined>(
    week: number,
    weekday: number,
    year: number,
    options: O
): DayResult<O>;
export function getSwedishDayInfoByIsoWeek(
    week: number,
    weekday: number,
    year: number,
    options?: LocaleOptions
): DayInfo;
export function getIsoDateFromWeek(week: number, weekday: number, year: number): string;
export function getDateFromIsoWeek(week: number, weekday: number, year: number): Date;
export function getIsoWeeksInYear(year: number): number;
export function isSwedishPublicHoliday(input: DateInput): boolean;
export function isSwedishRedDay(input: DateInput): boolean;
export function isSwedishWorkFreeDay(input: DateInput): boolean;
export function isSwedishHolidayEve(input: DateInput): boolean;
export function getSwedishNamedDays<O extends LocaleOptions | undefined>(
    year: number,
    options: O
): NamedResult<O>[];
export function getSwedishNamedDays(year: number): NamedDay[];
export function getSwedishNamedDays(year: number, options?: LocaleOptions): NamedDay[];
export function getSwedishPublicHolidays<O extends LocaleOptions | undefined>(
    year: number,
    options: O
): NamedResult<O>[];
export function getSwedishPublicHolidays(year: number): NamedDay[];
export function getSwedishPublicHolidays(year: number, options?: LocaleOptions): NamedDay[];
export function getSwedishHolidayEves<O extends LocaleOptions | undefined>(
    year: number,
    options: O
): NamedResult<O>[];
export function getSwedishHolidayEves(year: number): NamedDay[];
export function getSwedishHolidayEves(year: number, options?: LocaleOptions): NamedDay[];
export function getSwedishRedDays(year: number): string[];
export function getSwedishWorkFreeDays(year: number): string[];
export function getSwedishCalendar<O extends LocaleOptions | undefined>(
    year: number,
    options: O
): DayResult<O>[];
export function getSwedishCalendar(year: number): DayInfo[];
export function getSwedishCalendar(year: number, options?: LocaleOptions): DayInfo[];
export function getNextHoliday(input: DateInput): string;

export function getPreviousHoliday(input: DateInput): string;
export function getDaysUntilNextHoliday(input: DateInput): number;
export function getHolidaysBetween<O extends LocaleOptions | undefined>(
    start: DateInput,
    end: DateInput,
    options: O
): NamedResult<O>[];
export function getHolidaysBetween(
    start: DateInput,
    end: DateInput,
    options?: LocaleOptions
): NamedDay[];
export function getSwedishMonth<O extends LocaleOptions | undefined>(
    year: number,
    month: number,
    options: O
): DayResult<O>[];
export function getSwedishMonth(year: number, month: number, options?: LocaleOptions): DayInfo[];
export function getSwedishWeek<O extends LocaleOptions | undefined>(
    isoWeek: number,
    isoWeekYear: number,
    options: O
): DayResult<O>[];
export function getSwedishWeek(
    isoWeek: number,
    isoWeekYear: number,
    options?: LocaleOptions
): DayInfo[];
export function getEasterSunday(year: number): string;
export function getMidsummerDay(year: number): string;
export function getAllSaintsDay(year: number): string;
export type EffectiveLocale<D, O> = D extends { locale: string } ? D : O;
export interface BusinessCalendar<Defaults extends LocaleOptions = LocaleOptions> {
    registerLocale<T extends HolidayTranslations>(
        locale: string,
        pack: {
            holidays: T & { [K in keyof T]: string } & Record<
                    Exclude<T extends unknown ? keyof T : never, HolidayKey>,
                    never
                >;
        }
    ): void;
    getSwedishDayInfo<O extends LocaleOptions | undefined>(
        input: DateInput,
        options: O
    ): DayResult<EffectiveLocale<Defaults, O>>;
    getSwedishDayInfo(input: DateInput): DayResult<Defaults>;
    getSwedishDayInfo(input: DateInput, options?: LocaleOptions): DayResult<Defaults>;
    getSwedishDayInfoByIsoWeek<O extends LocaleOptions | undefined>(
        week: number,
        weekday: number,
        year: number,
        options: O
    ): DayResult<EffectiveLocale<Defaults, O>>;
    getSwedishDayInfoByIsoWeek(
        week: number,
        weekday: number,
        year: number,
        options?: LocaleOptions
    ): DayResult<Defaults>;
    getSwedishNamedDays<O extends LocaleOptions | undefined>(
        year: number,
        options: O
    ): NamedResult<EffectiveLocale<Defaults, O>>[];
    getSwedishNamedDays(year: number): NamedResult<Defaults>[];
    getSwedishNamedDays(year: number, options?: LocaleOptions): NamedResult<Defaults>[];
    getSwedishPublicHolidays<O extends LocaleOptions | undefined>(
        year: number,
        options: O
    ): NamedResult<EffectiveLocale<Defaults, O>>[];
    getSwedishPublicHolidays(year: number): NamedResult<Defaults>[];
    getSwedishPublicHolidays(year: number, options?: LocaleOptions): NamedResult<Defaults>[];
    getSwedishHolidayEves<O extends LocaleOptions | undefined>(
        year: number,
        options: O
    ): NamedResult<EffectiveLocale<Defaults, O>>[];
    getSwedishHolidayEves(year: number): NamedResult<Defaults>[];
    getSwedishHolidayEves(year: number, options?: LocaleOptions): NamedResult<Defaults>[];
    getSwedishCalendar<O extends LocaleOptions | undefined>(
        year: number,
        options: O
    ): DayResult<EffectiveLocale<Defaults, O>>[];
    getSwedishCalendar(year: number): DayResult<Defaults>[];
    getSwedishCalendar(year: number, options?: LocaleOptions): DayResult<Defaults>[];
    getHolidaysBetween<O extends LocaleOptions | undefined>(
        start: DateInput,
        end: DateInput,
        options: O
    ): NamedResult<EffectiveLocale<Defaults, O>>[];
    getHolidaysBetween(
        start: DateInput,
        end: DateInput,
        options?: LocaleOptions
    ): NamedResult<Defaults>[];
    getSwedishMonth<O extends LocaleOptions | undefined>(
        year: number,
        month: number,
        options: O
    ): DayResult<EffectiveLocale<Defaults, O>>[];
    getSwedishMonth(year: number, month: number, options?: LocaleOptions): DayResult<Defaults>[];
    getSwedishWeek<O extends LocaleOptions | undefined>(
        isoWeek: number,
        isoWeekYear: number,
        options: O
    ): DayResult<EffectiveLocale<Defaults, O>>[];
    getSwedishWeek(
        isoWeek: number,
        isoWeekYear: number,
        options?: LocaleOptions
    ): DayResult<Defaults>[];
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
export function createSwedishCalendar<T extends BusinessDayOptions | undefined>(
    options: T
): BusinessCalendar<T extends undefined ? LocaleOptions : T & LocaleOptions>;
export function createSwedishCalendar(options?: BusinessDayOptions): BusinessCalendar;
/** Check whether the date is a working day. */
export function isSwedishBusinessDay(input: DateInput): boolean;
export function isSwedishBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): boolean;
/** First working date strictly after input. */
export function getNextBusinessDay(input: DateInput): string;
export function getNextBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): string;
/** Last working date strictly before input. */
export function getPreviousBusinessDay(input: DateInput): string;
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
export function getSwedishBridgeDays(year: number): string[];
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
export function isSwedishBridgeDay(input: DateInput): boolean;
export function isSwedishBridgeDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: T
): boolean;
