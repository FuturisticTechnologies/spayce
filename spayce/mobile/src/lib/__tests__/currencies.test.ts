import { getCurrencyForCountry } from "../currencies";

describe("getCurrencyForCountry", () => {
  it("maps known countries", () => {
    expect(getCurrencyForCountry("United Kingdom")).toBe("GBP");
    expect(getCurrencyForCountry("Germany")).toBe("EUR");
  });

  it("falls back to USD for unknown or missing country", () => {
    expect(getCurrencyForCountry("Atlantis")).toBe("USD");
    expect(getCurrencyForCountry(null)).toBe("USD");
    expect(getCurrencyForCountry(undefined)).toBe("USD");
  });
});
