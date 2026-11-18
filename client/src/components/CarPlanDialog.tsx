import { useEffect, useId, useRef, type MouseEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  Settings,
  X,
} from "lucide-react";

import "./car-plan-dialog.css";

export type CarPlan = "comprehensive" | "tpl";
export type CarPlanLocale = "ar" | "en";

export interface CarPlanDialogImages {
  comprehensive?: string;
  tpl?: string;
}

export interface CarPlanDialogProps {
  open: boolean;
  locale: CarPlanLocale;
  onClose: () => void;
  onSelect: (plan: CarPlan) => void;
  onVehicleFirst: () => void;
  images?: CarPlanDialogImages;
}

type PlanCopy = {
  label: string;
  title: string;
  subtitle: string;
};

const DEFAULT_IMAGES: Required<CarPlanDialogImages> = {
  comprehensive: "/qic-product-assets/car-plan-comprehensive.png",
  tpl: "/qic-product-assets/car-plan-tpl.png",
};

const COPY: Record<
  CarPlanLocale,
  {
    title: string;
    subtitle: string;
    choose: string;
    or: string;
    vehicleFirst: string;
    close: string;
    planGroup: string;
    comprehensive: PlanCopy;
    tpl: PlanCopy;
    benefits: [string, string, string];
    notice: string;
  }
> = {
  ar: {
    title: "اختر خطة تأمينك",
    subtitle: "يمكنك تغييرها لاحقاً",
    choose: "اختر",
    or: "أو",
    vehicleFirst: "أدخل معلومات السيارة أولاً",
    close: "إغلاق",
    planGroup: "خطط التأمين المتاحة",
    comprehensive: {
      label: "تأمين كامل",
      title: "التأمين الشامل",
      subtitle:
        "يغطي الأضرار التي تلحق بسيارتك والسيارات الأخرى. صالح لتسجيل الاستمارة",
    },
    tpl: {
      label: "الحد الأدنى الإلزامي",
      title: "التأمين ضد الغير",
      subtitle:
        "يغطي الأضرار التي تلحق بالسيارات الأخرى فقط. صالح لتسجيل الاستمارة",
    },
    benefits: ["ورش إصلاح موثوقة", "قطع غيار أصلية", "نحن نتولى الإصلاحات"],
    notice: "نسخة واجهة غير رسمية — بلا إرسال بيانات",
  },
  en: {
    title: "Choose your insurance plan",
    subtitle: "You can change it later",
    choose: "Choose",
    or: "Or",
    vehicleFirst: "Enter car information first",
    close: "Close",
    planGroup: "Available insurance plans",
    comprehensive: {
      label: "Full coverage",
      title: "Comprehensive plan",
      subtitle:
        "Covers damage to your car and other cars. Valid for vehicle registration",
    },
    tpl: {
      label: "Mandatory minimum",
      title: "Third-party liability (TPL)",
      subtitle:
        "Covers damage to other cars only. Valid for vehicle registration",
    },
    benefits: [
      "Trusted repair workshops",
      "Original spare parts",
      "We handle the repairs",
    ],
    notice: "Unofficial interface recreation — no data sent",
  },
};

function PlanBadge({ plan, children }: { plan: CarPlan; children: string }) {
  return (
    <span className={`qic-car-plan__badge qic-car-plan__badge--${plan}`}>
      {children}
    </span>
  );
}

function Benefit({
  icon: Icon,
  children,
}: {
  icon: typeof Car;
  children: string;
}) {
  return (
    <span className="qic-car-plan__benefit">
      <Icon size={16} strokeWidth={2.1} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

export default function CarPlanDialog({
  open,
  locale,
  onClose,
  onSelect,
  onVehicleFirst,
  images,
}: CarPlanDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = `qic-car-plan-title-${useId().replace(/:/g, "")}`;
  const descriptionId = `qic-car-plan-description-${useId().replace(/:/g, "")}`;
  const copy = COPY[locale];
  const isArabic = locale === "ar";
  const assets = { ...DEFAULT_IMAGES, ...images };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        const activeElement = document.activeElement;
        openerRef.current =
          activeElement instanceof HTMLElement ? activeElement : null;
        dialog.showModal();
      }

      window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    if (dialog.open) dialog.close();

    const opener = openerRef.current;
    openerRef.current = null;
    if (opener?.isConnected) {
      window.requestAnimationFrame(() => opener.focus({ preventScroll: true }));
    }
  }, [open]);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const renderPlan = (plan: CarPlan) => {
    const planCopy = copy[plan];
    const isComprehensive = plan === "comprehensive";

    return (
      <article
        className={`car-plans__item car-plans__item--${plan}${
          isComprehensive ? " focus" : ""
        }`}
      >
        <div className="car-plans__item-content">
          <div className="car-plans__item-label">
            <PlanBadge plan={plan}>{planCopy.label}</PlanBadge>
          </div>

          <div className="car-plans__item-title">
            <h2>{planCopy.title}</h2>
            <p>{planCopy.subtitle}</p>
          </div>

          {isComprehensive ? (
            <div
              className="car-plans__item-badges"
              aria-label={
                locale === "ar"
                  ? "مزايا التأمين الشامل"
                  : "Comprehensive benefits"
              }
            >
              <Benefit icon={Car}>{copy.benefits[0]}</Benefit>
              <Benefit icon={Settings}>{copy.benefits[1]}</Benefit>
              <Benefit icon={CheckCircle2}>{copy.benefits[2]}</Benefit>
            </div>
          ) : null}

          <button
            className="car-plans__item-button"
            type="button"
            onClick={() => onSelect(plan)}
          >
            {copy.choose}
          </button>
        </div>

        <picture aria-hidden="true">
          <img src={assets[plan]} alt="" />
        </picture>
      </article>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      className="qic-car-plan car-plans-popup"
      dir={isArabic ? "rtl" : "ltr"}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      <section className="qic-car-plan__panel ds-modal__root" role="document">
        <button
          ref={closeButtonRef}
          className="qic-car-plan__close"
          type="button"
          aria-label={copy.close}
          onClick={onClose}
        >
          <X size={24} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <header className="ds-modal__header qic-car-plan__header">
          <h1 className="ds-modal__header-title" id={titleId}>
            {copy.title}
          </h1>
          <div className="ds-modal__header-subtitle" id={descriptionId}>
            {copy.subtitle}
          </div>
        </header>

        <div
          className="ds-modal__content qic-car-plan__content"
          role="group"
          aria-label={copy.planGroup}
        >
          <div className="car-plans__list">
            {renderPlan("comprehensive")}
            {renderPlan("tpl")}
          </div>

          <div className="car-plans__divider" aria-hidden="true">
            <div />
            <div>{copy.or}</div>
            <div />
          </div>

          <div className="car-plans__buttons">
            <button
              className="car-plans__item-button car-plans__vehicle-button"
              type="button"
              onClick={onVehicleFirst}
            >
              <span>{copy.vehicleFirst}</span>
              {isArabic ? (
                <ArrowLeft size={18} aria-hidden="true" />
              ) : (
                <ArrowRight size={18} aria-hidden="true" />
              )}
            </button>
            <button
              className="car-plans__item-close"
              type="button"
              onClick={onClose}
            >
              {copy.close}
            </button>
          </div>
        </div>

        <p className="qic-car-plan__notice" role="note">
          {copy.notice}
        </p>
      </section>
    </dialog>
  );
}
