module.exports = {
  preset: "jest-expo",
  testMatch: ["**/__tests__/**/*.test.ts?(x)"],
  reporters: [
    "default",
    ["jest-junit", { outputDirectory: "reports", outputName: "junit.xml" }],
  ],
  collectCoverageFrom: ["src/lib/currencies.ts"],
  coverageThreshold: { global: { lines: 60, statements: 60 } },
};
