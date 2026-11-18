# QIC motor-qatar-car public SPA discovery

This is an unofficial, static-only map of the public QIC motor SPA. It is intended to let a renderer rebuild UI templates with an explicit unofficial badge. It does **not** implement QIC quoting, OTP, payment, policy issuance, or backend services.

## Source and method

The supplied public phone URL was fetched with an anonymous HTTP `GET` only:

- Source URL: <https://qic.online/ar/car-insurance/flow/phone>
- Cached HTML: `/home/ubuntu/qichome/reference/motor-public/phone-source.html`
- Motor asset root: <https://static.qic.online/apps/motor-qatar-car/b8c06208/assets/>
- Cached assets: `/home/ubuntu/qichome/reference/motor-public/assets/`

The live HTML explicitly links `polyfills-H7Qe_MW3.js` at line 4, `index-X2LgJmRT.js` at line 51, and `index-CZMg_Ye4.css` at line 52. Its body contains only `<div id="app"></div>` at line 64, so later screens are not server-rendered in this capture. No browser was used, no bundle was executed, and no API/backend/auth/OTP/reCAPTCHA/payment request was made.

The existing sanitized captures remain useful public UI evidence:

- `/home/ubuntu/qichome/reference/flow-captures/car/car/02-ar-phone-gate.html`: Arabic phone gate with `رقم الجوال`, `متابعة`, protected-data reminder, and the same phone/base CSS filenames.
- `/home/ubuntu/qichome/reference/flow-captures/car/car/04-en-phone-gate.html`: English phone gate with `Mobile number`, `Continue`, protected-data reminder, and the same phone/base CSS filenames.

This motor app is separate from the Nuxt app in `/home/ubuntu/qichome/reference/public-app/discovery.json`; the Nuxt discovery was not repeated.

## Ordered router templates

The common motor router in `index-X2LgJmRT.js` defines the following path values and route components. The route component imports and their CSS dependency URLs are recorded in `discovery.json`.

