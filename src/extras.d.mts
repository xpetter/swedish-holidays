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

type AnnualData = Readonly<Record<`${number}-${number}`, JSONValue>>;
export interface CalendarPlugin {
    $schema?: string;
    annual?: AnnualData;
    dates?: Readonly<Record<`${number}-${number}-${number}`, JSONValue>>;
    since?: Readonly<Record<number, AnnualData>>;
    years?: Readonly<Record<number, JSONValue>>;
}

type PluginURL = typeof globalThis extends { URL: { prototype: infer U } } ? U : never;
type PluginSource =
    'namedays' | 'flagdays' | Readonly<Record<string, string | PluginURL | CalendarPlugin>>;
export interface LoadCalendarOptions extends BusinessDayOptions {
    plugins?: PluginSource | readonly PluginSource[];
}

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

export function loadSwedishCalendar<T extends LoadCalendarOptions | undefined>(
    options: T
): Promise<CalendarWithExtras<T extends undefined ? LocaleOptions : T & LocaleOptions>>;
export function loadSwedishCalendar(options?: LoadCalendarOptions): Promise<CalendarWithExtras>;
