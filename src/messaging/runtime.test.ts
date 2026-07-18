import { errorMessage, isBackgroundRequest } from "./runtime";

describe("runtime message contracts", () => {
  it("accepts only known background request types", () => {
    expect(isBackgroundRequest({ type: "vocabulary:list" })).toBe(true);
    expect(isBackgroundRequest({ type: "overlay:get-state" })).toBe(false);
    expect(isBackgroundRequest({ type: "unknown" })).toBe(false);
    expect(isBackgroundRequest(null)).toBe(false);
  });

  it("normalizes thrown values into understandable errors", () => {
    expect(errorMessage(new Error("failed"))).toBe("failed");
    expect(errorMessage("failed")).toBe("An unexpected error occurred.");
  });
});
