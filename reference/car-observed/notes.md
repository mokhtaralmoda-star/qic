# Car catalog contract findings

## Scope and transport

This is read-only static analysis of the already-downloaded bundles under `reference/motor-public/assets` and `reference/source-flows/car/assets`. No API was called, no browser state was read, and no source or git file was changed. No `implementation.json` was found under `/home/ubuntu/qichome`.

The shared service bundle configures the v3 client with the exact relative base path **`/api/v3`**, `withCredentials: true`, and a locale-derived `Language` header. The API origin is not hard-coded in the inspected source, so an absolute host is unknown; do not substitute the static asset CDN host. `BaseService` returns the response `data` value directly for v3 calls.

**Citation:** `reference/motor-public/assets/index-X2LgJmRT.js:1`, around byte offsets `1177150` and `1774159–1774307` (`BaseService`, `FormHandlerService`, and HTTP setup).

## Pure vehicle catalog reads

The `CarDetailsForm` composable maps its public helpers to these `CarService` GETs:

| Form helper | Method | Exact endpoint | Query parameters | Source-supported result shape |
|---|---:|---|---|---|
| `getMakes` | GET | `/api/v3/makes` | none | Flat array of options consumed as `{id, name}`; makes may also carry `popular` and `group` for UI grouping. |
| `getModels` | GET | `/api/v3/models` | `makeId` | Flat array of `{id, name}` options; UI may read `popular` and `group`. |
| supporting `getModelProps` | GET | `/api/v3/model-props` | `modelId` | Object with `modelYears`, `seats`, and `cylinders`; each is consumed as an option array. |
| `getModelYears` | GET | `/api/v3/model-years` | `modelId` | Array of `{id, name}` choices; selected value is converted with `Number(...)` at form submit, but the endpoint primitive type is not declared. |
| `getSeats` → `getModelSeats` | GET | `/api/v3/model-seats` | `modelId`, `modelYear` | Array of `{id, name}` choices. |
| `getCylinders` → `getModelCylinders` | GET | `/api/v3/model-cylinders` | `modelId`, `modelYear`, `seatsId` | Array of `{id, name}` choices. |

**Citations:**

- `reference/motor-public/assets/index-X2LgJmRT.js:1`, around byte offsets `1438446–1439390`: exact `CarService` methods, paths, HTTP verbs, and query keys.
- `reference/motor-public/assets/CarDetailsForm-fPF8sU_s.js:1`, around byte offset `2071`: query functions and the local response consumption (`data`, `modelYears`, `seats`, `cylinders`).
- `reference/motor-public/assets/VinPage-CejOeLfA.js:1`, around byte offsets `18065–19500` and `27339`: VIN prefill also resolves makes/models/model props and model-year/seats/cylinders arrays.

These catalog calls carry only catalog selection parameters in the inspected source. The source does not prove whether the backend permits unauthenticated use; transport credentials are enabled globally.

## Non-catalog lookups and form writes

- `POST /api/v3/vehicle-props` (`getVehicleProps`) is a VIN/vehicle lookup, not a catalog read. The VIN page sends `{vin}`; OCR can add `registrationYear`, `modelYear`, `makeId`, `modelId`, and `vehicleTypeId`. Callers read `vehicleProps.makeId`, `makeName`, `modelId`, `modelName`, `modelYear`, `cylindersId`, `seatsId`, and `vehicleTypeId`; VIN flow also reads `vehicleValues.min`, `max`, `medium`, `source`, and `currencyCode`. Citation: `index-X2LgJmRT.js:1` around `1438446`; `VinPage-CejOeLfA.js:1` around `27339`.
- `POST /api/v3/get-vin` (`getVin`) is the plate plus user/QID/company-id lookup. Its body is `{plateNumber, userId}` and the service returns `response.vin` or `null`. Citation: `index-X2LgJmRT.js:1` around `1438446`; `PlateQidPage-TY6Q3doD.js:1` around `4378`.
- `GET /api/v3/get-civil-id-expiry-date` is a customer/QID-related lookup. MoreDetails conditionally passes `{userId, dateOfBirth}`; its success shape is not consumed by the inspected page and remains unknown. Citation: `index-X2LgJmRT.js:1` around `1177150`; `MoreDetailsPage-xQhV-N1c.js:1` around `15779`.
- MoreDetails also reads `/api/v3/vehicle-types?modelId=...` and `/api/v3/vehicle-type-props?vehicleType=...`; those are later vehicle metadata reads, not make/model/year/seats/cylinders catalog calls. Citation: `index-X2LgJmRT.js:1` around `1438446`; `MoreDetailsPage-xQhV-N1c.js:1` around `7520`.

## Manual `CarDetailsForm` submit from `VinPage`

This is **not frontend/router-only**. The form first constructs a body with `makeId`, `modelId`, `modelYear`, `cylindersId`, and `seatsId`, conditionally adds `vin`, `makeName`, and `modelName`, and awaits `FormHandlerService.carDetails(...)`. That service is an exact **`POST /api/v3/form/car-details`**. The response body is not inspected by the form.

Only after that request resolves does the form update local stores, mark car details fulfilled/VIN skipped, emit analytics, and emit its `submit` event. `VinPage` then handles the manual event with `U("manual", true)`, clears the VIN for the non-VIN entry type, and advances the flow machine with `next({isCarDetailsFulfilled: true})` toward the next page (the more-details flow).

**Citations:**

- `reference/motor-public/assets/CarDetailsForm-fPF8sU_s.js:1`, around byte offset `9360`: request body construction, `await $e.carDetails(b)`, store updates, and submit emission.
- `reference/motor-public/assets/index-X2LgJmRT.js:1`, around byte offset `1177150`: `FormHandlerService.carDetails(_e)` posts to `/form/car-details`.
- `reference/motor-public/assets/VinPage-CejOeLfA.js:1`, around byte offset `27339`: manual tab wiring and `U("manual", true)` flow advance.

Therefore the source proves a **form/car-details server write**, but not a quote-create/update call. No `QuoteService` endpoint is invoked by this manual submit handler. A separate later write, `POST /api/v3/form/more-details`, is made by `MoreDetailsPage` with customer and vehicle-use fields; it is not part of the immediate catalog/form submit.

The shared bundle does define quote-stage routes (`/save-quotes`, `/quotes`, `/saved-quotes`, and `/client-check`), but those are outside this manual CarDetailsForm path. Their presence must not be interpreted as evidence that manual car-detail submission creates or updates a quote.

The machine-readable contract is in [`catalog-contract.json`](./catalog-contract.json).