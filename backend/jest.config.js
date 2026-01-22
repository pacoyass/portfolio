/** @type {import('ts-jest').JestConfigWithTsJest} */
export default {
    preset: "ts-jest/presets/default-esm",
    testEnvironment: "node",
    extensionsToTreatAsEsm: [".ts"],
    moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": "$1",
    },
    transform: {
        "^.+\\.(t|j)sx?$": [
            "ts-jest",
            {
                useESM: true,
                tsconfig: "tsconfig.json",
                isolatedModules: true,
            },
        ],
    },
    testMatch: ["**/tests/**/*.test.ts"],
    verbose: true,
    forceExit: true,
    clearMocks: true,
    resetModules: true,
    restoreMocks: true,
};
