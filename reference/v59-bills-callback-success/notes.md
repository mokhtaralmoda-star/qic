# v59 Bills callback success — notes (2026-11-24 13:26)

User request: «عند النقر على الزر لازم يطلع نفس المرفق».
Screenshot 1 (local published site /ar/product/bill-protect): hero card «احصل على عرض شخصي الآن», phone field +974 7057 7787 filled, red circle around «طلب معاودة الاتصال» button. Below: privacy line, and current local boundary note «الشاشة التالية لم تُنقل من المصدر بعد؛ لم يتم إرسال أي بيانات.»
Screenshot 2 (original target): same hero; card replaced by success state: light green circle with green check icon on top, title «لقد استلمنا معلوماتك!», subtitle «سيتواصل معك مسؤول الخدمة قريباً», full-width light-lavender button «حسناً» (purple text). Card wider (~452px in screenshot) white radius ~24.
Attachments: /home/ubuntu/upload/pasted_file_A0BEjl_image.png, /home/ubuntu/upload/pasted_file_56LZnF_image.png — DO NOT reopen.

Existing code facts:
- client/src/lib/product-controls/bills.ts: privacy only + recovered controls; callback handled by client/src/lib/source-product-dialogs.ts (contains boundary note).
- Gadget has callback success templates: client/src/lib/source-ui/gadget-callback-success-{ar,en}.html imported in source-product-dialogs.ts; source evidence reference/source-flows/gadget/implementation.json (HeroForm L.SUCCESS, حسناً resets X()).
- Education has products/education/callback-success-{ar,en}.html.
- Source bills reference: reference/products/bills/ar-source.html contains success copy.
