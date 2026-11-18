# QIC public Nuxt discovery

The bounded public-asset pass found the common Nuxt route/component registry in `C1tPBOd7.js` (103 literal route entries). The car/motor subset is recorded in `discovery.json`; it includes `/en|ar/car-insurance`, `/comprehensive`, `/tpl`, `/claims/motor`, `/car-insurance-coins`, and `/car-visitors`. `/en|ar/checkout` is also present as a common checkout route. These are **static-template-known route registrations only**; no route was visited.

## Car flow findings

The shared constants module defines `CAR_FLOW` as `car-insurance/flow` [5]. Public car landing and plan-page source contains the structured-data/navigation target `/en|ar/car-insurance/flow/phone` and the common router has a redirect from `/en|ar/car-insurance/vehicle-brand` to that phone target [3] [4]. The route registry does **not** contain a literal `path:\`.../car-insurance/flow/*\`` entry, so the flow base and phone target are known from static source, but a separately registered downstream page component was not exposed by the bounded public import set.

The exact public post-phone template that can be isolated is `CarPlansPopup` inside `CB2VHhSp.js` [4]. It is feature-flagged by `car_qatar_choose_plan_popup` and has two plan items: a comprehensive/OD branch (`choose-plan-od` → `entrypoint=od`) and a TPL branch (`choose-plan-tpl` → `entrypoint=tpl`). It also exposes an “enter car details” branch (`go-to-car-details`) and a close action. The source-level classes and translation keys, including `.car-plans-popup`, `.car-plans__list`, `.car-plans__item`, `landing.car.popup.title`, `landing.car.popup.subtitle`, and `landing.common.main_form.title`, are preserved in the JSON.

The modal’s exact public artwork URLs and local copies are listed in `discovery.json` under `carPlanModal.images`; selected CSS/source labels are under `carPlanModal.css`. All preserved public code/assets are under `reference/public-app/`. No bundle was executed and no source map was requested because no explicit `sourceMappingURL` marker appeared.

## What is not established

The public static evidence does not verify an ordered vehicle-details, vehicle brand/model, coverage/add-ons, runtime quote, or payment screen. Those are marked `runtime/user-specific-screen-unavailable` or `notClaimed` in the JSON rather than guessed. The static marketing/structured-data values are not treated as a runtime quote. No phone number, OTP, credentials, token, names, records, POST, backend/API call, or auth/customer data was used.

## Files

- Machine-readable route/component map and evidence: [`discovery.json`](./discovery.json)
- Downloaded static JS/CSS/image evidence: [`assets/`](./assets/)

## References

[1]: https://qic.online/en/car-insurance "Supplied English car source HTML"
[2]: https://qic.online/ar/car-insurance "Supplied Arabic car source HTML"
[3]: https://portal.static.qic.online/13eb2dba/_qatarnuxt/C1tPBOd7.js "QIC common Nuxt route registry"
[4]: https://portal.static.qic.online/13eb2dba/_qatarnuxt/CB2VHhSp.js "QIC public car landing and plan-modal component"
[5]: https://portal.static.qic.online/13eb2dba/_qatarnuxt/BSqQ3eTW.js "QIC shared public flow constants"