1. `phone` → `PhonePage-CbQP5mpN.js` / `PhonePage-TKfC1KvK.css`. Static keys: `car.phone.title`, `qic.data-reminder`. The supplied captures show the English and Arabic heading/button copies.
2. `plate-qid` → `PlateQidPage-TY6Q3doD.js` / `CarLoader-CVmN8WGu.css`, `PlateNumberInput-DYKgcNta.css`, `PlateQidPage-CF1_KCfD.css`. Static keys include `car.confirm_car_popup.header`, `qic.no`, and `qic.yes`. The flow order marks this step skippable when `isPrefillExperiment` is false.
3. `chassis-number` → `VinPage-CejOeLfA.js` / `QuestionButton-0Oy6GGeD.css`, `PlateNumberInput-2axXN7u_.css`, `VinPage-BPdhiPFs.css`. Keys expose chassis/VIN entry, Istimara upload/OCR guidance, model year, seats, cylinders, first-registration year, QID/company ID, continue, and an `or` branch.
4. `car-details` → `CarDetailsPage-CYU9eYiF.js` plus `CarDetailsForm-fPF8sU_s.js` / `CarDetailsPage-DdTm-NWu.css`, `CarDetailsForm-DoTxXydH.css`. Keys expose make, model, model year, seats, cylinders, search, and continue. Option values are runtime-loaded. This page can be forward-skipped when `isCarDetailsFulfilled` is true.
5. `more-details` → `MoreDetailsPage-xQhV-N1c.js` / `BaseAlert-BJnyBLuT.css`, `CarIcon-CgSpAF1n.css`, `CarInfoTile-CYIExH0E.css`, `MoreDetailsPage-DHI3RO2w.css`. Keys expose vehicle type, vehicle shape, vehicle usage, first year, owner QID/company, date of birth, promo code, contact-branch fallback, continue, and contact us. Hardcoded literals include `Promo code applied` and `تم تطبيق رمز العرض`.
6. `plans` → `TariffsPage-DYJzr5oW.js` / `TariffsPage-CCGHo4Jg.css`. Keys expose compare plans, comprehensive, TPL, TPL+, car value, available add-ons, installments, monthly/one-time payment, and contact-us-for-price. Hardcoded literals include `Comprehensive lite`, `Car value is required to get quotes`, `No quotes found.`, `Can't get plans for new car value`, `New details and car value saved`, and `Switch to TPL + Own Damage`. Prices, offers, plan availability, and car-value results are runtime-only.
7. `select-insurance-plan` → `SelectDeductiblePage-BadJT76G.js` / `SelectDeductiblePage-Cohfol00.css`. Keys expose insurance-plan title, policy price, fixed price, deductible, and deductible description. This step can be skipped when `shouldSkipDeductible` is true.
8. `plate-number` → `PlateNumberPage-DIGGcyvr.js` plus `PlateNumberInput-Do_BXZgI.js` / `PlateNumberInput-2axXN7u_.css`. Keys expose plate number, plate type, search, continue, an `or` branch, and `car.plate.donthave`.
9. `insured-info` → `InsuredInfoPage-DWsxVlVn.js` plus `EmailInput.vue_vue_type_script_setup_true_lang-DYZ3K0Kb.js` / `EmailInput-NvnZFBqy.css`, `InsuredInfoPage-DfSGAOiO.css`. Keys and bindings expose company name, email, phone, full name, user/QID identifier, VIN/civil-ID summary, and civil-ID expiry-date UI. Prefilled values and validation outcomes are runtime-only.
10. `policy-date` → `PolicyDatePage-BTK5BgTr.js` / `PolicyDatePage-BtMaF2ic.css`, with public date helpers `InputDateQC.vue_vue_type_style_index_0_lang-CUG0X1EM-OY4Zr9Aa.js` and `CalendarQC-BaGBRAOx-Cb2bcZ0r.js`. Keys expose policy start date and old/new policy-end-date guidance.
11. `quote` → `QuotePage-SUhVHAWe.js` / `TplPlusUpsell-CMjNE90h.css`, `QuotePage-DRMTX6FH.css`. Keys expose quote title/subtitle, add-ons, cyber-security add-on, quote car summary, promo, payment methods, monthly/total price, deductible, terms, SSL reminder, and buy/pay CTA. `Google Pay` and `Qatar Insurance Company` appear as hardcoded literals. Amounts, discounts, payment methods, and policy creation are runtime-only.
12. `active-renewable-policy-found` → `ActiveRenewablePolicyFoundPage-BlqHkC0C.js` / `ActiveRenewablePolicyFoundPage-CYeF7VaG.css`. Static keys expose policy number, insurance period, and renew CTA; actual values are runtime-only.
13. `upcoming-policy-found` → `UpcomingPolicyFoundPage-usBxomnM.js` / `UpcomingPolicyFoundPage-BUQJhLVn.css`. Static keys expose policy number, insurance period, contact-us/landing CTAs; actual values are runtime-only.
14. `insurance-result` → `InsuranceResultPage-DwpYXvdi.js` / `InsuranceResultPage-BBAqgTOd.css`. Keys expose receipt/download, QR/app handoff, bonus/coins section, cyber add-on success CTA, and manage-policy app banners. Policy ID, receipt/document URL, QR payload, earned bonuses, and final policy content are runtime-only.

The entry also has an explicit `newInsuranceOrder`: `phone → plate-qid → chassis-number → car-details → more-details → plans → select-insurance-plan → plate-number → insured-info → policy-date → quote → upcoming-policy-found → active-renewable-policy-found → insurance-result`. The Vue router child list puts the two policy-found exception routes in the opposite order (`active` then `upcoming`). Both observations are preserved in `discovery.json`; the actual branch is runtime-controlled.

## What is known vs unavailable

Known from public static code: the route/path names, route component filenames, Vite CSS dependency filenames, shared flow-card/header/progress/footer shell, LTR/RTL styling, translation keys, hardcoded copy listed above, and the concepts/field bindings for vehicle, ownership, quote, add-ons, and result templates.

Unavailable without prohibited runtime/service access: localized values for most translation keys, live option lists, prefill and validation state, vehicle/car-value results, plan/add-on availability, quote totals/discounts, payment methods, OTP/reCAPTCHA state, policy numbers, receipt/QR payloads, final documents, and policy creation. Do not claim runtime quotes or a full service implementation from this map.

The cached traversal contains 30 non-polyfill JS files, staying within the requested ceiling. The HTML-explicit polyfill is cached separately, and 28 CSS files are cached, including the global base stylesheet and route/shared styles. No unreferenced filename was guessed, and no imported bundle was executed.
