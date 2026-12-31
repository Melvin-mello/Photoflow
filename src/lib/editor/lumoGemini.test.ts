import { describe, expect, it } from "vitest";
import { fitReplacement, geminiPrompt } from "./lumoGemini";

describe("Gemini hand-off", () => {
  it("includes the description", () => {
    expect(geminiPrompt("  remove the car ")).toContain("photo: remove the car\n");
  });
  it("keeps the box for the same shape and reshapes it otherwise", () => {
    const box = { x: 0, y: 0, w: 100, h: 100 };
    expect(fitReplacement(box, { w: 10, h: 10 }, { w: 20, h: 20 })).toEqual(box);
    const wide = fitReplacement(box, { w: 10, h: 10 }, { w: 40, h: 10 });
    expect([wide.w, wide.h, wide.x, wide.y]).toEqual([200, 50, -50, 25]);
  });
});
