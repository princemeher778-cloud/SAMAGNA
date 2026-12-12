import { describe, expect, it } from "vitest";
import { PUBLIC_TRANSPARENCY_SNAPSHOT } from "../../data/public-transparency";
import { ROLE_DEFINITIONS } from "../../data/roles";
import {
  HOW_IT_WORKS_STEPS,
  MARKETPLACE_PREVIEW_PRODUCTS,
  SAMAGNA_PORTALS,
} from "../../data/samagna";
import { getMessages, SUPPORTED_LOCALES } from "../i18n";

describe("SAMAGNA core data and design system", () => {
  it("defines all 13 role workspaces with navigation items", () => {
    const roles = Object.values(ROLE_DEFINITIONS);
    expect(roles.length).toBe(13);
    for (const role of roles) {
      expect(role.slug.length).toBeGreaterThan(0);
      expect(role.title.length).toBeGreaterThan(0);
      expect(role.navItems.length).toBeGreaterThan(0);
    }
  });

  it("provides 4 visual How It Works steps and 5 portals", () => {
    expect(HOW_IT_WORKS_STEPS).toHaveLength(4);
    expect(SAMAGNA_PORTALS).toHaveLength(5);
    expect(MARKETPLACE_PREVIEW_PRODUCTS.length).toBeGreaterThanOrEqual(4);
  });

  it("has valid public transparency snapshot collections", () => {
    expect(PUBLIC_TRANSPARENCY_SNAPSHOT.collections.length).toBeGreaterThan(0);
    for (const row of PUBLIC_TRANSPARENCY_SNAPSHOT.collections) {
      expect(row.aggregatedQuantityKg).toBeGreaterThan(0);
      expect(row.acceptedQuantityKg).toBeLessThanOrEqual(
        row.inspectedQuantityKg,
      );
    }
  });

  it("supports English, Odia, and Hindi dictionaries with clean fallback", () => {
    expect(SUPPORTED_LOCALES.map((l) => l.code)).toEqual(["en", "or", "hi"]);

    const en = getMessages("en");
    const or = getMessages("or");
    const hi = getMessages("hi");

    expect(en.brandTagline).toBe(
      "Connecting Forest Communities to Better Markets",
    );
    expect(or.easyCommunity.greeting).toContain("SAMAGNA");
    expect(hi.easyCommunity.greeting).toContain("SAMAGNA");
    // Untranslated keys fall back cleanly to English
    expect(or.guide.steps.length).toBe(en.guide.steps.length);
    expect(hi.guide.steps.length).toBe(en.guide.steps.length);
  });
});
