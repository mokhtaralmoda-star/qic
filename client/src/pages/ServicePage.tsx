import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  LockKeyhole,
  ShieldCheck,
  Phone,
  Mail,
  RotateCcw,
} from "lucide-react";
import Home from "./Home";
import { localProducts, localeOf, routeWithoutLocale } from "@/lib/local-pages";

export default function ServicePage() {
  const [path, navigate] = useLocation();
  const locale = localeOf(path);
  const ar = locale === "ar";
  const route = routeWithoutLocale(path);
  const section = route.split("/")[0];
  const isClaims = section === "claims" || section === "insurance-claim";
  const isRenew = section === "insurance-renewal";
  const isLogin = section === "account";
  const isContacts = section === "contacts";
  const [selected, setSelected] = useState(() => {
    const hinted = route.includes("travel")
      ? "travel"
      : route.includes("home")
        ? "home"
        : route.includes("boat")
          ? "boat"
          : route.includes("accident") || route.includes("pab-claim")
            ? "accidents"
            : null;
    try {
      const stored = sessionStorage.getItem("qic-demo-claim-type");
      return (
        hinted ??
        (["car", "travel", "home", "boat", "accidents"].includes(stored ?? "")
          ? stored!
          : "car")
      );
    } catch {
      return hinted ?? "car";
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("qic-demo-claim-type", selected);
    } catch {
      /* Optional preference only. */
    }
  }, [selected]);
  const claimStage = route.endsWith("/demo/complete")
    ? 3
    : route.endsWith("/demo/review")
      ? 2
      : 1;
  const title = isClaims
    ? ar
      ? "المطالبات"
      : "Claims"
    : isRenew
      ? ar
        ? "تجديد التأمين"
        : "Renew policy"
      : isLogin
        ? ar
          ? "تسجيل الدخول"
          : "Login"
        : isContacts
          ? ar
            ? "تواصل معنا"
            : "Get in touch"
          : ar
            ? "الصفحة غير متاحة محلياً"
            : "Page not available locally";
  const Back = ar ? ArrowRight : ArrowLeft;
  const product =
    localProducts.find(item => item.id === selected) ?? localProducts[0];
  const choices = localProducts.filter(item =>
    ["car", "travel", "home", "boat", "accidents"].includes(item.id)
  );

  return (
    <Home
      title={`${title} — ${ar ? "نسخة تجريبية" : "Demo"}`}
      viewKey={path}
      showDemoNotice
      content={
        <main className="qic-service-page" id="main-content">
          <div className="qic-service-breadcrumb">
            <a href={`/${locale}`}>{ar ? "الرئيسية" : "Home"}</a>
            <span>/</span>
            <span>{title}</span>
          </div>
          <div className="qic-service-heading">
            <div className="qic-service-symbol">
              {isLogin ? (
                <LockKeyhole />
              ) : isRenew ? (
                <RotateCcw />
              ) : (
                <ShieldCheck />
              )}
            </div>
            <h1>{title}</h1>
          </div>
          {isLogin ? (
            <section className="qic-service-card qic-service-centered">
              <LockKeyhole size={48} />
              <h2>
                {ar
                  ? "واجهة عرض فقط، بدون تسجيل دخول فعلي"
                  : "An interface demo, without real sign-in"}
              </h2>
              <p>
                {ar
                  ? "هذه النسخة ليست خدمة قطر للتأمين الرسمية ولا تتصل بحسابات العملاء. لن نطلب كلمة مرور أو رقم هاتف أو رمز تحقق أو هوية. يمكنك استكشاف المنتجات وتسلسل العرض التجريبي داخل الموقع."
                  : "This recreation is not the official QIC service and does not connect to customer accounts. We will not ask for a password, phone number, verification code or identity document. Explore the products and demo journeys inside this site."}
              </p>
              <button
                className="qic-inner-button"
                onClick={() => navigate(`/${locale}`)}
              >
                {ar ? "استكشاف المنتجات" : "Explore products"}
              </button>
            </section>
          ) : isContacts ? (
            <section className="qic-service-contact-grid">
              <a className="qic-service-card" href="tel:8000742">
                <Phone />
                <h2>{ar ? "الهاتف الرسمي" : "Official phone"}</h2>
                <p dir="ltr">8 000 742</p>
              </a>
              <a className="qic-service-card" href="mailto:info@qic.com.qa">
                <Mail />
                <h2>{ar ? "البريد الرسمي" : "Official email"}</h2>
                <p>info@qic.com.qa</p>
              </a>
              <article className="qic-service-card">
                <ShieldCheck />
                <h2>{ar ? "خصوصيتك أولاً" : "Your privacy first"}</h2>
                <p>
                  {ar
                    ? "هذه نسخة واجهة تجريبية. التواصل أعلاه مع الشركة مباشرة، ولا تُرسل أي بيانات لها من هذا الموقع تلقائياً."
                    : "This is an interface recreation. The links above contact QIC directly; this site does not send information to the company automatically."}
                </p>
              </article>
            </section>
          ) : isClaims ? (
            <section className="qic-service-card">
              <ol className="qic-service-steps">
                {[
                  ar ? "نوع المطالبة" : "Claim type",
                  ar ? "المراجعة" : "Review",
                  ar ? "إنهاء العرض" : "Finish demo",
                ].map((label, i) => (
                  <li
                    key={label}
                    className={claimStage >= i + 1 ? "active" : ""}
                  >
                    <span>
                      {claimStage > i + 1 ? <Check size={15} /> : i + 1}
                    </span>
                    {label}
                  </li>
                ))}
              </ol>
              {claimStage === 1 ? (
                <>
                  <h2>
                    {ar
                      ? "اختر مثالاً لنوع المطالبة"
                      : "Choose a sample claim type"}
                  </h2>
                  <p>
                    {ar
                      ? "تسلسل تجريبي فقط، دون رفع مستندات أو إدخال بيانات حوادث أو أشخاص."
                      : "A demo journey only, without uploading documents or entering real incident or personal details."}
                  </p>
                  <div className="qic-service-product-grid">
                    {choices.map(item => (
                      <button
                        key={item.id}
                        className={`qic-service-product ${selected === item.id ? "selected" : ""}`}
                        onClick={() => setSelected(item.id)}
                      >
                        <img src={item.image} alt="" />
                        <strong>{item.title[locale]}</strong>
                        {selected === item.id ? (
                          <CircleCheck size={20} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <button
                    className="qic-inner-button"
                    onClick={() => navigate(`/${locale}/claims/demo/review`)}
                  >
                    {ar ? "متابعة العرض" : "Continue demo"}
                  </button>
                </>
              ) : claimStage === 2 ? (
                <>
                  <h2>
                    {ar ? "مراجعة المثال التجريبي" : "Review the demo example"}
                  </h2>
                  <div className="qic-service-summary">
                    <span>{ar ? "نوع التغطية" : "Coverage type"}</span>
                    <strong>{product.title[locale]}</strong>
                    <span>
                      {ar ? "المستندات والبيانات" : "Documents & data"}
                    </span>
                    <strong>
                      {ar
                        ? "غير مطلوبة في نسخة العرض"
                        : "Not requested in this demo"}
                    </strong>
                  </div>
                  <p>
                    {ar
                      ? "لن تُرسل مطالبة ولن يصدر رقم متابعة. لإرسال مطالبة فعلية يلزم التكامل الرسمي مع شركة التأمين."
                      : "No claim will be submitted and no tracking number will be issued. A real claim requires an official integration with the insurer."}
                  </p>
                  <div className="qic-service-actions">
                    <button
                      className="qic-inner-button qic-inner-secondary"
                      onClick={() => navigate(`/${locale}/claims`)}
                    >
                      <Back size={18} />
                      {ar ? "السابق" : "Back"}
                    </button>
                    <button
                      className="qic-inner-button"
                      onClick={() =>
                        navigate(`/${locale}/claims/demo/complete`)
                      }
                    >
                      {ar ? "إنهاء تجربة العرض" : "Finish demo journey"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="qic-service-centered">
                  <CircleCheck size={56} />
                  <h2>{ar ? "اكتملت تجربة العرض" : "Demo journey complete"}</h2>
                  <p>
                    {ar
                      ? "لم تُرسل أي مطالبة ولم تُجمع مستندات أو بيانات شخصية. هذه ليست مطالبة حقيقية."
                      : "No claim was submitted and no documents or personal data were collected. This is not a real claim."}
                  </p>
                  <button
                    className="qic-inner-button"
                    onClick={() => navigate(`/${locale}`)}
                  >
                    {ar ? "العودة للرئيسية" : "Back to homepage"}
                  </button>
                </div>
              )}
            </section>
          ) : isRenew ? (
            <section className="qic-service-card">
              <h2>
                {ar ? "استكشف تجربة تجديد التأمين" : "Explore the renewal demo"}
              </h2>
              <p>
                {ar
                  ? "اختر المنتج للمتابعة إلى الاختيارات والمراجعة وإنهاء العرض داخل الموقع. لا نطلب رقم وثيقة أو هوية ولا نجري تجديداً فعلياً."
                  : "Select a product to continue through options, review and demo completion inside this site. We do not request a policy or identity number and no real policy is renewed."}
              </p>
              <div className="qic-service-product-grid">
                {choices.map(item => (
                  <a
                    key={item.id}
                    className="qic-service-product"
                    href={`/${locale}/${item.route}/demo/1`}
                  >
                    <img src={item.image} alt="" />
                    <strong>{item.title[locale]}</strong>
                  </a>
                ))}
              </div>
            </section>
          ) : (
            <section className="qic-service-card">
              <p>
                {ar
                  ? "هذه الوجهة ليست من صفحات المنتجات المنقولة حتى الآن. يمكنك العودة إلى الصفحات المحلية دون مغادرة الموقع."
                  : "This destination is not one of the recreated product pages yet. You can return to the local pages without leaving this site."}
              </p>
              <a className="qic-inner-button" href={`/${locale}`}>
                {ar ? "العودة للرئيسية" : "Back to homepage"}
              </a>
            </section>
          )}
        </main>
      }
    />
  );
}
