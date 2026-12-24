import ts from "typescript-eslint";
export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { parser: ts.parser },
    plugins: { "@typescript-eslint": ts.plugin },
    rules: {
      "no-debugger": "error",
      "no-unreachable": "error",
      "no-duplicate-case": "error",
      "no-constant-binary-expression": "error",
      "no-cond-assign": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", caughtErrors: "none" },
      ],
    },
  },
];
