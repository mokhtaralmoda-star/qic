import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { AccidentsControlContext } from "./accidents";
import {
  accidentsPlansBackPath,
  accidentsPlansPath,
  installAccidentsPlansControls,
} from "./accidents-plans";
import {
  ACCIDENTS_PLAN_700_GROUPS,
  ACCIDENTS_PLAN_OPTIONS,
  formatAccidentsPlanPrice,
} from "./accidents-plans-data";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-payment-select-plan.html`,
      import.meta.url
    ),
    "utf8"
  );

const expectedGroups = [
  ["accidental-death", 500000],
  ["paralysis", 250000],
  ["permanent-total-disability", 150000],
  ["loss-of-body-organs-or-parts", 12500],
  ["third-degree-burns", 30000],
  ["fractures-and-limb-dislocation", 5000],
] as const;

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

function key(element: Element, keyName: string): void {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: keyName,
    })
  );
}

function fixture(locale: "ar" | "en" = "en"): HTMLElement {
  const root = document.createElement("main");
  root.innerHTML = read(locale);
  return root;
}

function context(
  locale: "ar" | "en",
  navigate = vi.fn(),
  onNotice = vi.fn()
): AccidentsControlContext {
  return {
    locale,
    route: `/${locale}/personal-accident-insurance/payment-select-plan`,
    navigate,
    onNotice,
  };
}

describe("accident plan source-bounded data", () => {
  it("contains exactly the three observed prices with explicit local references", () => {
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.price)).toEqual([
      700, 400, 200,
    ]);
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.localReference)).toEqual(
      ["local-reference-700", "local-reference-400", "local-reference-200"]
    );
    expect(
      ACCIDENTS_PLAN_OPTIONS.every(
        option => option.sourceStatus === "screenshot-observed-price-only"
      )
    ).toBe(true);
    expect(JSON.stringify(ACCIDENTS_PLAN_OPTIONS)).not.toContain("schemecode");
  });

  it("keeps only the six screenshot-verified 700 groups, in observed order", () => {
    expect(
      ACCIDENTS_PLAN_700_GROUPS.map(group => [
        group.id,
        group.observedGroupAmount,
      ])
    ).toEqual(expectedGroups);
    expect(ACCIDENTS_PLAN_700_GROUPS).toHaveLength(6);
    expect(
      ACCIDENTS_PLAN_700_GROUPS.every(
        group =>
          group.sourceStatus === "screenshot-verified-700-heading-and-amount" &&
          group.translationStatus === "local-translation-not-api-verified"
      )
    ).toBe(true);
    expect(
      ACCIDENTS_PLAN_700_GROUPS.every(group => group.observedGroupAmount > 0)
    ).toBe(true);
  });

  it("does not extrapolate group details to the unverified 400/200 options", () => {
    expect(
      ACCIDENTS_PLAN_OPTIONS.filter(option => option.price !== 700)
    ).toEqual([
      expect.objectContaining({
        price: 400,
        detailsStatus: "unavailable-runtime-payload",
      }),
      expect.objectContaining({
        price: 200,
        detailsStatus: "unavailable-runtime-payload",
      }),
    ]);
    expect(
      ACCIDENTS_PLAN_700_GROUPS.every(group => !("benefits" in group))
    ).toBe(true);
  });

  it("uses source-style whole-number price formatting and local paths only", () => {
    expect(formatAccidentsPlanPrice(500000)).toBe("500,000");
    expect(formatAccidentsPlanPrice(12500)).toBe("12,500");
    expect(accidentsPlansPath("ar")).toBe(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(accidentsPlansBackPath("en")).toBe(
      "/en/personal-accident-insurance/user-contacts"
    );
    expect(accidentsPlansPath("en")).not.toMatch(/[?#]/);
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("accident plan native DOM controller", () => {
  it("starts at 700 with all accordions collapsed and supports click/keyboard toggles", () => {
    const root = fixture();
    document.body.appendChild(root);
    const dispose = installAccidentsPlansControls(root, context("en"));
    const groups = root.querySelector<HTMLElement>(".selectPlan_pab")!;
    const first = root.querySelector<HTMLElement>(".accordion-item")!;
    const header = first.querySelector<HTMLElement>(".accordion-header")!;
    const content = first.querySelector<HTMLElement>(".accordion-content")!;
    expect(groups.dataset.selectedPlan).toBe("700");
    expect(
      Array.from(root.querySelectorAll(".accordion-header")).every(
        node => node.getAttribute("aria-expanded") === "false"
      )
    ).toBe(true);
    expect(content.style.display).toBe("none");

    click(header);
    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect(header.querySelector(".icon")?.getAttribute("aria-hidden")).toBe(
      "false"
    );
    expect(content.style.display).toBe("");
    key(header, " ");
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(content.style.display).toBe("");
    dispose();
    root.remove();
  });

  it("switches 400/200 to an explicit unavailable panel without carrying over 700 groups", () => {
    const root = fixture();
    document.body.appendChild(root);
    const dispose = installAccidentsPlansControls(root, context("en"));
    const groups = root.querySelector<HTMLElement>(".selectPlan_pab")!;
    const unavailable = root.querySelector<HTMLElement>(
      "[data-plan-unavailable]"
    )!;
    const radio400 = root.querySelector<HTMLInputElement>("#1-scheme")!;
    radio400.checked = true;
    radio400.dispatchEvent(
      new Event("change", { bubbles: true, cancelable: true })
    );
    expect(groups.style.display).toBe("none");
    expect(unavailable.style.display).toBe("");
    expect(unavailable.textContent).toContain("700 data is not reused");
    expect(unavailable.textContent).toContain("policy-PDF mapping");

    const radio700 = root.querySelector<HTMLInputElement>("#0-scheme")!;
    radio700.checked = true;
    radio700.dispatchEvent(
      new Event("change", { bubbles: true, cancelable: true })
    );
    expect(groups.style.display).toBe("");
    expect(unavailable.style.display).toBe("none");
    dispose();
    root.remove();
  });

  it("guards submit at the local quote boundary, navigates back to contacts, and restores markup", () => {
    const root = fixture("ar");
    document.body.appendChild(root);
    const initial =
      root.querySelector<HTMLFormElement>("form.boxForm_step5")!.innerHTML;
    const navigate = vi.fn();
    const onNotice = vi.fn();
    const dispose = installAccidentsPlansControls(
      root,
      context("ar", navigate, onNotice)
    );
    click(root.querySelector<HTMLButtonElement>("button.mainBtn")!);
    expect(navigate).not.toHaveBeenCalled();
    expect(onNotice).toHaveBeenCalledWith(expect.stringContaining("عرض السعر"));
    click(root.querySelector<HTMLElement>(".return_rr")!);
    expect(navigate).toHaveBeenCalledWith(
      "/ar/personal-accident-insurance/user-contacts"
    );

    click(root.querySelector<HTMLElement>(".accordion-header")!);
    const oldRadio = root.querySelector<HTMLInputElement>("#1-scheme")!;
    oldRadio.checked = true;
    oldRadio.dispatchEvent(new Event("change", { bubbles: true }));
    dispose();
    const form = root.querySelector<HTMLFormElement>("form.boxForm_step5")!;
    expect(form.innerHTML).toBe(initial);
    expect(root.querySelector<HTMLInputElement>("#0-scheme")?.checked).toBe(
      true
    );
    expect(root.querySelector<HTMLInputElement>("#1-scheme")?.checked).toBe(
      false
    );
    expect(
      Array.from(root.querySelectorAll(".accordion-header")).every(
        node => node.getAttribute("aria-expanded") === "false"
      )
    ).toBe(true);
    root.remove();
  });
});
