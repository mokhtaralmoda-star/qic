# School completion-v3 notes

## Outcome

A real runtime-integrated correction was made in the existing registered `client/src/lib/product-controls/school.ts` adapter. It now uses the checked-in public portal Arabic/English message values for generic school-flow controls, corrects the Arabic flow root metadata to `lang="ar" dir="rtl"`, localizes the existing Arabic personal-details template at mount time, and keeps every personal/contact/identity control disabled and empty. The inert Continue gate still reproduces only the captured empty validation state; it never submits, stores, looks up, or advances to a quote.

The registered Arabic about and personal-details HTML templates were corrected in place. No new landing/FAQ capture, completion HTML, CSS, route, quote, payment, or success state was created. The parent’s existing control mount receives the adapter correction automatically; the parent still needs to select these existing Arabic templates wherever its template chooser is responsible for the about/personal-details route.

## Source citations

- `reference/recovery-v2/school/manifest.json` and `reference/recovery-v2/school/notes.md` establish the prior boundary: the school landing/about/personal-details shells are the observed public sequence; source Arabic school-flow rendering was unavailable; the final quote/payment/success stages were not observable and must not be invented.
- `reference/source-flows/school/implementation.json:37-211` records the source field order and rules: education options Kindergarten/School/University, annual fee up to QAR 75,000, DD/MM/YYYY policy date with max `2030-12-31`, seven personal/school fields, Qatar phone prefix/shape, email, and optional marketing consent. It explicitly records `label_ar: null` for school-specific native fields and the captured phone error `Invalid format`.
- `reference/source-flows/school/implementation.json` transitions/rate evidence preserve the existing local behavior: `typeOfSchooling` values `01/02/03`, fee/date continuation, the three education branches, rate-table modal, allowlisted query keys, and no observable valid personal-details-to-quote route.
- `reference/recovery-v2/common/portal-messages-ar.json` exact keys used: `text.qic.go_back.button = "عودة"`, `text.life.confirm_and_pay.personal_details.title = "المعلومات الشخصية"`, `text.life.confirm_and_pay.contact_details.title = "بيانات التواصل"`, `text.landing.life.sequre_classic.phone_form.date_of_birth_text = "تاريخ الميلاد"`, `text.confirm_policy.qid.placeholder = "رقم البطاقة القطرية"`, `text.qic.common.email.placeholder = "البريد الإلكتروني"`, `text.qic.continue.button = "متابعة"`, and `text.qic.error.fill_field = "املأ الحقل"`.
- `reference/recovery-v2/common/portal-messages-en.json` corroborates the English values used for the same generic controls, including `Go back`, `Personal details`, `Contact details`, `Date of birth`, `QID number`, `Email`, `Continue`, and `Fill in the field`.
- The allowed cached `reference/public-app/discovery.json` registers public portal routes/assets (including education landing routes) but no school-fees flow component or downstream quote/payment module. The school-specific captured HTML/CSS is therefore the only safe school-flow source; no original bundle was executed.
- The modified templates remain script-free and form-action-free. No browser, source-app execution, network submission, storage/auth/token access, or full build was used.

## Exact changes

1. Added `SCHOOL_PORTAL_MESSAGES`, `schoolPortalMessages(locale)`, Arabic validation values, and `schoolValidationMessages(locale)` to `school.ts`. The map explicitly documents the portal message keys above.
2. Added locale-aware personal-details DOM localization for the existing registered structure: root `lang`/`dir`, back text, personal-details heading/progress, contact-details annotation, date-of-birth labels, QID label, email label, Continue, and existing empty-field errors. The exact captured phone error remains `Invalid format` because no exact Arabic portal key exists.
3. Changed personal-details control setup so every input/textarea/select remains disabled, empty, private-marked, and non-submitting. Only the inert gate is made clickable for local validation; the optional marketing-consent checkbox is not validated as required.
4. Changed validation to use the locale message map while preserving source field order and the distinct empty-phone error behavior.
5. Corrected the registered `ar-about.html` and `ar-personal-details.html` roots from English/LTR metadata to Arabic/RTL and embedded the exact portal-backed generic Arabic strings. School-only labels/options were not guessed.
6. Added focused regression assertions for the Arabic message map and locale validation selection in `school.test.ts`.

## Integration status

- **Runtime-integrated:** `installSchoolControls` changes in `client/src/lib/product-controls/school.ts`; this is already the registered school control entry point. Existing school quote behavior, the 12 observed rate cases, date bounds, source query allowlist, and back behavior remain in their existing adapter/control files.
- **Template selection still parent-owned:** the two corrected registered HTML files are ready for the existing Arabic about/personal-details template selection. No registry, App, page, router, or central integration file was changed.
- **No downstream completion:** no exact public school quote/payment module was available, so no completion route or fabricated price/customer state was added.

## Remaining blockers

- The source implementation marks every school-specific Arabic label as unavailable (`label_ar: null`), and no cached school component/chunk publishes Arabic options or school-only field labels. Those labels remain source English rather than being presented as invented official Arabic.
- The captured personal phone error is exactly `Invalid format`, but `portal-messages-ar.json` has no exact Arabic value for that phrase; it remains English to preserve source fidelity.
- The public evidence does not expose a safe valid personal-details → quote/payment/success module. Real parent/child names, dates, QID, school, phone, and email remain protected customer data and were not entered, submitted, or placed in URLs.
- No new completion files were necessary; manifest: `reference/completion-v3/school/manifest.json`.

## Checks

- `pnpm exec vitest run client/src/lib/product-controls/school.test.ts client/src/lib/school-quote-controls.test.ts` — 2 files passed, 37 tests passed.
- `pnpm exec tsc --noEmit --pretty false` — passed with no diagnostics.
- Static HTML audit — both modified Arabic templates are `lang=ar dir=rtl`, contain no `<script>`, `<iframe>`, or form action, and retain the existing source data attributes.
- No full build, browser, source-app execution, form submission, storage/auth access, or customer-data operation was performed.
