# v82 home tenant overlimit popup (user 2026-11-27 03:11, about-property Continue with contents 656,565)
Source https://static.qic.online/apps/travel-home-flow/915a2e6c/assets/main-C5VBnbzP.js AboutProperty N(): tenant && cost>500000 -> ModalQC (Za, data-v-1c6a711f, hide-controls, center)
content: div.modal-request > div.modal-request__text (h4.heading-4 header, span.text-medium annotation) + div.modal-request__actions (tt secondary wide "change_value_button" -> close; tt primary wide "callback_button" -> requestCallback(phone...) -> RequestReceived). scope data-v-f904b6b5.
AR: header "اطلب معاودة الاتصال لتأمين ممتلكاتك التي تتجاوز قيمتها 500,000 ر.ق", annotation "سنتواصل معك قريباً باستخدام المعلومات التي قدمتها لتوضيح بعض النقاط وإتمام عملية شراء التأمين", "تغيير القيمة", "معاودة الاتصال"
EN: "Request a callback to insure belongings worth over QAR 500,000", "We’ll contact you soon using the details you provided to clarify some information and complete your policy purchase", "Change value", "Call me back"
CSS main-CiuML9Ji.css: .modal-request__text{flex column gap spacing-3; padding-inline-end spacing-8; pb 8} .modal-request__actions{flex column; padding spacing-8 0; gap spacing-5}
Local: callback sends nothing (local notice). ≤500,000 -> /home-insurance/coverage (user's original screenshot: 250,000 -> 1,125 matches).
