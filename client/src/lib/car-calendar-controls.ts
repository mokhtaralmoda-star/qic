import { captureForPath } from "./original-flow-pages";

export type CarCalendarLocale = "ar" | "en";

export type CarCalendarControlsContext = {
  locale: CarCalendarLocale;
  onNotice?: (text: string) => void;
  navigate?: (path: string) => void;
};

const installedRoots = new WeakMap<HTMLElement, () => void>();
const DAY_MS = 86_400_000;
const SOURCE_MAX_DAYS = 30;

const COPY = {
  en: "This public static preview keeps the policy date in local DOM memory only; no policy, quote, or service request was sent.",
  ar: "تحتفظ هذه المعاينة العامة بتاريخ الوثيقة في ذاكرة DOM المحلية فقط؛ لم يُرسل أي طلب لوثيقة أو عرض سعر أو خدمة.",
} as const;

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function addDays(value: Date, days: number): Date {
  return new Date(
    value.getFullYear(),
    value.getMonth(),
    value.getDate() + days
  );
}

function isoDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIso(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
    ? parsed
    : null;
}

function formatDate(value: Date): string {
  return `${String(value.getDate()).padStart(2, "0")}/${String(value.getMonth() + 1).padStart(2, "0")}/${value.getFullYear()}`;
}

function monthStart(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function monthEnd(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0);
}

function sameDay(left: Date, right: Date): boolean {
  return isoDate(left) === isoDate(right);
}

function inBounds(value: Date, min: Date, max: Date): boolean {
  return value.getTime() >= min.getTime() && value.getTime() <= max.getTime();
}

function monthContains(value: Date, min: Date, max: Date): boolean {
  return (
    monthEnd(value).getTime() >= min.getTime() &&
    monthStart(value).getTime() <= max.getTime()
  );
}

function monthLabel(value: Date, locale: CarCalendarLocale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA" : "en-US", {
    month: "long",
    year: "numeric",
  }).format(value);
}

function weekdayLabel(index: number, locale: CarCalendarLocale): string {
  const sample = new Date(2024, 0, 7 + index);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA" : "en-US", {
    weekday: "short",
  }).format(sample);
}

function icon(direction: "left" | "right"): string {
  const path =
    direction === "left"
      ? "M14.707 5.293a1 1 0 0 1 0 1.414L9.414 12l5.293 5.293a1 1 0 0 1-1.414 1.414l-6-6a1 1 0 0 1 0-1.414l6-6a1 1 0 0 1 1.414 0Z"
      : "M9.293 5.293a1 1 0 0 0 0 1.414L14.586 12l-5.293 5.293a1 1 0 0 0 1.414 1.414l6-6a1 1 0 0 0 0-1.414l-6-6a1 1 0 0 0-1.414 0Z";
  return `<svg aria-hidden="true" class="dp__icon" fill="currentColor" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`;
}

function mainFor(root: HTMLElement): HTMLElement | null {
  return root.matches(
    'main[data-original-flow-product="car"][data-product-id="car-flow-policy-date"]'
  )
    ? root
    : root.querySelector<HTMLElement>(
        'main[data-original-flow-product="car"][data-product-id="car-flow-policy-date"]'
      );
}

function buildCalendarBody(
  body: HTMLElement,
  cursor: Date,
  selected: Date,
  min: Date,
  max: Date,
  locale: CarCalendarLocale
): void {
  const first = monthStart(cursor);
  const firstCell = addDays(first, -first.getDay());
  const previousMonth = new Date(
    cursor.getFullYear(),
    cursor.getMonth() - 1,
    1
  );
  const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  const canPrevious = monthContains(previousMonth, min, max);
  const canNext = monthContains(nextMonth, min, max);

  body.className = `dp__menu_inner ds-base-calendar-menu ds-base-calendar-menu-inline${locale === "ar" ? " ds-base-calendar--rtl" : ""}`;
  body.setAttribute("data-local-calendar-body", "true");
  body.setAttribute("data-calendar-min", isoDate(min));
  body.setAttribute("data-calendar-max", isoDate(max));
  body.setAttribute("role", "grid");
  body.replaceChildren();

  const header = document.createElement("div");
  header.className = "dp--header-wrap";
  const headerInner = document.createElement("div");
  headerInner.className = "dp__month_year_wrap";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "dp__btn dp--arrow-btn-nav";
  previous.dataset.dpElement = "action-prev";
  previous.dataset.localCalendarNav = "previous";
  previous.disabled = !canPrevious;
  previous.setAttribute(
    "aria-label",
    locale === "ar" ? "الشهر السابق" : "Previous month"
  );
  previous.innerHTML = icon(locale === "ar" ? "right" : "left");

  const month = document.createElement("button");
  month.type = "button";
  month.className = "dp__btn dp__month_year_select";
  month.dataset.dpElement = "overlay-month-0";
  month.dataset.testId = "month-toggle-overlay-0";
  month.disabled = true;
  month.setAttribute("aria-label", monthLabel(cursor, locale));
  month.textContent = monthLabel(cursor, locale);

  const next = document.createElement("button");
  next.type = "button";
  next.className = "dp__btn dp--arrow-btn-nav";
  next.dataset.dpElement = "action-next";
  next.dataset.localCalendarNav = "next";
  next.disabled = !canNext;
  next.setAttribute(
    "aria-label",
    locale === "ar" ? "الشهر التالي" : "Next month"
  );
  next.innerHTML = icon(locale === "ar" ? "left" : "right");

  headerInner.append(previous, month, next);
  header.append(headerInner);
  body.append(header);

  const weekHeader = document.createElement("div");
  weekHeader.className = "dp__calendar_header";
  weekHeader.setAttribute("role", "row");
  for (let index = 0; index < 7; index += 1) {
    const cell = document.createElement("div");
    cell.className = "dp__calendar_header_item";
    cell.dataset.testId = "calendar-header";
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", weekdayLabel(index, locale));
    cell.textContent = weekdayLabel(index, locale);
    weekHeader.append(cell);
  }
  body.append(weekHeader);

  const separator = document.createElement("div");
  separator.className = "dp__calendar_header_separator";
  body.append(separator);

  const calendar = document.createElement("div");
  calendar.className = "dp__calendar";
  calendar.setAttribute("role", "rowgroup");
  for (let row = 0; row < 6; row += 1) {
    const week = document.createElement("div");
    week.className = "dp__calendar_row";
    week.setAttribute("role", "row");
    for (let column = 0; column < 7; column += 1) {
      const value = addDays(firstCell, row * 7 + column);
      const currentMonth =
        value.getMonth() === cursor.getMonth() &&
        value.getFullYear() === cursor.getFullYear();
      const allowed = currentMonth && inBounds(value, min, max);
      const selectedDay = sameDay(value, selected);
      const item = document.createElement("div");
      item.className = "dp__calendar_item";
      item.dataset.localDate = isoDate(value);
      item.dataset.testId = `day-${isoDate(value)}`;
      item.id = `day-${isoDate(value)}`;
      item.setAttribute("role", "gridcell");
      item.setAttribute("aria-label", formatDate(value));
      item.setAttribute("aria-disabled", allowed ? "false" : "true");
      item.setAttribute("tabindex", allowed ? "0" : "-1");
      if (selectedDay && allowed) item.setAttribute("aria-selected", "true");
      const inner = document.createElement("div");
      const classes = ["dp__cell_inner"];
      if (!currentMonth) classes.push("dp__cell_offset");
      if (!allowed) classes.push("dp__cell_disabled");
      if (selectedDay && allowed) classes.push("dp__active_date");
      inner.className = classes.join(" ");
      inner.textContent = String(value.getDate());
      item.append(inner);
      week.append(item);
    }
    calendar.append(week);
  }
  body.append(calendar);
}

