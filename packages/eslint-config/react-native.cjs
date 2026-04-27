/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ["./react.cjs"],
  plugins: ["react-native"],
  env: { "react-native/react-native": true, es2022: true },
  rules: {
    "react-native/no-unused-styles": "warn",
    "react-native/split-platform-components": "off",
    "react-native/no-inline-styles": "off",
    "react-native/no-color-literals": "off",
    "react-native/no-raw-text": "off",
    "react-native/sort-styles": "off",
    "import/namespace": "off",
  },
};
