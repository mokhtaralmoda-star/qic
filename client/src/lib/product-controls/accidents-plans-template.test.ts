import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-payment-select-plan.html`,
      import.meta.url
    ),
    "utf8"
  );

const tags = (html: string, name: string): string[] =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];

const arrowPath =
  "M3.29289 6.29289C3.68342 5.90237 4.31658 5.90237 4.70711 6.29289L10 11.5858L15.2929 6.29289C15.6834 5.90237 16.3166 5.90237 16.7071 6.29289C17.0976 6.68342 17.0976 7.31658 16.7071 7.70711L10.7071 13.7071C10.3166 14.0976 9.68342 14.0976 9.29289 13.7071L3.29289 7.70711C2.90237 7.31658 2.90237 6.68342 3.29289 6.29289Z";
const nextPath =
  "M12.7071 4.79289C12.3166 4.40237 11.6834 4.40237 11.2929 4.79289C10.9024 5.18342 10.9024 5.81658 11.2929 6.20711L16.5858 11.5H5C4.44772 11.5 4 11.9477 4 12.5C4 13.0523 4.44772 13.5 5 13.5H16.5858L11.2929 18.7929C10.9024 19.1834 10.9024 19.8166 11.2929 20.2071C11.6834 20.5976 12.3166 20.5976 12.7071 20.2071L19.7071 13.2071C20.0976 12.8166 20.0976 12.1834 19.7071 11.7929L12.7071 4.79289Z";

const groupCopy = {
  ar: [
    ["الوفاة جراء حادث", "500,000"],
    ["الشلل", "250,000"],
    ["العجز الكلي الدائم", "150,000"],
    ["فقدان أعضاء الجسم / أجزاء من الجسم", "12,500"],
    ["الحروق من الدرجة الثالثة", "30,000"],
    ["الكسور وخلع الأطراف", "5,000"],
  ],
  en: [
    ["Death due to an accident", "500,000"],
    ["Paralysis", "250,000"],
    ["Permanent total disability", "150,000"],
    ["Loss of body organs / parts of the body", "12,500"],
    ["Third-degree burns", "30,000"],
    ["Fractures and dislocation of limbs", "5,000"],
  ],
} as const;

describe("native accidents payment-select-plan templates", () => {
  it.each(["ar", "en"] as const)(
    "keeps %s in the native shell with the exact source-style plan DOM",
    locale => {
      const html = read(locale);
      const main = tags(html, "main")[0] ?? "";
      const page = tags(html, "section").find(tag =>
        tag.includes("pab-payment-select-plan")
      );
      expect(main).toContain(
        `data-product-id="accidents-flow-payment-select-plan" data-original-flow-product="accidents" data-original-flow-locale="${locale}"`
      );
      expect(main).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(main).toContain(`lang="${locale}"`);
      expect(page).toContain(
        `class="page-inbound${locale === "ar" ? " rtl" : ""} pab-payment-select-plan" locale="${locale}"`
      );
      expect(html).toContain('class="boxForm paymentForm"');
      expect(html).toContain('data-v-5d23af8b=""');
      expect(html).toContain('class="boxForm_header"');
      expect(html).toContain('class="boxForm_step5"');
      expect(html).toContain('data-safe-render-only=""');
      expect(html).not.toContain('class="progress"');
      expect(html).not.toContain("scale-progress");
      expect(html).toContain('class="conctactUs"');
      expect(html).toContain('data-native-help-inert=""');
      expect(html).toContain('inert=""');
      expect(html).toContain(
        locale === "ar" ? "هل تحتاج مساعدة؟ اتصل بنا" : "Need Help? Contact Us"
      );
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps %s to the three local references and six observed 700 headings",
    locale => {
      const html = read(locale);
      const radioInputs = tags(html, "input").filter(tag =>
        tag.includes('name="policyPrice"')
      );
      expect(radioInputs).toHaveLength(3);
      expect(radioInputs[0]).toContain('id="0-scheme"');
      expect(radioInputs[0]).toContain('value="local-reference-700"');
      expect(radioInputs[0]).toContain('checked="checked"');
      expect(radioInputs[1]).toContain('id="1-scheme"');
      expect(radioInputs[1]).toContain('value="local-reference-400"');
      expect(radioInputs[2]).toContain('id="2-scheme"');
      expect(radioInputs[2]).toContain('value="local-reference-200"');
      expect(html).not.toContain("schemecode");
      expect(html).not.toContain("getpabquote");
      expect(html).not.toContain("fullPrice");

      for (const [heading, amount] of groupCopy[locale]) {
        expect(html).toContain(heading);
        expect(html).toContain(amount);
      }
      expect(html.match(/class="accordion-item"/g) ?? []).toHaveLength(6);
      expect(
        html.match(
          /data-local-translation="local-translation-not-api-verified"/g
        ) ?? []
      ).toHaveLength(6);
      expect(html.match(/class="accordion-content"/g) ?? []).toHaveLength(6);
      expect(html.match(/style="display: none;"/g) ?? []).toHaveLength(7);
      expect(html).not.toMatch(
        /class="accordion-content"[^>]*\bhidden(?:="hidden"|="")?/i
      );
      expect(html).toContain(
        locale === "ar"
          ? "لا نثبت حداً فردياً للتغطية هنا"
          : "no individual coverage limit is asserted here"
      );
      expect(html).toContain(
        locale === "ar"
          ? "لا نعيد استخدام بيانات خطة 700 ولا ندّعي مطابقة ملف الوثيقة"
          : "the 700 data is not reused and no policy-PDF mapping is asserted"
      );
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps %s safe from source actions, private inputs, and non-native embeds",
    locale => {
      const html = read(locale);
      expect(html.match(/<form\b/gi) ?? []).toHaveLength(1);
      expect(tags(html, "button")).toHaveLength(1);
      expect(html).not.toMatch(
        /<script|<noscript|<iframe|<object|\son\w+\s*=|\saction=|\sformaction=/i
      );
      expect(html).not.toMatch(/\b(?:href|src)=["']https?:\/\//i);
      expect(html).not.toMatch(
        /\b(?:email|telephone|callingCode|acceptCheck|qid|passport|dateOfBirth)\b/i
      );
      expect(
        tags(html, "input").every(input => input.includes('type="radio"'))
      ).toBe(true);
      expect(html).toContain('class="btn mainBtn" type="button"');
      expect(html).toContain('data-v-ed70c6f6=""');
      expect(html).toContain(`d="${nextPath}"`);
      expect(html.split(`d="${arrowPath}"`)).toHaveLength(7);
      expect(html).not.toContain("100%");
      expect(html).not.toContain("discount");
    }
  );
});
