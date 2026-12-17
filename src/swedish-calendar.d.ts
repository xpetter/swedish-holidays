export as namespace SwedishCalendar;
export type DateInput = string | Date;
export interface BusinessDayOptions {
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
export function getSwedishDayInfo(input: DateInput): DayInfo;
export function getStockholmDate(instant: Date): string;
export function getSwedishDayInfoByIsoWeek(week: number, weekday: number, year: number): DayInfo;
export function getIsoDateFromWeek(week: number, weekday: number, year: number): string;
export function getDateFromIsoWeek(week: number, weekday: number, year: number): Date;
export function getIsoWeeksInYear(year: number): number;
export function isSwedishPublicHoliday(input: DateInput): boolean;
export function isSwedishRedDay(input: DateInput): boolean;
export function isSwedishWorkFreeDay(input: DateInput): boolean;
export function isSwedishHolidayEve(input: DateInput): boolean;
export function getSwedishNamedDays(year: number): NamedDay[];
export function getSwedishPublicHolidays(year: number): NamedDay[];
export function getSwedishHolidayEves(year: number): NamedDay[];
export function getSwedishRedDays(year: number): string[];
export function getSwedishWorkFreeDays(year: number): string[];
export function getSwedishCalendar(year: number): DayInfo[];
export function getNextHoliday(input: DateInput): string;

export function getPreviousHoliday(input: DateInput): string;
export function getDaysUntilNextHoliday(input: DateInput): number;
export function getHolidaysBetween(start: DateInput, end: DateInput): NamedDay[];
export function getSwedishMonth(year: number, month: number): DayInfo[];
export function getSwedishWeek(isoWeek: number, isoWeekYear: number): DayInfo[];
export function getEasterSunday(year: number): string;
export function getMidsummerDay(year: number): string;
export function getAllSaintsDay(year: number): string;
type ExactOptions<T extends BusinessDayOptions> = T &
    Record<Exclude<keyof T, keyof BusinessDayOptions>, never>;
export interface BusinessCalendar {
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
    options?: ExactOptions<T>
): BusinessCalendar;
/** Check whether the date is a working day. */
export function isSwedishBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: ExactOptions<T>
): boolean;
/** First working date strictly after input. */
export function getNextBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: ExactOptions<T>
): string;
/** Last working date strictly before input. */
export function getPreviousBusinessDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: ExactOptions<T>
): string;
/** Shift by a signed number of working days. Zero preserves input. */
export function addBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    amount: number,
    options?: ExactOptions<T>
): string;
/** Signed count including the earlier date and excluding the later date. */
export function countBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    start: DateInput,
    end: DateInput,
    options?: ExactOptions<T>
): number;
/** List single working days between days off. */
export function getSwedishBridgeDays<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    options?: ExactOptions<T>
): string[];
/** List working dates from start inclusive to end exclusive. */
export function getBusinessDays<T extends BusinessDayOptions = BusinessDayOptions>(
    start: DateInput,
    end: DateInput,
    options?: ExactOptions<T>
): string[];
/** Count working days in a month (1–12). */
export function getBusinessDaysInMonth<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    month: number,
    options?: ExactOptions<T>
): number;
/** Last working date in the month, or null if none. */
export function getLastBusinessDayOfMonth<T extends BusinessDayOptions = BusinessDayOptions>(
    year: number,
    month: number,
    options?: ExactOptions<T>
): string | null;
/** Check whether one working day falls between two days off. */
export function isSwedishBridgeDay<T extends BusinessDayOptions = BusinessDayOptions>(
    input: DateInput,
    options?: ExactOptions<T>
): boolean;
