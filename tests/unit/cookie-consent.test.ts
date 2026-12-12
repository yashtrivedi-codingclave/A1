// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_COOKIE, CONSENT_VERSION, parseConsent, readConsent, saveConsent } from "@/lib/cookie-consent";

function clearCookies() {
  for (const part of document.cookie.split("; ")) {
    const name = part.split("=")[0];
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
}

describe("parseConsent", () => {
  it("reads a valid value", () => {
    expect(parseConsent(JSON.stringify({ v: CONSENT_VERSION, analytics: true, marketing: false, ts: 5 }))).toEqual({
      v: CONSENT_VERSION,
      analytics: true,
      marketing: false,
      ts: 5,
    });
  });

  it("treats other versions and garbage as 'not asked yet'", () => {
    expect(parseConsent(JSON.stringify({ v: 0, analytics: true }))).toBeNull();
    expect(parseConsent("nope")).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(null)).toBeNull();
  });

  it("only counts an explicit true as consent", () => {
    expect(parseConsent(JSON.stringify({ v: CONSENT_VERSION, analytics: "yes", marketing: 1 }))).toMatchObject({ analytics: false, marketing: false });
  });
});

describe("saveConsent / readConsent", () => {
  beforeEach(clearCookies);

  it("stores the choice in a first-party cookie and reads it back", () => {
    const listener = vi.fn();
    window.addEventListener("a1:cookie-consent-change", listener);
    expect(readConsent()).toBeNull();
    saveConsent({ analytics: true, marketing: false });
    expect(document.cookie).toContain(CONSENT_COOKIE);
    expect(readConsent()).toMatchObject({ analytics: true, marketing: false });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("a1:cookie-consent-change", listener);
  });

  it("removes tracking cookies when consent is withdrawn", () => {
    document.cookie = "_ga=1; Path=/";
    document.cookie = "_fbp=2; Path=/";
    document.cookie = "keep=3; Path=/";
    saveConsent({ analytics: true, marketing: true });

    // A page reload is expected after withdrawing; jsdom cannot reload, so stub it.
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, hostname: "localhost", protocol: "http:", reload });
    saveConsent({ analytics: false, marketing: false });

    expect(document.cookie).not.toContain("_ga=");
    expect(document.cookie).not.toContain("_fbp=");
    expect(document.cookie).toContain("keep=3");
    expect(reload).toHaveBeenCalled();
  });
});
