import { describe, expect, it } from "vitest";

import { schema } from "../src/graphql/schema.js";

describe("graphql schema", () => {
  it("builds and exposes core operations", () => {
    for (const typeName of ["User", "Tokens", "AuthPayload", "Role", "Permission", "Invitation"]) {
      expect(schema.getType(typeName)).toBeDefined();
    }

    const queryType = schema.getQueryType();
    expect(queryType).toBeDefined();
    const queryFields = queryType?.getFields() ?? {};
    expect(queryFields).toHaveProperty("me");
    expect(queryFields).toHaveProperty("users");
    expect(queryFields).toHaveProperty("user");
    expect(queryFields).toHaveProperty("roles");
    expect(queryFields).toHaveProperty("permissions");
    expect(queryFields).toHaveProperty("pendingInvitations");

    const mutationType = schema.getMutationType();
    expect(mutationType).toBeDefined();
    const mutationFields = mutationType?.getFields() ?? {};
    for (const op of [
      "login",
      "refreshToken",
      "logout",
      "logoutAll",
      "changePassword",
      "updateUser",
      "deactivateUser",
      "createRole",
      "updateRole",
      "deleteRole",
      "assignRoleToUser",
      "revokeRoleFromUser",
      "assignPermissionToRole",
      "revokePermissionFromRole",
      "inviteUser",
      "acceptInvitation",
      "requestPasswordReset",
      "resetPassword",
    ]) {
      expect(mutationFields).toHaveProperty(op);
    }
  });
});
