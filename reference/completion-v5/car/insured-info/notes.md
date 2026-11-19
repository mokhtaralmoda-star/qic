# Observed insured-info company branch

This bounded artifact installs the sanitized, genuinely observed company branch at `car-insurance/flow/insured-info` for Arabic and English. It preserves the captured QIC DOM order and source CSS bundles, while adding only local preview provenance and controls. The progress widths remain the observed `81%` light / `72%` green snapshot.

## Fields and source rules

- `civilId` remains disabled and blank; the observed company label is Company ID / رقم بطاقة الشركة.
- `companyName` is editable, required, and source-limited to 60 characters.
- Email is editable and required; its validator uses the public source regex `^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]{2,}$` and source messages `Fill in the field` / `Invalid format` or `املأ الحقل` / `حقل غير صحيح`.
- VIN is editable only in the observed `isVinSkipped` branch, uses the source 17-character uppercase-alphanumeric mask, requires a letter and digit, and rejects I/O/Q. Source messages are used for length, format, and inappropriate-letter errors.

## Local-only boundary

`observed-insured-preview-next` is a `type=button` action. The adapter prevents form submission, validates only the ordinary editable fields, calls `context.onNotice` on invalid input or local-only completion, and navigates to `/en/car-insurance/flow/policy-date` only when that route is already registered by the parent runtime. It never fetches, stores, sends, prices, selects an offer, or creates a policy. Cleanup removes listeners and clears custom validity without persisting values.

The VIN question control cooperates with the existing `data-local-modal-open` / `data-local-modal-close` handler. Both localized ModalQC wrappers use the exact source close button, backdrop, scoped class names, and the explicitly referenced public `vin.png` asset inlined into the checked-in HTML. English helper provenance is observed; Arabic helper copy is explicitly derived from the public `motor-messages-ar.json` translation keys and is not claimed as a live Arabic popup observation.

## Parent integration

Do not register routes here. The parent should merge the generated `manifest.json` into its registry as the default observed company branch and retain its existing personal public-template capture as the explicit `personal` variant.

Parent integration note: source EmailInput wrapper declares fetchEmailDomains() GET /getemaildomains through default HTTP transport and displays email-input__domain-list keyboard/mouse suggestions. The generated local ordinary field currently matches source normalization and validation only; the live domains list is NOT captured or reproduced. No anonymous URL was guessed, no app/session transport was borrowed, no source domain API request was made and the narrow server catalog was not expanded. This remains a concrete dropdown-content gap, not a completed 100% email-control match. Local CSS URLs were localized with existing collector; already-local fonts/TTF paths are preserved, seven explicit remaining source assets are local, the source public VIN image is inline data URI. Any url containing an SVG namespace is not a remote asset fetch; all actual HTTP url() entries are gone.
