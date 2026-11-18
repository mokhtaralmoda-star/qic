export type BillsLocale = "ar" | "en";

export interface BillsControlsContext {
  locale: BillsLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export interface BillsPrivacyCopy {
  text: string;
  linkText: string;
  targetBlank: boolean;
}

export const BILLS_PRIVACY_URL =
  "https://qic.online/pdf/QIC_Data_Privacy_Notice.pdf";

const PRIVACY_COPY: Record<BillsLocale, BillsPrivacyCopy> = {
  ar: {
    text: "المتابعة تعني موافقتك على",
    linkText: "سياسة الخصوصية",
    targetBlank: false,
  },
  en: {
    text: "By continuing, you agree to our",
    linkText: "Privacy Policy",
    targetBlank: true,
  },
};

type Cleanup = () => void;

const installedRoots = new WeakMap<HTMLElement, Cleanup>();

export function billsPrivacyCopy(locale: BillsLocale): BillsPrivacyCopy {
  return PRIVACY_COPY[locale];
}

/** Accept the local product route, with or without a locale prefix/query. */
export function isBillsProductRoute(route: string): boolean {
  const path = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "");
  return (
    path === "bills" ||
    path === "product/bill-protect" ||
    path === "ar/product/bill-protect" ||
    path === "en/product/bill-protect"
  );
}

function findBillsScope(root: HTMLElement): HTMLElement | null {
  if (root.matches('main[data-product-id="bills"]')) return root;
  return root.querySelector<HTMLElement>('main[data-product-id="bills"]');
}

function createPrivacyElement(
  form: HTMLElement,
  locale: BillsLocale
): HTMLElement {
  const document = form.ownerDocument;
  const copy = billsPrivacyCopy(locale);
  const privacy = document.createElement("div");
  privacy.className = "form-car__privacy";
  privacy.dataset.vDd5c3cb6 = "";
  privacy.dataset.localBillsPrivacy = "true";

  const paragraph = document.createElement("p");
  paragraph.append(document.createTextNode(`${copy.text} `));

  const link = document.createElement("a");
  link.href = BILLS_PRIVACY_URL;
  link.textContent = copy.linkText;
  if (copy.targetBlank) {
    link.rel = "noopener";
    link.target = "_blank";
    paragraph.append(link, document.createTextNode("\u00a0"));
  } else {
    paragraph.append(link);
  }

  privacy.append(paragraph);
  return privacy;
}

/**
 * Restore the source-backed Bill Protect privacy copy without touching the
 * existing callback/phone adapter. The public source contains one inline
 * callback gate, not a plan, quote, payment, OTP, or success flow.
 */
export function installBillsControls(
  root: HTMLElement,
  context: BillsControlsContext
): Cleanup {
  const previous = installedRoots.get(root);
  if (previous) previous();

  if (context.route && !isBillsProductRoute(context.route)) return () => {};

  const scope = findBillsScope(root);
  if (!scope) return () => {};

  const form = scope.querySelector<HTMLElement>(
    '.form-car.row-group.position_scroll.is_bill, .form-car.is_bill'
  );
  if (!form) return () => {};

  // Home/source-product-dialogs own callback validation and local boundary
  // notices. This adapter intentionally does not add a competing listener.
  void context.navigate;
  void context.onNotice;

  const existingPrivacy = form.querySelector<HTMLElement>(
    ".form-car__privacy"
  );
  let inserted: HTMLElement | null = null;
  if (!existingPrivacy) {
    inserted = createPrivacyElement(form, context.locale);
    form.append(inserted);
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    inserted?.remove();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
