# إصلاح بطل الحياة والصحة — 19 نوفمبر2026

المصدران العامان: https://qic.online/ar/life-health-protection وhttps://qic.online/en/life-health-protection. تأكدت مهمة مستقلة في متصفح معزول بلا حساب أو إرسال من اكتمال `.unified-offer` وعدم وجود skeleton، ومطابقة القوالب المرصودة السابقة في `reference/flow-captures/life-health/life-health/{01-arabic-life-health-public,02-english-life-health-public}.html`.

النسخة المحلية قبل الإصلاح تحتفظ بلوحة `unified-offer__wrapper--skeleton` من لقطة SSR، ولا تشغّل hydration الخاص بالمصدر. ارتفاع القسم المنشور714px، وبداخله صفر عناوين وصفر أزرار وصفر صور؛ بطاقات المنتجات الست الأخرى موجودة أسفله. لا يمثل الفراغ انتظار ملف CSS، فلا يُعالج بإخفاء loader أو تقليل الارتفاع عشوائياً.

العربية: «أمّن كل جوانب حياتك في مكان واحد»، «احمي صحتك ودخلك ومستقبل عائلتك ابتداءً من225 ر.ق سنويًا»، «استكشاف المنتجات». الإنجليزية: `Insure every aspect\nof life in one place` و`Protect your health, income, or your family’s future from QAR 225/year` و`Explore products`. الرقم225 نص تسويقي عام في المصدر، لا سعر طلب مستخدم أو تسعير حي. scope البطل993169af والزر94fa2a1c، والـQLM badge scope48fea9ff. الصورة الأصلية هي https://portal.static.qic.online/13eb2dba/_qatarnuxt/background-lg.D9WVjtzo.jpg، والشعار SVG منشور inline. لا فيديو داخل البطل المرصود بهذه الحالة.

أعيد فقط DOM البطل المكتمل، ونُقّح من scripts/قيم المدخلات/سمات الأداة قبل حفظه. بقي CSS المصدر الحالي والستة أقسام وروابطها كما هي. يستخدم زر الاستكشاف معالج scroll المحلي الموجود إلى medical-products؛ لا يستدعي نموذجاً أو خدمة أو تسعيراً. توطّنت الصورة مع خريطة الأصل في manifest. CSS البطل الموجود يأتي من life-health-protection.BDZFv8ZU.css، لا تصميم جديد. لا خادم/DB/أسرار/نشر تلقائي. حفظ هذا الإصلاح لا يحدّث الرابط المنشور حتى يطلب المستخدم نشره؛ موافقة نشر الزوار السابقة كانت لذلك التصحيح وحده.
