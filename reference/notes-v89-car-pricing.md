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
