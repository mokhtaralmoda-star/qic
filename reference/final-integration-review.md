# Final integration review

**Review mode:** read-only integration/code review in `/home/ubuntu/qichome`.

**Reviewed state:** `HEAD 32e0ca3` plus the current uncommitted working tree. No application source, tests, registry, server, Dockerfile, or leaf product files were edited by this review; this report is the only requested artifact written.

## Executive result

The 14 registered non-car product modules are eagerly imported through `client/src/lib/product-controls/index.ts`, and the registry entries resolve to real installer exports. `Home.tsx` installs the generic/local phone behavior before the registered product installer. `OriginalFlowPage.tsx` installs generic controls, car/school adapters, and then the registered product installer; its generic root click/submit listeners are bubble-phase while product adapters own their controls in capture phase. This is structurally the intended priority model.

Three confirmed high-impact integration bugs remain. They should be fixed before treating the 14-module wiring as integration-ready.

## Confirmed high/high-impact bugs

### 1. Life-health Classic installer is a silent no-op on its captured entry route

**Severity:** High — the registered module does not activate on the primary captured life-health flow, so its local phone/date gate behavior is absent.

**Evidence:**

- `OriginalFlowPage.tsx:259-264` passes `route: path + searchSuffix` into the registered installer. For the captured entry, `path` is the full pathname `/ar/life-health-protection/flow` or `/en/life-health-protection/flow`.
- The capture registry maps that entry alias to the logical capture route `life-classic` at `client/src/lib/original-flow-pages.json:328-344` (`entryRoute: "life-health-protection/flow"`, `route: "life-classic"`).
- `client/src/lib/product-controls/life-health.ts:322-334` rejects every route except the exact string `"life-classic"` and returns a no-op cleanup at line 329.

As a result, the captured life-health page reaches the registered installer but immediately exits. The generic form pass does not compensate: sensitive/date controls remain protected and the phone is skipped by the generic classifier, so the source ordinary-phone behavior claimed for this module is not installed on the actual entry URL.

**Action:** Normalize the route at the `OriginalFlowPage` integration boundary (prefer the matched `capture.route + searchSuffix`, which is already the logical route used by the capture registry), or make the life-health installer explicitly accept and normalize its entry alias. Add an integration assertion that mounting `/ar/life-health-protection/flow` and `/en/life-health-protection/flow` installs the Classic gate and editable local phone behavior.

### 2. Golf query writes and language switching construct malformed paths

**Severity:** High — public country/adult/child parameters and the language/back flow can navigate to a path that is not the captured golf route.

**Evidence:**

- `OriginalFlowPage.tsx:259-264` supplies the full pathname as `context.route`.
- In `client/src/lib/product-controls/golf.ts:575-580`, `commitQuery()` builds `/${context.locale}/${context.route}?${next}`. On the captured Arabic route this becomes `/ar//ar/golf-insurance/flow?...` rather than `/ar/golf-insurance/flow?...`.
- The same full-path assumption appears in the language handler at `client/src/lib/product-controls/golf.ts:931-943`, where `/${targetLocale}/${context.route}` produces `/en//ar/golf-insurance/flow` when switching from Arabic.
- The installed wouter implementation returns `location.pathname` from `useLocation` (`node_modules/wouter/esm/use-browser-location.js:36-53`), so this is not a query-only ambiguity: the value passed by `OriginalFlowPage` is indeed slash-prefixed and locale-prefixed.

This is a concrete regression of the requested public-query carry and language-switch behavior, even though the pure golf query helper tests pass.

**Action:** Use the normalized logical route (`capture.route`) in the installer context, or call a route-normalization helper before every golf path construction. Add an integration test that exercises country/participant selection and Arabic-to-English switching and asserts exact paths without the duplicated locale.

### 3. ServicePage “official source” links are hijacked by Home’s SPA router

**Severity:** High — provenance links intended to open the official QIC source do not honor their `target="_blank"` behavior when rendered inside the shared Home shell.

**Evidence:**

- `ServicePage.tsx:41-45`, `253-257`, and `261-267` render observed-source, claim-source, and official-source links with `target="_blank"` and `rel="noreferrer"`.
- The same links are rendered inside the `Home` root at `ServicePage.tsx:419-438`.
- `Home.tsx:597-620` handles every descendant `a[href]`, calls `localHref()`, and for recognized QIC product/service routes calls `preventDefault()` and `navigate(local)`. It checks modifier/button state but does not exempt `target="_blank"` or an explicit external-source marker.
- `localHref()` intentionally recognizes the claims/account/product QIC paths as local routes, so these official QIC links are exactly the links that get converted into local SPA navigation instead of opening the stated source.

The visible link may therefore route to the local blocker/page rather than the official source tab. This undermines the source-evidence contract even though the page correctly avoids forged claim success or quote results.

**Action:** Mark `SourceNote`/`SourceBlocker` links with an explicit external-source attribute and bypass them in Home’s delegated router, or make the router honor an explicit `target="_blank"`/source-link opt-out before calling `localHref()`. Keep the existing PDF special case intact so mapped PDFs continue to follow the browser’s natural document behavior rather than SPA navigation.

## Validation completed

- `pnpm check` passed (`tsc --noEmit`).
- Focused tests passed: **18 test files, 124 tests**, including local routing/form controls, all current product-control tests, school quote controls, and `server/car-catalog.test.ts`.
- `git diff --check` passed for the reviewed core files.
- Static consistency check confirmed all 14 registry entries have real installer exports and that the registry has no extra product IDs. The car path is intentionally handled by the dedicated car adapters rather than the 14-module registry.
- Server inspection confirms the catalog remains the six allowlisted numeric-metadata GET shapes, with no database route added; the existing Dockerfile still builds and serves the API plus frontend.

No full build or browser/visual validation was run, per the review constraint and because the four leaf product pages are still being written separately.

## Acceptance boundary

This is **partial readiness only**, not completion. The current tests and wiring inspection do not establish exact visual fidelity, exact original behavior for every type/tab/field/parameter, or completion of every offer/discount/plan/result/service path. Protected identity, DOB/QID/passport, OTP, payment, upload, live pricing, issuance, booking, claim submission, and other service-gated stages remain intentionally inert or unimplemented unless a public reference exists. No claim of 100% completion is warranted.

The four separate leaf artifacts under `client/src/lib/products/medical/`, `critical-illness/`, `income/`, and `woman/` were intentionally excluded from this core wiring review until their parent integration; they are not evidence that the all-products acceptance condition is met. The source UI remains a bounded local preview with no official insurance request, quote, payment, or success claim.

## Parent follow-up after the review — 18 Nov 2026 20:05

The three confirmed integration defects above were corrected. OriginalFlowPage passes the canonical capture route with public query; Home passes the product route with public query. Classic accepts canonical and observed locale-entry aliases. Golf uses a single normalized source-route URL builder for query commits and locale changes. Home honors explicit `_blank`/download anchors. Regression tests cover the Classic route aliases and golf locale/query behavior.

After integrating the four actual leaf landings and local PDF map, TypeScript, 151 focused tests in 22 files, and the full frontend/server production build passed. The fresh production process returned all 11 referenced documents as actual `%PDF`, health 200, 90 route declarations, and 109 anonymous public make records. Local browser inspection confirmed that Classic now has an enabled, marked, empty real telephone input while DOB remains inert. These checks address the specific defects, not overall visual/behavioral completion. The acceptance boundary above remains open, including unobserved medical panels, complete hotel gallery, protected/live service flows, and the user's 100% requirement.
