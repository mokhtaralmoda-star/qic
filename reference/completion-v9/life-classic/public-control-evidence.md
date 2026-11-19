## Public QIC DOB datepicker evidence (no date selected, no quote clicked, no data entered)

Inspected `https://qic.online/ar/life-classic` and `https://qic.online/en/life-classic`. Only the DOB field/calendar icon and month/year overlays were activated; the phone input was merely focused empty to read its public mask. No date cell, plan, quote, submit, storage, URL, or network API was touched.

### Rendered popup / calendar structure

The popup is Vue Datepicker-style markup:

```html
<div tabindex="0" role="dialog"
     class="dp__menu dp__menu_index ds-base-calendar-menu dp__theme_light"
     style="--dp-arrow-left: 50%;">
  <div class="dp__arrow_top"></div>
  <div style="--dp-menu-width: 318px;">
    <div class="dp__instance_calendar" role="document">
      <div class="dp__menu_inner">
        <div class="dp--header-wrap">
          <div class="dp__month_year_wrap">
            <button type="button" data-dp-element="action-prev"
              class="dp__btn dp--arrow-btn-nav" tabindex="0"
              aria-label="Previous month"></button>
            <div class="dp__month_year_wrap">
              <button type="button" data-dp-element="overlay-month"
                class="dp__btn dp__month_year_select"
                data-test-id="month-toggle-overlay-0">January|يناير</button>
              <button type="button" data-dp-element="overlay-year"
                class="dp__btn dp__month_year_select"
                data-test-id="year-toggle-overlay-0">1991</button>
            </div>
            <button type="button" data-dp-element="action-next"
              class="dp__btn dp--arrow-btn-nav" tabindex="0"
              aria-label="Next month"></button>
          </div>
        </div>
        <div class="dp__calendar">
          <div role="grid">
            <div class="dp__calendar_header" role="row">
              <div class="dp__calendar_header_item" role="gridcell"
                   data-test-id="calendar-header">Sun|الأحد</div>
              <!-- seven header cells, then Mon|الإثنين ... Sat|السبت -->
            </div>
            <div class="dp__calendar_header_separator"></div>
            <div class="dp__calendar" role="rowgroup">
              <div class="dp__calendar_row" role="row">
                <div id="dp-1990-12-30" role="gridcell"
                     class="dp__calendar_item"><div class="dp__cell_inner"></div></div>
                <div id="dp-1990-12-31" role="gridcell"
                     class="dp__calendar_item"><div class="dp__cell_inner"></div></div>
                <div id="dp-1991-01-01" role="gridcell" tabindex="0"
                     class="dp__calendar_item">
                  <div class="dp__cell_inner dp__pointer dp--past dp__date_hover">
                    <span class="ds-base-calendar-menu-day text-regular">1</span>
                  </div>
                </div>
                <!-- actual month days use the same cell template; five rows total,
                     ending with dp-1991-02-09 as a blank trailing cell -->
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

Arabic adds `dir="rtl"` on `div[data-test="InputDateQC"]` and the popup class is exactly `dp__menu dp__menu_index ds-base-calendar-menu  ds-base-calendar--rtl dp__theme_light` (double space before the RTL class). English has no RTL class/dir. The outer date component exposes `style="--calendar-width: 368px;"`; the menu inner width is `318px`. Popup dialog is `role=dialog`, `tabindex=0`; focus after opening was the popup `DIV` itself, not a selected date. The first actual day (`dp-1991-01-01`) has `tabindex="0"`; all in-month day cells have the same tabindex and `dp__cell_inner dp__pointer dp--past dp__date_hover`; leading/trailing out-of-month cells are blank `dp__cell_inner` with no tabindex.

### Locale and initial cursor

- Initial cursor is January 1991 in both routes; month/year buttons expose `January` / `1991` in English and `يناير` / `1991` in Arabic.
- English weekday order is exactly `Sun, Mon, Tue, Wed, Thu, Fri, Sat`.
- Arabic weekday order is exactly `الأحد، الإثنين، الثلاثاء، الأربعاء، الخميس، الجمعة، السبت` (Sunday-first, not Saturday-first).
- Navigation ARIA labels remain English: `Previous month`, `Next month`.
- Month/year button ARIA labels are `January-Open months overlay` / `1991-Open years overlay` (Arabic: `يناير-Open months overlay` / `1991-Open years overlay`).

### Month overlay

Exact classes: `div.dp__overlay.dp--overlay-absolute[role=dialog][aria-label="Month picker overlay"]`, `div.dp__overlay_container.dp__container_flex[role=grid]` with `style="--dp-overlay-height: 234px;"`, and four `dp__overlay_row dp__flex_row` rows, each `role=row`, with three `div.dp__overlay_col[role=gridcell][tabindex="0"]` children. The selected cell has `aria-selected="true"` and inner class `dp__overlay_cell_active dp__overlay_cell_pad`; others use `dp__overlay_cell dp__overlay_cell_pad`. Options are 12 in calendar order: English `January February March / April May June / July August September / October November December`; Arabic `يناير فبراير مارس / أبريل مايو يونيو / يوليو أغسطس سبتمبر / أكتوبر نوفمبر ديسمبر`. Overlay style is `height: 286px`. Return button: `button.dp__btn.dp__button.dp__overlay_action.dp__button_bottom[aria-label="Toggle overlay"]`, text `Back to calendar` (English) or `عودة إلى التقويم` (Arabic).

### Year overlay / bounds

Exact classes: `div.dp__overlay.dp--overlay-absolute[role=dialog][aria-label="Year picker overlay"]`, `div.dp__overlay_container.dp__container_block[role=grid]`, same `height: 286px` / `--dp-overlay-height: 234px`. The rendered year options are **1956 through 2008 inclusive** (53 cells), in 3-column row groups; 1991 is the only `aria-selected="true"` cell and uses `dp__overlay_cell_active dp__overlay_cell_pad`. Return control is the same overlay button localized as above. This is the actual public datepicker year range observed at the inspection time; it should not be approximated from the plan-card marketing text.

The linked public form chunk/source constants supplied by the parent corroborate: default cursor `new Date(1991, 0, 1)`, min bound expression `startOfDay(addDays(subYears(today, maxInsuredAge + 1), 1))`, max bound set to today’s year minus 18, and `allow-manual-input: true`; constants observed in that public chunk were `B=69`, `V=18`, `H=64`. Runtime DOM is the authoritative evidence above: 1956–2008 year overlay, January 1991 cursor.

### PhoneQC cross-check (public empty control only)

`div.ds-base-phone-input[data-test="PhoneQC"]` contains `input[data-test="PhoneQC-input"]` with `type="text"`, `inputmode="numeric"`, `autocomplete="off"`, placeholder `" "`, and class:

```text
ds-base-input__field ds-base-input__field--default text-medium
 ds-base-input__field--only-placeholder ds-base-input__field--is-ltr
