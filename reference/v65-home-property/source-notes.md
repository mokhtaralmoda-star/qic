# v65 Home insurance property steps — source notes (2026-11-24)
User request 22:11: on /ar/home-insurance clicking «عرض السعر الخاص بك» (valid phone) must open the next page exactly like source
qic.online/ar/home-insurance/about-property; then (owner + Continue) qic.online/ar/home-insurance/owner-about-property.
Source app: SPA travel-home-flow
  JS  https://static.qic.online/apps/travel-home-flow/915a2e6c/assets/main-C5VBnbzP.js (local /tmp/home/main.js, pretty /tmp/home/main.pretty.js)
  CSS https://static.qic.online/apps/travel-home-flow/915a2e6c/assets/main-CiuML9Ji.css (copied here)
Routes: children AboutPolicyholder(about-policyholder, beforeEnter), AboutProperty(about-property, Qb data-v-f904b6b5),
  AboutOwnerProperty(owner-about-property, Aj data-v-c51f9fdd), YourCoverage(coverage), YourQuote ...
AboutProperty (Sj): fields role (cj radio cards owner/tenant, data-test role-options), address (Rn input max 190, data-test address-input,
  annotation p.form-el__annotation.text-small-regular " Example: Apartment 1, Building 2, Street 3, Zone 4, Doha "),
  cost (Rn numeric, label home.about_property.home_contents_value.placeholder, annotation ...annotation, data-test cost-input),
  policy date (lc CalendarQC, min today, max today+29, disableMonthYearSelect, position bottom, footer "صالح حتى <date+364>"; p below same text).
  All required. Continue N(): $touch -> if error scroll to first error; else store + api sendFormData(phone, policyDate,address,contentsValue)
  -> owner: push AboutOwnerProperty; tenant: YourCoverage. tenant cost > lE => overlimit popup (requestCallback). Local: NO API.
  owner: setOwnerContentsValue(se(U)) where t=[75e3,15e4,25e4,35e4,5e5], index of first >= U, +1 (else 6).
AboutOwnerProperty (Pj): If(title owner.property.screen_header, category owner, with back btn), address input wide (prefilled from store),
  div.building-value > span.value__title.heading-6 (owner.property.building.header) + span.value__subtitle.text-medium (annotation)
  + div.value__cards 6x RadioQC size medium variant card value 1..6 data-test building-selected-radio-N label owner.property.value_intervals.item_N
  + error Nc toast with-icon variant error subtitle qic.error.choose_value. Continue: validate, then requestCallback -> RequestReceived (local: none).
AR copy observed: معلومات عن العقار; هل أنت مالك العقار أم مستأجر؟; مالك/أرغب في حماية منزلي أو شقتي بالإضافة إلى المقتنيات الموجودة بالداخل;
  مستأجر/أرغب في حماية ممتلكاتي وأغراض المالك داخل العقار; المدينة والعنوان; قيمة محتويات المنزل بالريال القطري;
  الأثاث والمقتنيات الثمينة كالمجوهرات واللوحات والقطع الفنية وغيرها; تاريخ بداية تغطية التأمين; صالح حتى ‏23 نوفمبر 2027; متابعة;
  sidebar ما الذي تتم تغطيته؟ / التغطية صالحة لمدة عام / ...; footer هل تحتاج مساعدة؟ اتصل بنا. Progress: العقار, التغطية, عرض السعر.
Owner page (user screenshot): progress only «العقار»; «عودة» back; title معلومات عن العقار; address; كم تقدر قيمة المبنى فقط؟ / بدون حساب محتويات المنزل;
  cards: 1 – 75,000 ر.ق | 75,001 – 150,000 ر.ق | 150,001 – 250,000 ر.ق | 250,001 – 350,000 ر.ق | 350,001 – 500,000 ر.ق | أكثر من 500,000 ر.ق
Captures: /tmp/home/cap-*.json (DOM of #app per state), copied to this folder when done.

## Additional source facts (captured 2026-11-24 from qic.online, browser DOM + bundle main-C5VBnbzP.js)
- Page CSS = main-CiuML9Ji.css only (the single inline <style> is Intercom, ignored). body.rtl for AR, html lang ar/en.
- Masks: address eE = per-char /^[\u0600-\u06FFa-zA-Z0-9\s&\-.,']{0,200}$/ (max-length 190 on about-property; owner page no maxlength);
  cost u4 = digits only, postProcess thousands commas; wf(e) = +digits. lE (tenant overlimit) = 500000 -> overlimit popup (tenant only).
- Date: Ii(date, locale) date-fns: AR "\u200Fd MMMM yyyy" (ar months يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر),
  EN "d MMM yyyy" en-GB (Jan..Dec). min today, max today+29 (yk adds days). Valid-until = start + 364 days.
- Calendar: vue-datepicker inline in .dp__main second <div>; .dp__outer_menu_wrap.dp--menu-wrapper style "top: 66px; left: -114px; --calendar-width: 448px;"
  (left = (dpMainWidth-448)/2, top = input height + 10); .dp__menu.dp__menu_index.ds-base-calendar-menu  ds-base-calendar-menu-disable-month-year-select [ds-base-calendar--rtl] dp__theme_light style --dp-arrow-left:50%;
  header month wide name (AR نوفمبر / EN November) + year; weekdays AR الأحد..السبت, EN Sun..Sat; 6 rows; offset cells empty (no tabindex);
  past: aria-disabled + "dp__cell_inner dp__cell_disabled dp--past"; selected: aria-pressed=true "dp__cell_inner dp__pointer dp__active_date";
  allowed: "dp__cell_inner dp__pointer dp--future dp__date_hover"; footer .dp__action_extra > div[data-v-811abe13].ds-base-calendar__action-extra > div[data-v-f904b6b5].info-block__date-footer "صالح حتى ‏23 نوفمبر 2027"/"Valid until 23 Nov 2027".
  Open state: wrapper adds ds-base-input__wrapper--focus; input adds ds-base-input__field--placeholder + ds-base-input__field--focus.
- Errors: input wrapper +ds-base-input__wrapper--error, label +ds-base-input__label--error, after wrapper:
  <ul data-v-46e12a33="" data-v-567f602b="" class="ds-errors-list text-small-regular"><li data-v-46e12a33="" class="ds-errors-list__item" data-test="ErrorsListItem">املأ الخانة|Fill in the field</li></ul>
  Role: both labels +ds-base-radio-button--error and alert (data-v-6a675654) after .property__list: AR «للمتابعة، حدد ما إذا كنت مالكاً أو مستأجراً» EN «Choose your ownership type to continue».
  Owner building: alert (data-v-c51f9fdd) after .value__cards: AR «اختر القيمة» EN «Choose the value»; cards do NOT get --error.
  Alert icon svg: viewBox 0 0 24 24, path fill #C11414 (warning circle) — stored in cap files / home-property.ts.
- Selected radio: label +ds-base-radio-button--checked, input checked.
- EN owner labels: 1–75,000 | 75,001–150,000 | 150,001–250,000 | 250,001–350,000 | 350,001–500,000 | above 500,000 ; title "What's your building's value in QAR?" / "Without home contents"; back "Back".
- Owner Continue (valid) -> requestCallback -> RequestReceived (network; local: notice only). Tenant Continue -> YourCoverage (not captured locally).
