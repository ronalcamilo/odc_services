import { mapSchema, getDirective, MapperKind } from "@graphql-tools/utils";
import { defaultFieldResolver, type GraphQLFieldConfig, type GraphQLSchema } from "graphql";

import type { AppContext } from "./context.js";
import { authenticationError, forbiddenError } from "./errors.js";

export const AUTH_DIRECTIVE_TYPEDEF = /* GraphQL */ `
  directive @auth(requires: [String!]) on FIELD_DEFINITION
`;

export function authDirectiveTransformer(
  schema: GraphQLSchema,
  directiveName = "auth",
): GraphQLSchema {
  return mapSchema(schema, {
    [MapperKind.OBJECT_FIELD]: (fieldConfig: GraphQLFieldConfig<unknown, AppContext>) => {
      const directive = getDirective(schema, fieldConfig, directiveName)?.[0];
      if (!directive) return fieldConfig;

      const requires = (directive.requires as string[] | undefined) ?? [];
      const originalResolve = fieldConfig.resolve ?? defaultFieldResolver;

      fieldConfig.resolve = (source, args, context, info) => {
        if (!context.user) throw authenticationError();
        if (requires.length > 0) {
          const have = new Set(context.user.permissions);
          for (const code of requires) {
            if (!have.has(code)) throw forbiddenError();
          }
        }
        return originalResolve(source, args, context, info);
      };
      return fieldConfig;
    },
  });
}

export { requireAuth, requirePermission } from "./context.js";