```

The custom placeholder is 14 spans with class `ds-base-input__input-placeholder-letter ds-base-phone-input__code-4`: the first five characters are fixed `+974 ` and carry `ds-base-input__input-placeholder-letter--hidden`; the visible mask is `0000 0000` (four digits, space, four digits). On empty focus, the class and hidden/visible mask slots remain the same; no user digits were entered. The public initial display shows the fixed Qatar prefix `+974`.

The country flag is **not editable**: `div[data-test="PhoneQC-country-select"]` has class `ds-country-select ds-country-select--disabled ds-base-phone-input__country-select`; its flag is a plain `span.ds-country-select__flag > div.ds-country-flag`, not a button/link/select.

### Public stylesheet URLs captured

`https://portal.static.qic.online/13eb2dba/_qatarnuxt/AppHeader.dVPc0dV0.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/ContactsPopup.nCLg6v0w.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/PrivPolicyLink.BZJMXrpE.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/ErrorText.C0Pv4zTL.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/LifeClassicForm.DB6uhVPw.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/LandingBenefits.BfMNHKuS.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/AppFaqSection.DoY4rz6i.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/ButtonWhatsapp.C0ejYhrF.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/CustomerCare.DKFpR4Ik.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/LandingTarget.B9MczPv-.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/LandingFeedbackNew.ULTA5Yuf.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/life-classic.C2rU4c_9.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/LanguageSwitcher.Bje9iroA.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/QlmBadge.vuo51U7n.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/entry.DmM_Dwyu.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/PlansTable.UENVj40b.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/BasePopup.DqUKY5p4.css`
`https://portal.static.qic.online/13eb2dba/_qatarnuxt/AppFooter.h32c5tUX.css`

Full sanitized console snapshots (JSON; popup HTML stripped of scripts, inputs/values, src, and SVG markup) are saved at:
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-11-28_769.txt` (Arabic base popup)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-11-52_937.txt` (Arabic month overlay)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-12-13_233.txt` (Arabic year overlay)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-12-50_869.txt` (Arabic PhoneQC DOM)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-14-08_268.txt` (English base popup)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-14-47_726.txt` (English month overlay)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-15-18_251.txt` (English year overlay)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-15-50_202.txt` (English empty PhoneQC focus mask)
- `/home/ubuntu/console_outputs/exec_result_2026-11-19_22-15-39_950.txt` (English stylesheet URLs and sanitized control metadata)

No repository files were edited and nothing was committed or published.
