import { describe, expect, it } from "vitest";
import { AI_TOOLS, aiPrompt, findAiTool } from "./aiStudioTools";

describe("aiStudioTools", () => {
  it("has unique ids that can be found", () => {
    expect(new Set(AI_TOOLS.map(t => t.id)).size).toBe(AI_TOOLS.length);
    expect(findAiTool("restore")?.name).toBe("Restore");
    expect(findAiTool("nope")).toBeUndefined();
  });
  it("requires a description only where needed", () => {
    expect(aiPrompt(findAiTool("new-bg")!, "  ")).toBe("");
    expect(aiPrompt(findAiTool("enhance")!, "")).not.toBe("");
  });
  it("puts the thing to remove in the erase instructions", () => {
    expect(aiPrompt(findAiTool("erase")!, "")).toBe("");
    expect(aiPrompt(findAiTool("erase")!, "the red car")).toMatch(/to remove is: the red car$/);
  });
});
