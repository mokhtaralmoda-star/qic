# Travel completion-v3 notes

## Outcome

No new downstream travel template was created. The cached public travel route/component evidence does not safely expose a new post-contacts screen. A concrete runtime-integrated correction was made in `client/src/lib/product-controls/travel.ts`: the English empty-destination validation now uses the public message `Select a country`; the single-trip cap is destination-based (60 days for the captured Worldwide/all-world/United States options, 90 days otherwise) rather than incorrectly depending on locale; and the single/multi tab captions update when the destination changes using the public Arabic/English wording.

The existing parent mount of `installTravelControls` will receive this correction automatically. No new parent integration is required for these adapter changes. No completion HTML/CSS was added, so there is no fabricated route or template to mount.

## Source citations

- `reference/recovery-v2/travel/manifest.json:1-26,87-104,195-200` and `reference/recovery-v2/travel/notes.md:38-45` establish the prior boundary: landing/calendar/contacts only, with coverage/personal/quote unavailable and no safe downstream continuation.
- `reference/public-app/discovery.json:628-639` registers `/en|ar/travel-insurance` with component `DucEvNVR.js`; the cached registry does not register an outbound contacts/coverage route.
- Anonymous GET of the explicitly referenced asset `https://portal.static.qic.online/13eb2dba/_qatarnuxt/DucEvNVR.js` showed its literal import of `CxBAtfcT.js`. Anonymous GET of that explicitly imported asset showed the source `TravelFormHero` validator, destination IDs, and caption logic; no bundle was executed.
- The static `CxBAtfcT.js` logic requires a selected outbound option, derives the short branch with `selected IDs.includes(999) || IDs.some(082/020)`, uses `annotation_60`/`annotation_90`, and routes only to `/${locale}/travel-insurance/outbound/contacts` before the protected contacts gate.
- `reference/recovery-v2/common/portal-messages-ar.json:475-514,2187,2352` provides Arabic travel tab/date copy and `اختر دولة`; `reference/recovery-v2/common/portal-messages-en.json:475-514,2189,2354` provides English travel tab/date copy and the exact `Select a country` message.
- `reference/source-flows/travel/implementation.json:45-61,146-187,313-317` confirms the captured eight-option order, required landing fields, contacts transition, and missing runtime/regex evidence.

## Exact changes

1. Changed the used English destination error from `Choose a country` to the public locale value `Select a country`.
2. Replaced the old locale-dependent `maximumTravelDays(locale, destination)` rule with the source-backed destination rule: `worldwide`, captured `worldwide-all`, and `usa` use 60 days; all other observed destinations and the empty state use 90 days. The helper is used by calendar rendering and return-date validation.
3. Made the existing tab-description DOM update live: the single-trip caption reflects the selected destination's 60/90-day branch and the multi-trip caption uses the public Arabic/English `Within a year` wording. Existing DOM is restored on cleanup.
4. Added focused regression coverage for the 60/90-day mapping in `travel.test.ts`.

## Remaining blockers

- The public form obtains the actual outbound country objects with `common.findCountries({ locale, productCode: "traveloutbound" })`; the complete country list, dynamic order, country codes, and filtering data are not statically available in the allowed cache. The adapter therefore does not invent a larger option list or claim multi-country runtime parity.
- The public source supports adult/child traveler counters and a maximum of 30 travelers, but recovery-v2 only captured the default one-person state. No passenger controls or invented traveler choices were added.
- `/travel-insurance/outbound/contacts` is the first protected gate. Valid Continue would require real email and Qatar phone data; coverage, personal details, quote, payment, OTP, policy, and success screens remain unresolved and were not submitted to or reconstructed from runtime state.
- No phone regex or full downstream validation rules are published in the cached static source. No new route, quote, contact success, OTP, passenger, or payment artifact is claimed.

## Checks

- `pnpm vitest run client/src/lib/product-controls/travel.test.ts` — 5 tests passed.
- No browser, source app execution, form submission, storage, auth, service call, or full build was used.
