import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  SCHOOL_PORTAL_MESSAGES,
  SCHOOL_REQUIRED_VALIDATION_MESSAGES,
  SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR,
  schoolBackPath,
  schoolCalendarDays,
  schoolDisplayDateToIso,
  schoolIsoToDisplayDate,
  schoolQuerySuffix,
  schoolValidationMessages,
} from "./school";

describe("school source-local adapter helpers", () => {
  it("preserves only the source continuation keys", () => {
    expect(
      schoolQuerySuffix(
        "?typeOfSchooling=01&instituteName=Example%20school&sumInsured=30000&policyFromDate=2026-12-02T00%3A00%3A00.000Z&parentName=private&phone=%2B97412345678"
      )
    ).toBe(
      "?typeOfSchooling=01&instituteName=Example+school&sumInsured=30000&policyFromDate=2026-12-02T00%3A00%3A00.000Z"
    );
    expect(schoolBackPath("en", "?phone=private&sumInsured=45000")).toBe(
      "/en/school-fees/about?sumInsured=45000"
    );
  });

  it("parses and formats the source DD/MM/YYYY text shape without rollover", () => {
    expect(schoolDisplayDateToIso("02/12/2026")).toBe("2026-12-02");
    expect(schoolDisplayDateToIso("31/02/2026")).toBeNull();
    expect(schoolDisplayDateToIso("2/12/2026")).toBeNull();
    expect(schoolIsoToDisplayDate("2026-12-02")).toBe("02/12/2026");
    expect(schoolIsoToDisplayDate("2026-2-02")).toBeNull();
  });

  it("uses the source calendar's current-day lower bound and 2030 upper bound", () => {
    const days = schoolCalendarDays(2026, 10, "2026-11-18", "2030-12-31");
    const first = days.find(day => day.iso === "2026-11-17");
    const current = days.find(day => day.iso === "2026-11-18");
    const last = days.find(day => day.iso === "2026-11-30");
    expect(first?.selectable).toBe(false);
    expect(current).toMatchObject({ selectable: true, today: true, day: 18 });
    expect(last?.selectable).toBe(true);
    expect(
      schoolCalendarDays(2031, 0, "2026-11-18", "2030-12-31")[0]?.selectable
    ).toBe(false);
  });

  it("keeps the exact captured empty personal-details messages", () => {
    expect(SCHOOL_REQUIRED_VALIDATION_MESSAGES).toEqual([
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Fill in the field",
      "Invalid format",
      "Fill in the field",
    ]);
  });

  it("uses only published portal Arabic values for the generic school controls", () => {
    expect(SCHOOL_PORTAL_MESSAGES.ar).toMatchObject({
      back: "عودة",
      personalDetails: "المعلومات الشخصية",
      contactDetails: "بيانات التواصل",
      dateOfBirth: "تاريخ الميلاد",
      qid: "رقم البطاقة القطرية",
      email: "البريد الإلكتروني",
      continue: "متابعة",
      fillField: "املأ الحقل",
    });
    expect(SCHOOL_PORTAL_MESSAGES.ar.invalidPhone).toBe("Invalid format");
    expect(schoolValidationMessages("ar")).toBe(
      SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR
    );
    expect(schoolValidationMessages("en")).toBe(
      SCHOOL_REQUIRED_VALIDATION_MESSAGES
    );
  });

  it("keeps the captured EN personal-details shell, phone mask and enabled Continue", () => {
    const read = (path: string) =>
      readFileSync(new URL(path, import.meta.url), "utf8");
    const adapter = read("./school.ts");
    const template = read("../original-flows/school/en-personal-details.html");
    for (const label of [
      "> Back</button>",
      "Parent’s date of birth",
      "Child’s date of birth",
    ])
      expect(template).toContain(label);
    expect(adapter).toContain('if (locale === "en") return;');
    expect(adapter).toContain("installHomePhoneInput(phoneInput");
    expect(adapter).toContain(
      'phoneInput?.removeAttribute("data-local-phone")'
    );
    expect(adapter).toContain('isCompleteProductPhone("school"');
    expect(adapter).not.toContain(
      'control.setAttribute("data-local-phone", "true")'
    );
    expect(adapter).not.toContain('gate.setAttribute("aria-disabled", "true")');
  });
});
