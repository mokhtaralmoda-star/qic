# v60 School personal-details — notes (2026-11-24 13:57)

User request: «طابقها مع الاصلي» with screenshot of local EN /en/school-fees/personal-details?typeOfSchooling=02&instituteName=&sumInsured=45000&policyFromDate=2026-11-24... ; red circle around the field grid (parent name/DOB, QID/expiry, child name/DOB, school name, contact details, phone, email). Attachment /home/ubuntu/upload/pasted_file_xNG2ma_image.png — DO NOT reopen.

Source reference: reference/flow-captures/school/school/03-personal-details-empty-en.webp/.html (sourceURL https://qic.online/en/school-fees/personal-details), template client/src/lib/original-flows/school/en-personal-details.html already equals source text.

Observed differences (local vs source):

1. Labels: local "Date of birth" x2 → source "Parent’s date of birth" / "Child’s date of birth". Overwritten by localizeSchoolPersonalDetails in client/src/lib/product-controls/school.ts (SCHOOL_PORTAL_MESSAGES en.dateOfBirth, generic portal key).
2. Back link: local "Go back" → source "Back" (same function, messages.back).
3. Phone: source value "+974 " in dark text + grey overlay letters "0000 0000" (ds-base-input\_\_input-placeholder-letter, first 5 hidden). Local: empty input with native placeholder "+974 0000 0000" all grey (OriginalFlowPage generic data-local-phone pass, data-client-phone CSS in inner-pages.css:417). Reusable source-like adapter: client/src/lib/product-controls/home-phone-input.ts installHomePhoneInput (used by home.ts, boat.ts).
4. Continue: source purple primary enabled (click shows validation, capture 04). Local gate gets aria-disabled="true" (school.ts ~line 965) → pale.
5. Progress bar: source School details full + Personal details light segment; minor.
   AR: no Arabic source copy exists; AR labels use portal keys — leave AR as is.
