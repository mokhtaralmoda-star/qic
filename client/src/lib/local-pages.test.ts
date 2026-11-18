import { describe, expect, it, vi } from "vitest";
import {
  changeLocalePath,
  localHref,
  localProducts,
  productForPath,
  routeWithoutLocale,
} from "./local-pages";

vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});

describe("local product routing", () => {
  it("declares all fifteen circled product destinations", () => {
    expect(localProducts).toHaveLength(15);
    expect(new Set(localProducts.map(product => product.route)).size).toBe(15);
  });
  it("keeps every product and all demo steps local in both languages", () => {
    for (const locale of ["ar", "en"] as const) {
      for (const product of localProducts) {
        for (const suffix of [
          "",
          "/demo/1",
          "/demo/2",
          "/demo/3",
          "/demo/complete",
        ]) {
          const path = `/${locale}/${product.route}${suffix}`;
          expect(localHref(`https://qic.online${path}`, locale)).toBe(path);
          expect(productForPath(path)?.id).toBe(product.id);
        }
      }
    }
  });
  it("preserves the current nested page and step when switching language", () => {
    expect(changeLocalePath("/ar/product/school-fees/demo/3", "en")).toBe(
      "/en/product/school-fees/demo/3"
    );
    expect(changeLocalePath("/en/travel/hotels", "ar")).toBe(
      "/ar/travel/hotels"
    );
    expect(changeLocalePath("/", "en")).toBe("/en");
    expect(routeWithoutLocale("/ar/car-insurance/")).toBe("car-insurance");
  });
  it("localizes renewal, claims, login explanation and contacts", () => {
    for (const path of [
      "/ar/insurance-renewal",
      "/en/claims/motor",
      "/ar/insurance-claim/travel",
      "/ar/account/login",
      "/en/contacts",
    ])
      expect(localHref(`https://qic.online${path}`, "ar")).toBe(path);
  });
  it("does not disguise external services or unsafe schemes as local", () => {
    for (const path of [
      "/en/car-insurance/demo/foo",
      "/en/car-insurance/demo/1/extra",
    ]) {
      expect(productForPath(path)).toBeUndefined();
      expect(localHref(`https://qic.online${path}`, "en")).toBeNull();
    }
    for (const path of [
      "/en/accounting",
      "/en/claims-old",
      "/en/contacts-old",
      "/en/insurance-renewal-old",
    ])
      expect(localHref(`https://qic.online${path}`, "en")).toBeNull();
    expect(
      localHref("https://other.example/en/car-insurance", "en")
    ).toBeNull();
    expect(localHref("mailto:info@qic.com.qa", "en")).toBeNull();
    expect(localHref("javascript:alert(1)", "en")).toBeNull();
    expect(localHref("https://qic.online/en/blog", "en")).toBeNull();
  });
});