/**
 * Local-only CalendarQC-compatible rendering for the public new-policy default branch.
 * It computes today..today+30 days in DOM memory and never persists or submits the date.
 */
export function installCarCalendarControls(
  root: HTMLElement,
  context: CarCalendarControlsContext
): () => void {
  installedRoots.get(root)?.();
  const main = mainFor(root);
  if (!main) return () => {};
  const calendar = main.querySelector<HTMLElement>(
    '[data-test="calendar-datepicker"]'
  );
  const body = main.querySelector<HTMLElement>(
    "[data-local-calendar-body], .dp__menu_inner"
  );
  const input = main.querySelector<HTMLInputElement>(
    'input[name="policyStartDate"]'
  );
  const proceed = main.querySelector<HTMLButtonElement>(
    '[data-local-action="runtime-submit"]'
  );
  const description = main.querySelector<HTMLElement>(
    '[data-source-conditional="new-policy-end-date"]'
  );
  if (!calendar || !body || !input || !proceed) return () => {};

  const min = startOfDay(new Date());
  const max = addDays(min, SOURCE_MAX_DAYS);
  let selected: Date = parseIso(input.value) ?? min;
  if (!inBounds(selected, min, max)) selected = min;
  let cursor = monthStart(selected);

  const render = () => {
    buildCalendarBody(body, cursor, selected, min, max, context.locale);
    input.value = isoDate(selected);
    input.dataset.localOnly = "true";
    input.setAttribute("aria-disabled", "true");
    input.title =
      context.locale === "ar"
        ? "تاريخ محلي للمعاينة فقط"
        : "Local preview date only";
    const end = new Date(
      selected.getFullYear() + 1,
      selected.getMonth(),
      selected.getDate() - 1
    );
    if (description) {
      description.hidden = false;
      description.dataset.localComputed = "new-policy-default";
      description.textContent =
        context.locale === "ar"
          ? `ستكون وثيقة التأمين الجديدة صالحة حتى ${formatDate(end)}`
          : `The new policy will be valid until ${formatDate(end)}`;
    }
    proceed.disabled = false;
    proceed.classList.remove("ds-base-button--disabled");
    proceed.removeAttribute("aria-disabled");
    proceed.dataset.localOnly = "true";
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;
    const navigation = target.closest<HTMLElement>("[data-local-calendar-nav]");
    if (navigation) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const delta = navigation.dataset.localCalendarNav === "next" ? 1 : -1;
      const candidate = new Date(
        cursor.getFullYear(),
        cursor.getMonth() + delta,
        1
      );
      if (monthContains(candidate, min, max)) {
        cursor = candidate;
        render();
      }
      return;
    }
    const day = target.closest<HTMLElement>("[data-local-date]");
    if (day && main.contains(day)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const value = parseIso(day.dataset.localDate ?? null);
      if (value && inBounds(value, min, max)) {
        selected = value;
        cursor = monthStart(value);
        render();
      }
      return;
    }
    if (target.closest('[data-local-action="runtime-submit"]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.onNotice?.(COPY[context.locale]);
      const path = `/${context.locale}/car-insurance/flow/quote`;
      const capture = captureForPath(path);
      if (
        capture?.productId === "car" &&
        capture.provenance === "public-template"
      ) {
        context.navigate?.(path);
      }
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const day = target.closest<HTMLElement>("[data-local-date]");
    if (!day || !main.contains(day)) return;
    if (!["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    day.click();
  };

  render();
  main.addEventListener("click", onClick, true);
  main.addEventListener("keydown", onKeyDown, true);
  const cleanup = () => {
    main.removeEventListener("click", onClick, true);
    main.removeEventListener("keydown", onKeyDown, true);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
