# v66 tenant coverage — source facts (qic.online, 2026-11-25)
Route: tenant Continue on about-property -> /{locale}/home-insurance/coverage (YourCoverage, stepper step 2). Source N(): validate, store role/cost/address/date to localStorage "qic-home",
  if tenant && cost>500000 -> overlimit popup O(); else sendFormData (network) then push YourCoverage. Owner -> AboutOwnerProperty.
Captured by setting localStorage qic-home={cost:'434,343',role:'tenant',address:'لوسيل'} on qic.online then opening /ar/home-insurance/coverage directly (no form sent).
Coverage page all pricing CLIENT-SIDE (bundle main.pretty.js lines ~21053-21275 cE(), F_ table, v4, Mu/Nu/Lu/Fu):
 F_ (sumInsured -> premium basic/premium/premium_plus): 50k 400/500/600; 100k 500/580/700; 150k 630/675/750; 250k 1000/1050/1125; 350k 1050/1225/1575; 400k 1400/1600/1800; 500k 2000/2100/2500
   N4(cost,type): cost>500000 ->0; exact match else first row sumInsured>cost.
 accidentalDamage: coverageSum=cost*0.1, price=round(coverageSum*0.02)  (434,343 -> 869)
 itemsYouCarry: coverageSum=cost*0.35, visible if cost<=428000, price=v4 band of coverageSum: 1-10k 300; 10001-25k 400; 25001-50k 500; 50001-75k 700; 75001-100k 1200; 100001-150k 1500
 cyber: 100, coverageSum 5000
 politicalViolence: round(max(cost*0.00225,500)), coverageSum=cost (434,343 -> 977)
 policyholder (Mu): 25k 0, 50k 100, 100k 150 ; visible only if type!=basic
 spouse (Nu): 25k 50, 50k 100, 100k 150 (default 50k selected in modal)
 child (Lu): 25k 50, 50k 100, 100k 150 x countChildren
 domestic (Fu): 50k 200, 100k 250 x countWorkers ; modal requires adding workers (first/last name, DOB, QID, contract expiry) -> source /homeworkers API
 total = base + addons; sidebar: السعر التقريبي, تواريخ التأمين, التغطية المشمولة (base), الإضافات, الكوينز المكتسبة +30 (wd=30 if coins feature)
Coverage cards (p4): tenant_liability (tabs 350,000/500,000/1,000,000 = basic/premium/premium_plus, default premium_plus), tenant_home_contents badge cost,
 tenant_policyholder badge 25,000 + تعديل (editable unless basic), tenant_alt_accomodation badge round(cost*0.2), tenant_guests badge by type (premium_plus 3,500).
Addon groups: health (spouse, child, domestic), belongings (accidental_damage, items_you_carry if visible), security (political_violence [remote flag on], cyber_security). from-price badges "بدءاً من X ر.ق", selected "+ X ر.ق" + "التغطية: X ر.ق" + تعديل/إزالة.
Modals: .ds-modal.ds-modal--center.ds-modal--rtl.rtl.addon-modal appended to body; option-card buttons data-test="injury-popup-option-25000"; save "حفظ".
Captures in /tmp/home/cov (window.__caps in source tab; states: default, modal_spouse, modal_child, modal_domestic, modal_accidental, modal_policyholder, tab_basic, tab_premium, tab_plus, pv_selected(_toast), spouse_saved, modal_child2, child_saved, modal_domestic2, modal_domestic_add, modal_domestic_add_error).
