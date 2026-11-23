import { beforeEach, describe, expect, it } from "vitest";
import {
  beginAccidentsFlow,
  clearAccidentsFlowSession,
  getAccidentsFlowChoice,
  getAccidentsPrimary,
  saveAccidentsContacts,
  saveAccidentsDob,
  saveAccidentsName,
  saveAccidentsQid,
  syncAccidentsFlowRoute,
} from "./accidents-flow-session";

beforeEach(clearAccidentsFlowSession);

describe("temporary same-language accidents summary", () => {
  it("direct entry is empty and never supplies a captured person", () => {
    expect(getAccidentsPrimary("ar")).toEqual({
      firstName: "",
      lastName: "",
      dateOfBirth: null,
      qid: "",
      expiry: null,
      phone: "",
      email: "",
    });
    expect(getAccidentsFlowChoice("ar")).toBeNull();
  });
  it("keeps only the locally accepted values across captured routes", () => {
    beginAccidentsFlow("en", "family");
    saveAccidentsName("en", "Example", "Synthetic");
    saveAccidentsDob("en", new Date(1991, 0, 1));
    saveAccidentsQid("en", "20000000000", new Date(2028, 0, 1));
    saveAccidentsContacts("en", "+974 5550 0000", "example@example.com");
    syncAccidentsFlowRoute("/en/personal-accident-insurance/members");
    expect(getAccidentsPrimary("en").firstName).toBe("Example");
    expect(getAccidentsPrimary("en").qid).toBe("20000000000");
    expect(getAccidentsFlowChoice("en")).toBe("family");
    syncAccidentsFlowRoute("/en/personal-accident-insurance/user-startdate");
    expect(getAccidentsFlowChoice("en")).toBe("family");
    expect(getAccidentsPrimary("en").firstName).toBe("Example");
    syncAccidentsFlowRoute("/en/personal-accident-insurance/user-contacts");
    expect(getAccidentsFlowChoice("en")).toBe("family");
    syncAccidentsFlowRoute(
      "/en/personal-accident-insurance/payment-select-plan"
    );
    expect(getAccidentsFlowChoice("en")).toBe("family");
    expect(getAccidentsPrimary("en").firstName).toBe("Example");
    syncAccidentsFlowRoute("/en/personal-accident-insurance/quote");
    expect(getAccidentsPrimary("en").phone).toBe("+974 5550 0000");
    expect(getAccidentsPrimary("en").email).toBe("example@example.com");
    syncAccidentsFlowRoute(
      "/en/personal-accident-insurance/payment-select-plan"
    );
    expect(getAccidentsPrimary("en").qid).toBe("20000000000");
  });
  it("clones input and returned dates", () => {
    const date = new Date(1991, 0, 1),
      expiry = new Date(2028, 0, 1);
    saveAccidentsDob("ar", date);
    saveAccidentsQid("ar", "20000000000", expiry);
    date.setFullYear(2000);
    expiry.setFullYear(2030);
    const copy = getAccidentsPrimary("ar");
    expect(copy.dateOfBirth?.getFullYear()).toBe(1991);
    expect(copy.expiry?.getFullYear()).toBe(2028);
    copy.dateOfBirth?.setFullYear(2010);
    copy.expiry?.setFullYear(2035);
    copy.qid = "changed";
    expect(getAccidentsPrimary("ar").dateOfBirth?.getFullYear()).toBe(1991);
    expect(getAccidentsPrimary("ar").expiry?.getFullYear()).toBe(2028);
    expect(getAccidentsPrimary("ar").qid).toBe("20000000000");
  });
  it.each([
    "/ar",
    "/ar/travel-insurance",
    "/ar/personal-accident-insurance",
    "/ar/personal-accident-insurance/uncaptured-provider-stage",
    "/en/personal-accident-insurance/members",
  ])("clears on leaving or changing language: %s", route => {
    saveAccidentsName("ar", "Example", "Synthetic");
    saveAccidentsContacts("ar", "+974 5550 0000", "example@example.com");
    syncAccidentsFlowRoute(route);
    expect(getAccidentsPrimary("ar").firstName).toBe("");
    expect(getAccidentsPrimary("ar").phone).toBe("");
    expect(getAccidentsPrimary("ar").email).toBe("");
  });
  it("never exposes another language's values", () => {
    saveAccidentsName("ar", "Example", "Synthetic");
    expect(getAccidentsPrimary("en").firstName).toBe("");
  });
  it("a new accepted name clears downstream values", () => {
    saveAccidentsDob("ar", new Date(1991, 0, 1));
    saveAccidentsQid("ar", "20000000000", new Date(2028, 0, 1));
    saveAccidentsContacts("ar", "+974 5550 0000", "example@example.com");
    saveAccidentsName("ar", "Second", "Synthetic");
    expect(getAccidentsPrimary("ar").dateOfBirth).toBeNull();
    expect(getAccidentsPrimary("ar").qid).toBe("");
    expect(getAccidentsPrimary("ar").phone).toBe("");
    expect(getAccidentsPrimary("ar").email).toBe("");
  });
  it("earlier validated edits clear stale downstream contacts", () => {
    saveAccidentsContacts("ar", "+974 5550 0000", "example@example.com");
    saveAccidentsDob("ar", new Date(1991, 0, 1));
    expect(getAccidentsPrimary("ar").phone).toBe("");
    saveAccidentsContacts("ar", "+974 5550 0000", "example@example.com");
    saveAccidentsQid("ar", "20000000000", new Date(2028, 0, 1));
    expect(getAccidentsPrimary("ar").email).toBe("");
  });
  it("starting an individual branch does not invent its next page", () => {
    beginAccidentsFlow("ar", "individual");
    expect(getAccidentsFlowChoice("ar")).toBe("individual");
    beginAccidentsFlow("ar", "family");
    expect(getAccidentsPrimary("ar").firstName).toBe("");
  });
});
