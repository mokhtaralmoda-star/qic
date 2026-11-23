import type { BoatProductControlContext } from "./boat";
import { installBoatChoiceShell } from "./boat-choice-shell";
import { boatMarinaPath } from "./boat-marina";

export const BOAT_MATERIAL_ROUTE = "boat-yacht-insurance/boat-material";

export function boatMaterialPath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_MATERIAL_ROUTE}`;
}

/** Native hull choices are temporary DOM state, not provider material codes. */
export function installBoatMaterialControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  return installBoatChoiceShell(root, context, {
    productId: "boat-flow-material",
    marker: "material",
    backPath: boatMarinaPath(context.locale),
    onChoice: () =>
      context.onNotice(
        context.locale === "ar"
          ? "تم اختيار هيكل المركب محلياً فقط. الخطوة التالية في الأصل هي نوع المركب؛ لم تُنقل هذه الخطوة بعد، ولم يُرسل طلب أو رقم هاتف."
          : "Hull material selected locally only. The original next step is boat type; that screen has not been transferred yet. No request or phone number was sent."
      ),
  });
}
