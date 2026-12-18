import type {
    BusinessCalendar,
    BusinessDayOptions,
    DateInput,
    DayResult,
    EffectiveLocale,
    LocaleOptions
} from './swedish-calendar.js';

export type JSONValue =
    null | boolean | number | string | readonly JSONValue[] | { readonly [key: string]: JSONValue };

// The loader checks month lengths, year limits and leap years.
type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type Single = `0${Exclude<Digit, 0>}`;
type Month = Single | '10' | '11' | '12';
type Day = Single | `${1 | 2}${Digit}` | '30' | '31';
type MonthDay = `${Month}-${Day}`;
type FullDate = `${number}-${MonthDay}`;
type AnnualData = Readonly<Partial<Record<MonthDay, JSONValue>>>;
interface Tables {
    annual?: AnnualData;
    dates?: Readonly<Record<FullDate, JSONValue>>;
    since?: Readonly<Record<number, AnnualData>>;
    years?: Readonly<Record<number, JSONValue>>;
}
export type CalendarPlugin = Tables & { $schema?: string } & {
        [K in keyof Tables]-?: Required<Pick<Tables, K>>;
    }[keyof Tables];

type PluginURL = typeof globalThis extends { URL: { prototype: infer U } } ? U : never;
type PluginMap = Readonly<Record<string, string | PluginURL | CalendarPlugin>> & {
    namedays?: never;
    flagdays?: never;
    prototype?: never;
};
type PluginSource = 'namedays' | 'flagdays' | PluginMap;
export interface LoadCalendarOptions extends BusinessDayOptions {
    plugins?: PluginSource | readonly PluginSource[];
}

// Generic options accept schedule metadata. Check the keys of inline tables separately.
type KnownKeys<T, K extends PropertyKey> = string extends keyof T
    ? unknown
    : Record<Exclude<keyof T, K>, never>;
type YearKeys<T> = KnownKeys<T, number | `${number}`>;
type CheckedTable<T, K> = K extends 'annual'
    ? KnownKeys<T, MonthDay>
    : K extends 'dates'
      ? KnownKeys<T, FullDate>
      : K extends 'years'
        ? YearKeys<T>
        : K extends 'since'
          ? YearKeys<T> & { [Y in keyof T]: KnownKeys<T[Y], MonthDay> }
          : K extends '$schema'
            ? unknown
            : never;
type CheckedData<T> = T extends PluginURL
    ? unknown
    : T extends object
      ? { [K in keyof T]: CheckedTable<T[K], K> }
      : unknown;
type Reserved =
    | keyof Object
    | '__proto__'
    | '__defineGetter__'
    | '__defineSetter__'
    | '__lookupGetter__'
    | '__lookupSetter__';
type CheckedSource<S> = S extends readonly unknown[]
    ? { [I in keyof S]: CheckedSource<S[I]> }
    : S extends object
      ? keyof S extends never
          ? never
          : { [Id in keyof S]: Id extends Reserved ? never : CheckedData<S[Id]> }
      : unknown;
type CheckedOptions<T> = T &
    (T extends { plugins: infer P } ? { plugins: CheckedSource<P> } : unknown);

export interface DayExtras {
    readonly flagdays?: readonly string[];
    readonly namedays?: readonly string[];
    readonly [id: string]: JSONValue | undefined;
}

type ExtraDay<O> = DayResult<O> & { readonly extra: DayExtras };
type Result<O, Many> = Many extends true ? ExtraDay<O>[] : ExtraDay<O>;
interface DayQuery<D, Args extends unknown[], Many = false> {
    <O extends LocaleOptions | undefined>(
        ...args: [...Args, options: O]
    ): Result<EffectiveLocale<D, O>, Many>;
    (...args: Args): Result<D, Many>;
    (...args: [...Args, options?: LocaleOptions]): Result<D, Many>;
}

export interface CalendarWithExtras<
    D extends LocaleOptions = LocaleOptions
> extends BusinessCalendar<D> {
    getSwedishDayInfo: DayQuery<D, [input: DateInput]>;
    getSwedishDayInfoByIsoWeek: DayQuery<D, [week: number, weekday: number, year: number]>;
    getSwedishCalendar: DayQuery<D, [year: number], true>;
    getSwedishMonth: DayQuery<D, [year: number, month: number], true>;
    getSwedishWeek: DayQuery<D, [isoWeek: number, isoWeekYear: number], true>;
    getYearExtras(year: number): Readonly<Record<string, JSONValue | undefined>>;
}

export function loadSwedishCalendar<const T extends LoadCalendarOptions | undefined>(
    options: CheckedOptions<T>
): Promise<CalendarWithExtras<T extends undefined ? LocaleOptions : T & LocaleOptions>>;
export function loadSwedishCalendar<const T extends LoadCalendarOptions | undefined>(
    options?: CheckedOptions<T>
): Promise<CalendarWithExtras>;
