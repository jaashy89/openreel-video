import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("./desktop-theme.css", import.meta.url)), "utf8");

describe("desktop-theme.css", () => {
  it("scopes overrides under .openreel-desktop", () => {
    expect(css).toContain(".openreel-desktop");
  });
  it("retints the accent to lime and surfaces to ink", () => {
    expect(css).toMatch(/--accent:\s*#dfff61/);
    expect(css).toMatch(/--bg:\s*#0a0a0b/);
  });
  it("defines the full surface ramp + border tokens it overrides", () => {
    for (const token of ["--bg", "--bg-1", "--bg-2", "--bg-3", "--border", "--accent", "--accent-strong"]) {
      expect(css).toContain(`${token}:`);
    }
  });
});
