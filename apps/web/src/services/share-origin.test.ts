import { describe, it, expect, afterEach } from "vitest";
import { shareBaseOrigin } from "./share-origin";
import { generateShareableLink } from "../hooks/use-router";
import { getSharePageUrl } from "./share-service";

afterEach(() => {
  delete (window as unknown as { openreel?: unknown }).openreel;
});

describe("shareBaseOrigin", () => {
  it("uses publicOrigin on desktop for share + deep links", () => {
    (window as unknown as { openreel: unknown }).openreel = {
      platform: "desktop",
      publicOrigin: "https://app.clipcut.5ab.org",
    };
    expect(shareBaseOrigin()).toBe("https://app.clipcut.5ab.org");
    expect(generateShareableLink("share")).toMatch(/^https:\/\/app\.clipcut\.5ab\.org#\//);
    expect(getSharePageUrl("x")).toBe("https://app.clipcut.5ab.org#/share/x");
  });

  it("uses window.location origin+pathname on web", () => {
    const expected = `${window.location.origin}${window.location.pathname}`;
    expect(shareBaseOrigin()).toBe(expected);
    expect(getSharePageUrl("x")).toBe(`${expected}#/share/x`);
  });
});
