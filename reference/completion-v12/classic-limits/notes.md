# Classic limits source evidence

This handoff is for the static, source-backed page markup and CSS only. No QIC JavaScript was executed and no browser/shared screenshot was read.

## Public source files fetched as inert text

All URLs use the public build base `https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/`.

- [InsuranceLimits-CSUzF4AW.js](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/InsuranceLimits-CSUzF4AW.js) — source component for `InsuranceLimits`, `PolicyLimitCards`, and `PolicyLimitDescription`; local copy SHA-256 `0af53a285b32eb223076fecb10fc37820aedc32892ef15eedc001fafad7d232a`.
- [InsuranceLimits-CEyi5tkN.css](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/InsuranceLimits-CEyi5tkN.css) — component selectors and responsive rules; local copy SHA-256 `bda9b61a44d21c8e56c98fb82793ee1b24d8f672711a9dbf365be778029e51db`.
- [RadioQC.vue_vue_type_style_index_0_lang-bn9fralF-DYBrx_5J.js](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/RadioQC.vue_vue_type_style_index_0_lang-bn9fralF-DYBrx_5J.js) — exact RadioQC DOM classes; local copy SHA-256 `f850ab47c98513477ee40bd4aa13509726d5b8732cf8db328e9e237bb920e66e`.
- [BadgeQC-CzW04rW5.js](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/BadgeQC-CzW04rW5.js) — exact badge class contract; local copy SHA-256 `91d1d9a22c9bd11259afcda022381f6854d68605a02922e7506d851b343dc487`.
- [MainFlow-CdK9kNaH.js](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/MainFlow-CdK9kNaH.js) — progress-step mapping and shared action/back layout inputs; local copy SHA-256 `83d4dfa9678e4cce49d4a8b73cda30f1b430b0e44e9c235bb5426429ca270cc4`.
- [index-BgGe1-Z2.js](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/index-BgGe1-Z2.js) — embedded Arabic/English translation strings; local copy SHA-256 `52cec77b0daedfc5f4d7e4b98dcce617a46b83a973cc30b0465b91ab2c868403`.
- [index-DNgGGOak.css](https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/index-DNgGGOak.css) — shared RadioQC/BadgeQC styling tokens; local copy SHA-256 `b7509d355635c1667d8f4f64812ba214b5a85cba09c9b8ed4b634d84de0cf339`.

The same files are preserved under this directory for review:
`reference/completion-v12/classic-limits/`.

## Exact source DOM contract used

`InsuranceLimits-CEyi5tkN.css` defines:

- `.policy-limit-card`
- `.policy-limit-card__headers`
- `.policy-limit-card__col.policy-limit-card__col--limit`
- `.policy-limit-card__col.policy-limit-card__col--price`
- `.policy-limit-card__list`
- `.policy-limit-card__radio-card`
- `.policy-limit-card__item`
- `.policy-limit-card__content`
- `.policy-limit-card__header`
- `.policy-limit-card__title`
- `.policy-limit-card__description`
- `.policy-limit-card__price`
- `.policy-limit-card__badge`

The RadioQC chunk renders each choice as a label with `ds-base-radio-button ds-base-radio-button--card`, a hidden `.ds-base-radio-button__input`, `.ds-base-radio-button__checkmark`, and `.ds-base-radio-button__content`. A selected choice adds `ds-base-radio-button--checked`; the shared CSS uses that class to show the inner radio dot and the selected purple border. The new static rows additionally use `data-local-limit-row="basic|plus|ideal|full"` on each label and `data-local-limit-choice="basic|plus|ideal|full"` on the native radio input.

The Plus row is initially selected to match the supplied reference state. Its recommended pill uses `ds-base-badge ds-base-badge--success ds-base-badge--medium ds-base-badge--filled ds-base-badge--rounded policy-limit-card__badge` with localized `ds-base-badge__text`.

## Source-backed translations and More behavior

The fetched source index contains these exact strings:

- Arabic header: `عدّل سعر تأمينك حسب حد التغطية`
- Arabic subtitle: `هو الحد الأقصى للمبلغ الذي ستحصل عليه أنت أو المستفيد عند تقديم مطالبة`
- Arabic columns: `حد التغطية`, `سعر التأمين`
- Arabic More: `المزيد`
- Arabic recommended badge: `نوصي به`
- English header: `Adjust your policy price with insurance limit`
- English subtitle: `It’s a maximum sum that you or your beneficiary will receive in case of a claim`
- English columns: `Limit`, `Policy price`
- English More: `Learn more`
- English recommended badge: `We recommend`
- Source GeneralLayout action label: Arabic `متابعة`; English `Continue`.

`PolicyLimitDescription` is not an inline expansion in the public component. It renders a `.policy-limit-description` learn-more affordance with a chevron, calls the source modal opener, and lazy-loads `ModalQC`. The modal title is `حدود التأمين` / `Limits information`, and its subtitle is `الحد الأقصى: {amount} ر.ق` / `Maximum QAR {amount}`. Its table is generated from each service cover object as `coverName`, `coverDescription`, and formatted `coverAmount`, with `coverCode` as the key. The static page therefore exposes `data-local-limit-more="key"` and an empty hidden `data-local-limit-details="key"` placeholder only; it does not fabricate a modal, cover table, less label, or cover descriptions. The public source has no inline “less” translation for this component; modal close remains parent/common behavior.

The source GeneralLayout call includes a back action and an action button. The new markup exposes `data-local-limits-back` and `data-local-limits-continue` without embedding navigation or private-stage behavior.

## Service-derived versus static values

In the public `InsuranceLimits` code, schemes are loaded asynchronously through `getNormalizedPolicies` using `dateOfBirth` and the selected plan’s product code. The rendered scheme array is therefore service-derived at runtime. The component reads service fields including `schemeCode`, `schemeName`, `fullCoverAmount`, `totalPrice`, and cover records; the recommended-code list in the fetched chunk is `1763` and `1771`.

The four visible values in the new page are static reference values supplied by the task’s source description, not live service output:

- Basic — up to `652,000`; price `438`.
- Plus — up to `1,502,500`; price `763`.
- Ideal — up to `2,503,000`; price `1,120`.
- Full — up to `4,553,500`; price `1,844`.

They are marked in the markup with `data-source-state="user-reference-static"`, `data-local-reference-prices`, `data-reference-coverage`, and `data-reference-price`. No service scheme codes or unverified More figures are asserted. The Plus amount is retained only as the requested static reference value; no Classic live quote or API calculation is claimed.

## Routes and completion files

The parent owns route/controller registration. The intended routes are `/ar/life-classic/flow/limits` and `/en/life-classic/flow/limits`.

- [Arabic limits markup](/home/ubuntu/qichome/client/src/lib/original-flows/life-health/ar-classic-flow-limits.html)
- [English limits markup](/home/ubuntu/qichome/client/src/lib/original-flows/life-health/en-classic-flow-limits.html)
- [Arabic limits CSS](/home/ubuntu/qichome/client/public/qic-pages/life-classic-flow-limits-ar.css)
- [English limits CSS](/home/ubuntu/qichome/client/public/qic-pages/life-classic-flow-limits-en.css)

Both stylesheets use a distinct `main[data-product-id="life-classic-flow-limits"]` root and retain the requested coverage import with `?v=limits-v12`. The review aside reuses the existing ten local review slides, image assets, dot hooks, and `data-local-coverage-open` hook.
