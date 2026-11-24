# v64 Retirement inline form success (source)
Source page: https://qic.online/ar/retirement-insurance (fetched 2026-11-24 with browser UA)
Component chunk: https://portal.static.qic.online/13eb2dba/_qatarnuxt/CcWVWjYJ.js (LandingFormsRetirementForm, scope data-v-cca88250)
- Form state shown when (!U && !K) || (!K && timer). Success when !U && K (after sendLead OK; local: never sent).
- Success markup (Transition fade):
  div.retirement-form.grid-group-small >
    div.retirement-form__state-icon.retirement-form__state-icon--success > IconQC name=check color=icn.srf.successGreen
    div.retirement-form__body > div.retirement-form__header.heading-3 {callback_sent_popup.heading}
                               div.retirement-form__subheader.text-regular {callback_sent_popup.subheading}
    div.retirement-form__buttons > ButtonQC size=medium variant=outline class=retirement-form__button {qic.close.button}
- Close (Q): reset validation, name='' , errors {}, states false, phone/email reloaded from account store (empty for guests). Privacy checkbox z NOT reset.
- Copy AR: heading "تم إرسال طلب معاودة الاتصال", sub "سنعاود الاتصال بك خلال يوم عمل واحد", close "إغلاق" (portal-messages-ar text.callback_sent_popup.*, text.qic.close.button)
- Validation: name required + fullNameRules, phone phoneValidator, email expandedEmailValidator, privacy required -> life_and_medical.privacy_policy.check_out.error
