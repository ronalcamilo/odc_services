import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema: process.env.EXPO_PUBLIC_GRAPHQL_URL ?? "http://localhost:4000/graphql",
  documents: ["src/graphql/operations/**/*.graphql"],
  generates: {
    "src/graphql/__generated__.ts": {
      plugins: [
        {
          add: {
            content: [
              "/* eslint-disable */",
              "// @ts-nocheck",
              "// AUTO-GENERATED — do not edit.",
              "// Shim for the TypedDocumentString constructor that typescript-react-query@7",
              "// emits but does not import. Wraps the operation string for runtime coercion.",
              "class TypedDocumentString {",
              "  constructor(value) { this.__meta__ = value; this.value = value; }",
              "  toString() { return this.value; }",
              "}",
            ].join("\n"),
          },
        },
        "typescript",
        "typescript-operations",
        "typescript-react-query",
      ],
      config: {
        fetcher: { func: "@/lib/gqlFetcher#gqlFetcher", isReactHook: false },
        exposeQueryKeys: true,
        exposeFetcher: true,
        legacyMode: false,
        reactQueryVersion: 5,
        addInfiniteQuery: false,
        dedupeFragments: true,
        scalars: { DateTime: "string" },
      },
    },
  },
};

export default config;
