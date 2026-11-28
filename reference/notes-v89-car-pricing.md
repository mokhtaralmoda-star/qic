# v89 car pricing formula - sources and findings (saved for context recovery)

User request (2026-11-28 02:25): "بدنا نعمل معادلة دقيقة واحترافية تحسب القيم بناءً على المدخلات" (screenshot: /ar/car-insurance/flow/plans shows "— ر.ق" for TPL / TPL Plus / Comprehensive).

Public sources used:
- https://qic.online/en/car-insurance : TPL minimum QAR 400; comprehensive from QAR 1,100 annually; save 10% online.
- https://raqamqatar.com/car-insurance-calculator : TPL starting table (4cyl 400/500, 6cyl 500/600, 8cyl 600/800, >8cyl 800/1200 saloon vs 4x4/sports);
  comprehensive 2%-3.5% of value + loadings (older, 4x4/sport, agency repair, young driver), -10% no-claim, floor 1,100; higher excess lowers premium; insurers stop comprehensive ~15 yrs.
- https://qic.online/en/car-insurance-coins : Coins +100 comprehensive, +70 TPL (promo to 31 Dec 2026; new policies only).
- Original source (static.qic.online/apps/motor-qatar-car/b8c06208/assets/): registrationYears = modelYear+[2,1,0,-1] filtered <= current year (confirmed).
- reference/motor-public/assets/TariffsPage-DYJzr5oW.js (plans page): installment toggle ON -> comprehensive card shows monthly price + "/month"; prefix "from" always; coins = productBonus (server);
  car-value form: min/medium/max from server, out-of-range snaps to min/max with shake; first TPL pick per session opens tpl-not-covered popup (Select Comprehensive / Select TPL).
- reference/motor-public/assets/SelectDeductiblePage-BadJT76G.js: tabs = comprehensive tariffs sorted by annual price; default = last (highest); shows deductible value + includedCovers; single tariff skips page.
- Template had "أضرار سيارتك حتى 9,600 ر.ق" = car value at capture (Tiida 2011); TPL Plus limit 5,000 with QAR 350 excess for driver under 21.

Implementation files (v89): client/src/lib/car-market-price.ts (formula), car-quote-state.ts (RAM state), car-plans-controls.ts (DOM for /plans and /select-insurance-plan).
Remaining wiring: OriginalFlowPage.tsx (install + clear at phone), car-more-details-controls.ts (store vehicle type index), tests, plan.md/TODO.md log v89, commit/push, publish only if user asks.

## 2026-11-28 REAL ORIGINAL QUOTES (found by driving https://qic.online/en/car-insurance/flow/phone with Playwright, no OTP needed)
Flow: phone (dummy 55000123) -> chassis-number (tabs-1 manual: make/model/year -> seats/cylinders autofill) -> more-details (vehicle type, first reg year, QID dummy 28501234567, DOB 01/01/1985) -> plans.
API: POST https://qic.online/api/v3/vehicle-props -> vehicleValues {min,medium,max} (source "edata"); POST /api/v3/quotes -> tpl / tplPlus / comprehensive with tariffs[].prices {annual, monthly, deductibleValue} and productBonus (coins).
Scripts: /tmp/v89/orig4.py (args make model year vehicleTypeIndex tag), /tmp/v89/ext.py (extracts compact json), results appended to reference/v89-original-quotes.jsonl.
First datapoint: Nissan Sunny 2026 sedan 4cyl: value min50300/med62800/max75400 (=80%/100%/120% of medium); TPL 400 (coins 20); TPL Plus 1000 (coins 20); Comprehensive coins 50, tariffs annual/ded: 3128/0, 2852/500, 2575/1500 (= 4.98%, 4.54%, 4.10% of 62,800), monthly = annual/12 decimals.
=> my previous model (comp 1,499, TPL+ 700, coins 100/70) was far off; must recalibrate from real data.

## v90 calibration summary (25 real quotes)
- Comprehensive available only if model year >= current-1 (Camry/Sunny 2024/2020/2012 and Tiida 2011 returned `comprehensive: null`; the plans page then shows TPL + TPL Plus only).
- Comprehensive no-excess price / market value: Camry 1.95%, Corolla 2.46%, Sunny 4.98%, Yaris 2.95%, Accord 2.32%, Accent 3.27%, Tucson 2.17%, Hilux 2.22%, Pajero 2.09%, Land Cruiser 1.96%, Patrol 1.72%, Tahoe 1.50% (8 cyl: single tariff), BMW X5 1.95%. Crossover/SUV type = about 0.86x the sedan price (Camry 2327 vs 2691).
- Excess tiers 0/500/1500 = 100% / ~92.5% / ~85% of the no-excess price; excess page default tab = cheapest; tab shows QAR 0 for no excess.
- Not measured: Mustang/Sportage/Lexus LX/Mercedes C (model names did not match), ar-locale quotes (cover names stay English in the source UI).
