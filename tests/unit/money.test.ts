import { describe, expect, it } from "vitest";
import { formatPeso, pesosToCentavos } from "@/lib/money";

describe("formatPeso", () => {
  it("formats centavos as pesos", () => {
    expect(formatPeso(12000)).toBe("₱120.00");
    expect(formatPeso(123450)).toBe("₱1,234.50");
    expect(formatPeso(0)).toBe("₱0.00");
  });
});

describe("pesosToCentavos", () => {
  it("parses peso strings into whole centavos", () => {
    expect(pesosToCentavos("120")).toBe(12000);
    expect(pesosToCentavos("49.50")).toBe(4950);
  });
  it("rejects negative or non-numeric input", () => {
    expect(() => pesosToCentavos("-1")).toThrow();
    expect(() => pesosToCentavos("abc")).toThrow();
  });
});
