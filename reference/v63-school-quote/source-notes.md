# v63 School fees Quote — source notes (read as text only, never executed)

Source bundle: https://static.qic.online/apps/school-fees-flow/8f5d993e/assets/main-upuZcDXX.js (local copy /tmp/schooljs/main.js)
Source CSS: https://static.qic.online/apps/school-fees-flow/8f5d993e/assets/main-CeH6VHYc.css — already local as
client/public/qic-pages/school-flow-personal-details-{en,ar}.css (contains quote-element, payment-options, payment-agreement,
flow-quote, link-with-icon, payment-total, flow-payment-sidebar, scrollable-element, ds-base-radio-button, ds-modal, ds-base-checkbox).
User source screenshot (15:10): qic.online/en/school-fees/quote — Total QAR 450 for Primary/secondary 45,000; Google Pay selected, black G Pay button.

## i18n (messages en == ar, English only)
school_fees.quote: heading "Quote"; personal_details.heading "Personal details"; parent.subheading "Parent";
parent_name "Parent's name"; parent_dob "Date of birth"; qid "QID number"; qid_expiry_date "QID expiry date";
child.heading "Child"; child_full_name "Full name"; child_dob "Date of birth"; contact_details.heading "Contact details";
mobile_number "Mobile number"; email "Email"; coverage.heading "Coverage". school_fees.total.text "Total";
school_fees.price.qar.text "QAR {totalPrice}" (Sm = thousands commas). school_fees.common.edit.link "Edit"; policy_wording.link "Policy wording".
checkout.payment_block: select_method.title "Select payment method"; credit_card "Credit card"; naps_debit "Qatari debit card";
apple_pay "Apple Pay"; google_pay "Google Pay"; checkbox_confirmation "I agree to the " + link "Terms & Conditions";
confirmation "By continuing, you agree to our" + link "Payment Terms & Conditions"; security_informing "All payments on this page are protected by SSL";
buy.button "Buy Now".

