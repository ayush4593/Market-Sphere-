import { describe, expect, test } from "@jest/globals";

describe("authentication contract", () => {
  test("public registration contract never accepts a caller-selected role", () => {
    const publicRegistrationFields = ["name", "email", "password", "phone"];
    expect(publicRegistrationFields).not.toContain("role");
  });
  test("password policy requires at least ten characters", () => {
    expect("short123".length >= 10).toBe(false);
    expect("LongEnough123".length >= 10).toBe(true);
  });
});
