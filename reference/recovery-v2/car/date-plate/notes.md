# Car policy-date recovery

The public module is `PolicyDatePage-BTK5BgTr.js`; its CalendarQC dependency is `CalendarQC-BaGBRAOx-Cb2bcZ0r.js`. The source computes `minDate` as the current date unless an unavailable active-policy branch supplies an end date, computes `maxDate` as current date plus `30` days, and describes the new-policy end as the selected start date plus one year minus one day. The recovered screen uses only the source-supported new-policy default branch because active-policy state is absent.

The local controller is `client/src/lib/car-calendar-controls.ts`. Its public interface is:

```ts
installCarCalendarControls(
  root: HTMLElement,
  context: { locale: "ar" | "en"; onNotice?: (text: string) => void },
): () => void
```

It renders the current six-week body using the observed CalendarQC/DS classes: `dp--header-wrap`, `dp__month_year_wrap`, `dp--arrow-btn-nav`, `dp__month_year_select`, `dp__calendar_header`, `dp__calendar_header_item`, `dp__calendar`, `dp__calendar_row`, `dp__calendar_item`, and `dp__cell_inner`. Date selection, month navigation, locale labels, and the selected local input value remain in DOM memory. Continue is deliberately local-only and reports the boundary instead of calling the original policy-date service or advancing to quote/policy creation.

The policy-date header correction keeps the language nav inside `.flow-widget__header-top`, closes that wrapper once before `.progress`, and leaves `.progress` inside `.flow-widget__header`. No original bundle or router is executed.