## Structure
FlowQuoteView (data-v-16c672ca): div.flow-quote > div.container > div.flow-quote__wrapper > [FlowQuoteWidget.flow-quote__quote, FlowPaymentSidebarWidget]
FlowSection gg (data-v-6a3d78b1, data-test="quote"): section.flow-section > header.flow-section__header > button.flow-section__button-back[data-test=quote-back] (arrow-narrow-left icon, " Back") + h2.flow-section__heading.heading-2 (>=768) / h3.heading-3; then default slot. Back = router back.
FlowQuoteWidget (data-v-8bf898f3): div.quote-container > div.quote-element > div.quote-element__header > h5.heading-5 "Personal details" + LinkWithIcon(route PERSONAL_DETAILS, icon edit) "Edit";
  per group: div.quote-element__content > div.text-medium (title) + ul.quote-element__list > li.quote-element__item.text-small-medium > span.quote-element__item-left + span.quote-element__item-right; div.quote-element__divider between groups.
  Groups: Parent {Parent's name, Date of birth, QID number, QID expiry date}; Child {Full name, Date of birth}; Contact details {Mobile number, Email}. Dates via formatDate(date, locale) e.g. "16 Jan 1991".
  second: div.quote-element.quote-element--gap-sm > header h5 "Coverage" + LinkWithIcon(href _m, target _blank, icon link-external) "Policy wording"; FlowWhatCoveredAccordion.quote-element__what-covered[data-test=quote-what-covered] (data-v-594a0561).
LinkWithIcon (data-v-5e541c65): a.link-with-icon.text-medium + slot + IconQC(size16, color var(--colorIcnBtnLinkDefault)).
_m = https://webcdn.static.qic.online/npp/school-fees/pdf/school_fees_policy-wording.pdf (also Terms & Conditions href).
FlowSidebar xk (data-v-24798597): aside.flow-sidebar > header(h6 title, annual fee, policy dates) + divider + content(default) + [divider + footer].
FlowPaymentSidebarWidget (data-v-c4d987c5): default slot div.payment-total > div.heading-6 "Total" + div.heading-6 "QAR 450".
  footer: div.flow-payment-sidebar > FlowPaymentOptions(data-v-c0722920) + div.payment-agreement(ref) > div.payment-agreement__checkbox > CheckboxQC id terms-and-conditions size small [data-test=payment-sidebar-terms-and-conditions-checkbox] with span.text-small-medium.annotation (red var(--colorTxtSrfErrorRed) on error) "I agree to the " + a[href=_m][target=_blank][data-test=payment-sidebar-terms-and-conditions-link] "Terms & Conditions";
  div.payment-agreement__btn-wrapper > ButtonQC wide icon-after arrow-narrow-right "Buy Now" (v-show !AP/GP) + ApplePay container + div#gp-btn.google-pay style height:64px (v-show GP);
  p.text-small-medium.annotation "By continuing, you agree to our " + a[href=""][underline][data-test=payment-sidebar-confirmation-link] "Payment Terms & Conditions" (opens ModalQC title "Payment Terms & Conditions", hide-controls, content div.text-regular = paymCond or Dibsy fallback text);
  div.payment-agreement__ssl > lock icon 16 var(--colorIcnSrfTertiary) + p.text-small-medium.
  Mobile: ScrollableElement(vg, data-v-ec4abb00) div.scrollable-element z-index 10000 shown when agreement block not fully intersecting (threshold 1): div.payment-agreement-mobile > header > price (span.heading-5 "QAR 450" + span.text-small-medium.annotation "Total") + ButtonQC size medium "Buy Now" .payment-agreement-mobile__btn; + mobile checkbox id terms-and-conditions-mobile.
FlowPaymentOptions (data-v-c0722920): div.payment-options > p.text-medium "Select payment method" + ul.payment-options__list > li.payment-options__item > RadioQC(name payment-option, value paymtType, data-test payment-options-{GP|DC|CC}-input) span label + div.payment-options__icon-wrapper > div.payment-options__icon > IconQC size lg color var(--colorIcnSrfTertiary).
  Icons: AP apple-pay; GP google-pay; DC naps; CC visa, master-card, american-express. Order AP,GP,DC,CC; GP only when Google Pay ready; first option preselected.
RadioQC (unscoped): label.ds-base-radio-button(--checked) > input.ds-base-radio-button__input[type=radio][tabindex=-1] + span.ds-base-radio-button__checkmark + span.ds-base-radio-button__content.text-medium.
ButtonQC (data-v-94fa2a1c): button.ds-base-button.ds-base-button--large.ds-base-button--primary.text-medium style width:100% > div.ds-base-button__content > span.ds-base-button__content-inner + icon after.
ModalQC (data-v-7664716b): div.ds-modal.ds-modal--center > div.ds-modal__backdrop + div.ds-modal__inner > div.ds-modal__root > div.ds-modal__header > div.ds-modal__header-title.heading-4 ; div.ds-modal__content ; button.ds-modal__close-btn (x-close). body.ds-overflow-hidden.
Purchase: Buy Now -> validate terms -> getSchoolPrice then window.location = /paydc or /paydcc (gateway). GP -> Google Pay sheet + /paygp. NOT reproduced locally (no payment).
Price: API getSchoolPrice; local uses published about calculator calculateSchoolQuote (school 45,000 x 1.00% = 450) — matches user's source screenshot.
Email validator: required + regex /[A-Za-z0-9_\-\.]+@[A-Za-z0-9_\-\.]+\.[A-Za-z]{2,4}/ message "Invalid format" (school_fees.personal_details.phone.warning.format).
Dibsy fallback paymCond text: "Payment processing services for you as a customer of Qatar Insurance Company Q.S.P.C. (“QIC”) are provided by Paywise QFC Branch’s (“Dibsy”). ..." (full in bundle near offset 948000).

## Extra source behaviour (v63, 15:38)
- formatDate(date, locale): en "d MMM yyyy" (en-GB) e.g. "16 Jan 1991"; ar "\u200f" + "d MMMM yyyy" with date-fns ar months (يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر), Latin digits.
- FlowWhatCoveredAccordion: single open item (clicking the open one closes it); chevron-down var(--colorIcnSrfPrimary) gets class what-covered-accordion__icon--rotated; content v-show.
- FlowSection back = router back(); Edit = RouterLink {name: PERSONAL_DETAILS}; PD submit = $validate() then setPersonalDetails + push QUOTE. infoReceivingAgreement has no rule (optional). Store prefills PD fields on return.
- Payment widget: m = selected paymtType (first option preselected), h = user changed option; C = AP|GP. Buy Now (Z): validate terms -> setPaymentMethod -> redirect /paydc|/paydcc. Mobile Buy (O): if !valid || !h || C -> scroll agreement into view (smooth, center) else Z. GP click without acceptance -> acceptance-error -> validate. Terms error shown when validated && unchecked: input class ds-base-checkbox__input--error and span colour var(--colorTxtSrfErrorRed).
- CheckboxQC checked: inside .ds-base-checkbox__checkmark renders IconQC "check" (size xs=12 for small) colour var(--colorIcnCheckboxOnHover) unless error.
- ButtonQC: large -> ds-base-button--large, medium -> ds-base-button--medium, text-medium, after icon size lg colour var(--colorIcnBtnPrimaryDefault).
- ModalQC (no locale passed -> never rtl): isMobile(<568) -> ds-modal--mobile + ds-modal--with-grabber + grabber, no close button, title heading-5; else close-btn x-close lg colour var(--colorIcnBtnAlphaModalDefaultOnWhite) and title heading-4. Closes on backdrop, inner self-click, close btn. body.ds-overflow-hidden while open.
- ScrollableElement: IntersectionObserver threshold 1 on agreement block, shown whenever not fully visible (no breakpoint), z-index 10000.
- ProgressBarQC step 3: --v35101968:4, --v409e063c:3; all titles active; segments 1-2 completed, 3 active.
- Google Pay createButton({buttonSizeMode:"fill", buttonColor:"black", buttonType:"short", buttonLocale:"en"}) in #gp-btn (height 64px).
