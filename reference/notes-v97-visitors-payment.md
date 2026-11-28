# v97 visitors quote payment section (user request 2026-11-28 "طابقه": payment block on /ar/visitors/quote)
Source: https://qic.online/en/visitors (A/B: either phone prefill -> /visitors/travel-date [start-date-chip-*, duration-chip-*, proceed-button "Buy policy"],
or landing with dates card directly + proceed-button "Buy policy") -> https://qic.online/en/visitors/holder-info
holder-info fields (data-test): nationality-select-input (dropdown, click option text), first-name-input-inner, last-name-input-inner,
birthDate (InputQC), gender-male-radio-inner/female, country-select-input, passport-input-inner, passportExpiryDate, email-input-input,
phone-input-input, proceed-button "Proceed". Title "Fill in personal information" / "You can add more visitors in the next step".
Driver script: /tmp/v97/o5.py (do not attach response listener that calls r.text() in sync handler -> deadlock).
Local current: payment block shows local estimate text + summary + 2 disabled radios (CC, Qatari debit NAPS) -> to be matched to original.
Earlier source analysis (reference/completion-v31-payment-findings.md): PaymentBlockQC order Apple Pay(AP), Google Pay(GP), CC, DC(naps) filtered by availablePaymentMethods.

## Observed original (2026-11-28, Playwright, https://qic.online/{en,ar}/visitors/quote, fake data, start tomorrow, 2 months, 1 visitor)
- Card: div.base-card.quote-form.flow.quote-form--payment (data-v-132a5fe0 data-v-7fd564f5), h3.heading-6.payment-title "Select payment method"/"إختر طريقة الدفع".
- NO estimate/formula paragraph. Summary: Health/التأمين الصحي QAR 100, (add-on row when added), Total/المجموع QAR 100. Original add-on pricing stayed skeleton (server) -> local 25 QAR/month/visitor kept.
- Methods (order): Apple Pay(2), Google Pay(3), Credit or debit card(0, default checked, VISA/MC/AMEX), Qatari debit card(1, NAPS). Radios name=card.
  Selected method icons fill #1C1C1C, others #C5C1DB.
- Terms checkbox #acceptCheck default CHECKED: "I agree to the Terms & Conditions," / "أوافق على الشروط والأحكام" -> /pdf/visitors/terms-and-conditions.pdf (downloaded locally).
- Button: CC/DC -> primary "Buy Now →" / "متابعة ←"; Apple Pay -> black "Pay with  Pay" (apple-pay-button SDK); Google Pay -> black gpay-button (dark_gpay.svg from gstatic, saved to /qic-quote-assets/dark_gpay.svg), checkout button removed.
- Below: "By continuing, you agree to our Payment Terms & Conditions" / "بمتابعتك فإنك توافق على شروط وأحكام الدفع", "Please note that the policy is non-refundable"/"يرجى العلم أن مبلغ التأمين غير قابل للاسترداد", SSL reminder "All payments on this page are protected by SSL"/"جميع المدفوعات محمية بواسطة بروتوكول طبقة المنافذ الآمنة".
- Payment Terms link opens ModalQC (ds-modal--center): title "Terms & Conditions"/"الشروط والأحكام", Dibsy text (bundle key qic_payment_terms_conditions_dibsy), footer "Close"/"إغلاق".
- Source v(): Buy without acceptance -> ds-payment-block__terms--error (no navigation). With acceptance -> real payment gateway (DO NOT click in original).
- Captures: /tmp/v97/o8-{en,ar}-*.png/html, o9-en-terms-modal.*
