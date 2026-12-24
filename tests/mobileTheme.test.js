import { describe, it, expect } from "vitest";
import { MC, TYPE } from "../src/mobileTheme.js";

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("mobile theme", () => {
  it.each(["muted", "excerpt", "text", "accent", "purple", "red"])(
    "%s text reaches WCAG AA on both backgrounds", (name) => {
      expect(contrast(MC[name], MC.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(MC[name], MC.surf)).toBeGreaterThanOrEqual(4.5);
    });

  it("keeps inputs at 16px so iOS does not zoom on focus", () => {
    expect(TYPE.input).toBeGreaterThanOrEqual(16);
  });
});
