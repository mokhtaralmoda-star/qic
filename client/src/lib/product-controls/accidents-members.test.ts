import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  accidentsMemberDateAllowed,
  accidentsMemberDateBounds,
} from "./accidents-members-date";
import { accidentsQidValid } from "./accidents-user-id";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const controllerSource = read("./accidents-members.ts");
const selectSource = read("./accidents-members-select.ts");
const publicList = read(
  "../../../../reference/v40-accidents-members/source-ar-list.html"
);
const publicAdd = read(
  "../../../../reference/v40-accidents-members/source-ar-add.html"
);

const hasNoTransport = (source: string) =>
  expect(source).not.toMatch(
    /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|new WebSocket|navigator\.sendBeacon/
  );

describe("native accidents members local contract", () => {
  it("uses the static-author hooks and keeps the source list/form templates inert", () => {
    expect(controllerSource).toContain("data-accidents-member-form");
    expect(controllerSource).toContain("data-accidents-member-item");
    expect(controllerSource).toContain("data-accidents-member-delete");
    expect(controllerSource).toContain("data-accidents-member-field");
    expect(controllerSource).toContain("data-accidents-member-select");
    expect(controllerSource).toContain("boxForm_heading");
    expect(publicList).toContain('class="boxForm_step8"');
    expect(publicAdd).toContain('class="boxForm_step8"');
    expect(publicAdd).toContain("dob_select");
  });

  it("keeps the primary read-only and preserves blank direct-access geometry", () => {
    expect(controllerSource).toContain("data-accidents-primary");
    expect(controllerSource).toContain("valueOrNbsp");
    expect(controllerSource).toContain("getAccidentsPrimary(context.locale)");
    expect(controllerSource).toContain(
      'result.removeAttribute("data-accidents-member-id")'
    );
    expect(controllerSource).not.toMatch(
      /getUserInfo|getInsurendMembers|addInsuredMember|deleteInsuredMember/
    );
  });

  it("uses the exact public ASCII-only member name helper and captured EN copy", () => {
    expect(controllerSource).toContain('value.replace(/[^A-Za-z \'-]/g, "")');
    expect(controllerSource).toContain("Add Insured People");
    expect(controllerSource).toContain("Add Household Member");
    expect(controllerSource).toContain(
      "You can add your household members to the insurance"
    );
    expect(controllerSource).toContain("أضف فرد الأسرة");
  });

  it("uses the native family-member QID syntax and member DOB bounds", () => {
    const now = new Date(2026, 10, 22);
    const bounds = accidentsMemberDateBounds(now);
    expect(bounds.min).toEqual(new Date(1961, 10, 22));
    expect(bounds.max).toEqual(now);
    expect(accidentsMemberDateAllowed(new Date(1961, 10, 22), bounds)).toBe(
      true
    );
    expect(accidentsMemberDateAllowed(new Date(1961, 10, 21), bounds)).toBe(
      false
    );
    expect(accidentsMemberDateAllowed(new Date(2026, 10, 23), bounds)).toBe(
      false
    );
    expect(accidentsQidValid("21234567890")).toBe(true);
    expect(accidentsQidValid("11234567890")).toBe(false);
  });

  it("keeps navigation local and makes skip/proceed an explicit untransferred-stage notice", () => {
    expect(controllerSource).toContain("personal-accident-insurance/user-id");
    expect(controllerSource).toContain(
      "context.onNotice(copy[context.locale].boundary)"
    );
    expect(controllerSource).toContain("renderCheck()");
    expect(controllerSource).not.toContain("user-startdate");
    expect(controllerSource).toContain(
      "no identity, quote, or issuance request was made"
    );
  });

  it("does not add analytics, storage, network, or source callback transport", () => {
    hasNoTransport(controllerSource);
    hasNoTransport(selectSource);
  });

  it("keeps personal member values private in the DOM and clears closure state on cleanup", () => {
    expect(controllerSource).toContain('setAttribute("data-private", "true")');
    expect(controllerSource).toContain('setAttribute("data-hj-suppress", "")');
    expect(controllerSource).toContain("members.splice(0, members.length)");
    expect(controllerSource).toContain("stage.innerHTML = initialStageMarkup");
  });
});
