import { describe, expect, it } from "vitest";
import { updatedLabel } from "./AboutSettings";
import { RELEASES } from "./changelogData";
import { APP_VERSION } from "../version";

describe("updatedLabel", () => {
  it("turns the server's day into a short readable date", () => {
    const s = updatedLabel("2026-11-13") ?? "";
    expect(s).toContain("13");
    expect(s).toContain("2026");
  });
  it("shows nothing when the server gave no day or a bad one", () => {
    expect(updatedLabel(undefined)).toBeNull();
    expect(updatedLabel("")).toBeNull();
    expect(updatedLabel("yesterday")).toBeNull();
  });
});

describe("release list", () => {
  it("is newest first with at least one line per version", () => {
    expect(RELEASES.length).toBeGreaterThan(0);
    // The newest release is the version being built.
    expect(RELEASES[0].version).toBe(APP_VERSION);
    for (const r of RELEASES) {
      expect(r.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(r.date.length).toBeGreaterThan(0);
      expect(r.lines.length).toBeGreaterThan(0);
    }
  });
});
