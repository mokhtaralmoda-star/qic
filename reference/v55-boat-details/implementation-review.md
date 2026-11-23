# v55 boat-details integration review

## Confirmed actionable findings

1. **Native choice screens save a display label but do not re-enter it on back.**
   - **Evidence:** `client/src/lib/product-controls/boat-details.ts:76-82` calls `rememberBoatDetails` for `port`, `engine`, and `usage`, but `client/src/lib/product-controls/boat-native-choices.ts:167-190` accepts no initial value and always installs the chips without restoring a selected state. `selectedIndex` is initialized to `null` and is never used to render re-entry state.
   - **Impact:** Returning to `boat-port`, `boat-engine`, or `plan-tpl-commercialtype` retains the label in RAM for later quote use, but the current choice DOM is visually/unambiguously unselected, contrary to the v55 same-flow back-retention contract.
   - **Minimal fix:** Add an optional initial choice label/index to `BoatNativeChoiceOptions`; pass `values[choiceKind]` from `boat-details.ts`, apply the existing source-compatible selected/ARIA marker on mount, and snapshot/restore that marker during cleanup. Do not add provider IDs, URLs, storage, or requests.

2. **The contact promo code is dropped from the narrow RAM session.**
   - **Evidence:** `client/src/lib/product-controls/boat-contact.ts:330-342` returns `{ email, promo }` on valid local contact submission, and `client/src/lib/product-controls/boat-details.ts:90-95` forwards that payload to `rememberBoatDetails`. However, `client/src/lib/product-controls/boat-details-session.ts:3-21` omits `promo` from `valueKeys`, and `:28-35` only copies allowlisted keys.
   - **Impact:** Email can be re-entered on back, but an expanded/typed promo value is lost when returning from the next route, despite the v55 contact re-entry requirement. This does not currently create a provider validation or discount claim.
   - **Minimal fix:** Add `promo` to the session value-key/type allowlist so it remains same-language, same-flow RAM only; keep the existing local-only unavailable-verification notice and do not calculate or apply discounts.

## Confirmed passes

- Static route/capture audit: 36 native boat captures (18 AR, 18 EN), 106 total captures, and 170 total routes. The active order is speed → name → registration → chassis → port → engine → capacity → engine count → start date → full name → QID → contact → plan select → usage → TPL quote. No active `boat-length` or separate `plan-usage` route is present; the `boat-length` entry in `generated-manifest.json.sourceRows` is static source-discovery evidence only.
- All v55 boat captures reference `/qic-pages/boat-flow-native.6d646525718c.css`; the file is 220,556 bytes and hashes to `6d646525718c…`. The accepted `0064e0b95d35` and `0c2c2ba32736` artifacts remain unchanged by this review, and `dd1f36e78379` is not an active route stylesheet.
- `OriginalFlowPage` bypasses the generic preview-control installer only for `boat-flow-speed` and `boat-flow-details` (`client/src/pages/OriginalFlowPage.tsx:324-330`). The native shell remains the owner of back/help/independent Qatar help phone, while field, choice, calendar, contact, plan, and quote owners attach scoped handlers and restore their DOM.
- Static contracts checked cleanly for source-required trimming/masks, chassis CSS-only uppercase, counter mousedown ownership, Sunday-first today-to-+60 calendar bounds, source RTL/label metadata, privacy markers, local `LOCAL-TPL-QUOTE` reference, and the qualified 550-QAR screenshot reference without provider/payment effects.

## Tests and caveats

Ran only the focused v55 suite:

`pnpm exec vitest run client/src/lib/product-controls/boat-details-session.test.ts client/src/lib/product-controls/boat-native-fields.test.ts client/src/lib/product-controls/boat-native-choices.test.ts client/src/lib/product-controls/boat-policy-date.test.ts client/src/lib/product-controls/boat-contact.test.ts client/src/lib/product-controls/boat-tpl-quote.test.ts client/src/lib/product-controls/boat-speed.test.ts client/src/lib/product-controls/boat-flow-style-cache.test.ts`

Result: **8 test files passed; 51 assertions passed; 11 DOM-only assertions skipped under Node.** No browser/full-check result is claimed, and no application file was edited by this review.

## Parent resolution after review
Both findings were resolved: same-locale display label re-entry uses aria-pressed only because Source direct chips have no selected class, preserving Source appearance; promo is same-flow RAM only and is still excluded from quote/consent/provider effects. Browser Back verified engine, counter, email and promo. Confirmed missing late calendar CSS and uppercase were copied from the already audited Source CSS into new immutable421ecd8f4102, exact6d prefix preserved. Email autocomplete is off and resets on cleanup. Full Node122 files/815 passed/40 skipped; TypeScript/build passed. Browser evidence and initial QA-only failures are retained separately. No publication.
