import type { AccidentsLocale } from "./accidents";
import type { AccidentsPlanPrice } from "./accidents-plans-data";

export type AccidentsQuoteContext = {
  readonly planPrice: AccidentsPlanPrice;
  readonly personCount: number;
  readonly startDate: Date;
  readonly periodYears: 1 | 2;
};

type QuoteSelection = {
  locale: AccidentsLocale;
  planPrice: AccidentsPlanPrice;
  personCount: number;
  startDate: Date | null;
  periodYears: 1 | 2;
};

// Non-personal local selections only, in this JavaScript realm's RAM. Never
// provider quote numbers, identities, contact details, URLs, storage or network.
let selection: QuoteSelection | null = null;

function current(locale: AccidentsLocale): QuoteSelection {
  if (!selection || selection.locale !== locale)
    selection = {
      locale,
      planPrice: 700,
      personCount: 1,
      startDate: null,
      periodYears: 1,
    };
  return selection;
}

export function clearAccidentsQuoteContext(): void {
  selection = null;
}

export function syncAccidentsQuoteRoute(route: string): void {
  const path = route.split(/[?#]/, 1)[0] ?? "";
  const match = path.match(
    /^\/(ar|en)\/personal-accident-insurance\/(?:user-name|user-dob|user-gender|user-nationality|user-id|members|user-startdate|user-contacts|payment-select-plan|quote)\/?$/
  );
  if (!match || (selection && selection.locale !== match[1]))
    clearAccidentsQuoteContext();
}

export function saveAccidentsQuotePlan(
  locale: AccidentsLocale,
  planPrice: AccidentsPlanPrice
): void {
  if (![200, 400, 700].includes(planPrice)) return;
  current(locale).planPrice = planPrice;
}

export function saveAccidentsQuotePeriod(
  locale: AccidentsLocale,
  startDate: Date,
  periodYears: 1 | 2
): void {
  if (!Number.isFinite(startDate.getTime()) || ![1, 2].includes(periodYears))
    return;
  const value = current(locale);
  value.startDate = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  );
  value.periodYears = periodYears;
}

export function saveAccidentsQuotePersonCount(
  locale: AccidentsLocale,
  personCount: number
): void {
  if (!Number.isSafeInteger(personCount) || personCount < 1) return;
  current(locale).personCount = personCount;
}

/** Detached snapshot; direct entry defaults contain no captured person's data. */
export function getAccidentsQuoteContext(
  locale: AccidentsLocale,
  now = new Date()
): AccidentsQuoteContext {
  const value = selection?.locale === locale ? selection : null;
  const startDate = value?.startDate ?? now;
  return {
    planPrice: value?.planPrice ?? 700,
    personCount: value?.personCount ?? 1,
    startDate: new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate()
    ),
    periodYears: value?.periodYears ?? 1,
  };
}
