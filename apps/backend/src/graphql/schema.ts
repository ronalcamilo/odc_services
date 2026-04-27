import { makeExecutableSchema } from "@graphql-tools/schema";
import { DateTimeResolver } from "graphql-scalars";

import * as authModule from "../modules/auth/index.js";
import * as invitationsModule from "../modules/invitations/index.js";
import * as notificationsModule from "../modules/notifications/index.js";
import * as passwordResetModule from "../modules/password-reset/index.js";
import * as rolesModule from "../modules/roles/index.js";
import * as usersModule from "../modules/users/index.js";

import { AUTH_DIRECTIVE_TYPEDEF, authDirectiveTransformer } from "./auth-directive.js";

const baseTypeDefs = /* GraphQL */ `
  scalar DateTime
  ${AUTH_DIRECTIVE_TYPEDEF}
  type Query {
    _empty: String
  }
  type Mutation {
    _empty: String
  }
`;

const moduleTypeDefs = [
  authModule.typeDefs,
  usersModule.typeDefs,
  rolesModule.typeDefs,
  invitationsModule.typeDefs,
  passwordResetModule.typeDefs,
  notificationsModule.typeDefs,
].filter((s) => typeof s === "string" && s.trim().length > 0);

const baseResolvers = {
  DateTime: DateTimeResolver,
  Query: { _empty: (): string | null => null },
  Mutation: { _empty: (): string | null => null },
};

const moduleResolvers = [
  authModule.resolvers,
  usersModule.resolvers,
  rolesModule.resolvers,
  invitationsModule.resolvers,
  passwordResetModule.resolvers,
  notificationsModule.resolvers,
];

const baseSchema = makeExecutableSchema({
  typeDefs: [baseTypeDefs, ...moduleTypeDefs],
  resolvers: [baseResolvers, ...moduleResolvers],
});

export const schema = authDirectiveTransformer(baseSchema);
