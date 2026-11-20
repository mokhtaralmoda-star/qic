# صفحة البيانات الشخصية — مرجع المصدر وحدود النسخة المحلية

تاريخ الاستعادة: 21 نوفمبر2026. لم تُفتح مرفقات المستخدم ثانيةً، ولم تُضغط متابعة في QIC الأصلي أو تُنفذ حزمة الأصل أو تُستعمل جلسة أو تُرسل بيانات أو هوية أو طلب تأمين.

## المصادر العامة

أساس الحزمة: https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/ . استعيد الهيكل والنصوص والأنماط بشكل خامل من MainFlow-CdK9kNaH.js وMainFlow-BU_XP6xG.css، personalDetails-WHkfDKuT.js وpersonalDetails-otlJFXc7.css، index-BgGe1-Z2.js، inputs-CX5DWXsl.js/inputs-nNW3M_49.css، inputsWidget-k30tO70w.js/inputsWidget-CTyWplyu.css، documents-DnXSFEfZ.js، parseNames-BTo0IlUv.js، ومكونات InputQC/InputDateQC/InputEmailQC/CountrySelectQC/SelectQC التي تشير إليها الحزمة. يظل المصدر الخام محلياً خارج الحفظ المقصود.

مصدر الملخص: https://static.qic.online/apps/life-sales-flow/b1797e0d/assets/policySummary-BBfewLwP.js وhttps://static.qic.online/apps/life-sales-flow/b1797e0d/assets/policySummary-D0__vaE-.css . أكدا heading-6 للعنوان والإجمالي، gap2 لعنوانه الفرعي، padding16 للتغطيات وفاصل بينهما فقط، التاريخ والإجمالي قرب الأسفل بلا فواصل مضافة، و420px/352px حسب عرض الشاشة. GeneralLayout العام في index-DNgGGOak.css يؤكد main800px وgap20px.

الأصول الزخرفية، وليست بطاقات هوية لأشخاص: https://webcdn.static.qic.online/qatar/life/images/classic/qid-front.svg وhttps://webcdn.static.qic.online/qatar/life/images/classic/qid-back.svg . وُطنت الصور والخطوط والاستيرادات ولا تُحمّل أصول من QIC أثناء عرض الصفحة المحلية.

## القوائم والتواريخ

أثبت reference-C3cKitKy.js وuseApi-C0udtrGI.js أن القوائم GET `/api/v2/life/referenceInfo` بمعامل أسماء قوائم فقط. نجح طلب مجهول بلا Cookies/Authorization أو بيانات شخصية:

https://qic.online/api/v2/life/referenceInfo?referenceInfo%5B%5D=maritalStatus&referenceInfo%5B%5D=nationality

وردت4 حالات اجتماعية و197 جنسية. نُسخت الحقول العامة اللازمة للعرض والبحث فقط في life-classic-personal-options.ts. حُفظت الأسماء العربية/الإنجليزية والترتيب والرموز الفارغة والمكررة كما هي، دون medicalKey أو «تصحيح» تخميني. لا طلب API عند الاستخدام؛ البحث والاختيار في DOM المحلي ثم يُنظفان عند المغادرة.

المصدر يؤكد male=1/female=2، بداية من اليوم حتى اليوم+364 يوماً، ونهاية start+364 يوماً. حقل التاريخ العربي `d MMMM yyyy` والإنجليزي `d MMM yyyy`، بينما مُنسق الفترة Ga يستخدم Intl month:short/day:numeric باللغتين. نص نهاية الصلاحية من policy_end_date، بتنسيق يوم ذي خانتين وشهر طويل. الكتابة الجزئية لا تُمسح؛ يُفسر تاريخ مكتمل DD.MM.YYYY أو DD/MM/YYYY ضمن الحدود ويُنسق عند الإكمال. تقويم الميلاد السابق يحتفظ بافتراضاته، وتذييل/حدود تاريخ الوثيقة اختيارية مستقلة.

## الشكل والحدود

ترتيب المصدر: الجنس span2؛ الاسم والحالة الاجتماعية؛ البداية والجنسية؛ البريد في العمود الأول؛ أمام/خلف البطاقة عمودياً بعرض كامل. الملخص يحتفظ بعنوان كلاسيك المرفق، واسم حد التغطية المختار كعنوان فرعي، وتغطيتين مطويتين، ومبلغ655.00ر.ق من الصورة مستقلاً عن الحد أو الأسعار السابقة. لا يُعاد حسابه ولا يُنسب إلى عرض حي.

نصوص التغطيات المفتوحة في هذا الملخص المستقل غير متوفرة في صورة المستخدم أو القالب الثابت، لأن الأصل يأخذها من عرض خدمة. لذلك لا يُنسخ وصف/مبلغ من حد سابق إلى مبلغ655؛ تظهر الفجوة بدلاً من معلومات مختلقة. عرض الهاتف متجاوب محلياً، وليس ادعاء مشاهدة نسخة أصلية حية لجميع أوضاع الهاتف/الإنجليزية.

الاسم والبريد والاختيارات محلية فقط، تُمسح عند الرجوع أو تبديل اللغة أو إزالة الصفحة؛ خصائص التحكم والملخص والقوائم تُعاد لحالتها الأصلية. مناطق البطاقة زينة بأزرار فقط، بلا input file أو قبول/قراءة/رفع ملفات. متابعة في هذه الصفحة تظهر حد الوصول ولا تنقل إلى مستفيد/دفع مخترع. لا saveLead أو quote أو هوية أو إصدار أو دفع. حفظ الدفعة منفصل عن النشر ويتطلب موافقة نشر جديدة.
