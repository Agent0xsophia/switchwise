import { describe, expect, it } from "vitest";
import { ENGINE_VERSION } from "./index";

describe("engine toolchain smoke", () => {
  it("loads", () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
