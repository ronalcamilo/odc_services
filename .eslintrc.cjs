/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: ["./packages/eslint-config/base.cjs"],
  env: { node: true, es2022: true },
};
