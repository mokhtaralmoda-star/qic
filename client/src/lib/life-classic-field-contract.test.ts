import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const adapter = readFileSync(
  new URL("./product-controls/life-health.ts", import.meta.url),
  "utf8"
);
const flow = readFileSync(
  new URL("../pages/OriginalFlowPage.tsx", import.meta.url),
  "utf8"
);

describe("Classic local field ownership and privacy contract", () => {
  it("does not restore a permanent protected-field DOB lock", () => {
    expect(adapter).toContain('markLocalDateField(dateInput, "date-of-birth"');
    expect(adapter).not.toContain("markProtectedField");
    expect(adapter).toContain("clearValidation(dateInput)");
    expect(adapter).toContain("clearValidation(phoneInput)");
  });
  it("keeps the generic persistent phone map outside Classic-owned fields", () => {
    expect(adapter).toContain(
      'field.setAttribute("data-local-phone-owner", "life-classic")'
    );
    expect(flow).toContain(
      'input[data-local-phone]:not([data-local-phone-owner="life-classic"])'
    );
    expect(adapter).toContain('base.removeAttribute("data-client-phone")');
    expect(adapter).toContain('phoneInput.placeholder = " "');
  });
  it("wires the source DOB icon/calendar and original header locale control with cleanup", () => {
    expect(adapter).toContain("installLifeClassicDatepicker(scope, dateInput");
    expect(adapter).toContain("listenerRemovals.push(cleanupDatepicker)");
    expect(adapter).toContain('[data-test="ar-lang-header"]');
    expect(adapter).toContain('[data-test="en-lang-header"]');
    expect(adapter).toContain('"data-original-flow-language"');
  });
  it("clears both fields and refuses form/quote submission even when validation passes", () => {
    expect(adapter).toContain('if (dateInput) dateInput.value = ""');
    expect(adapter).toContain('if (phoneInput) phoneInput.value = ""');
    expect(adapter).toContain("event.preventDefault()");
    expect(adapter).toContain("event.stopImmediatePropagation()");
    expect(adapter).not.toMatch(
      /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon)\b/
    );
  });
});
