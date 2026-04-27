export const typeDefs = /* GraphQL */ `
  type Permission {
    id: ID!
    code: String!
    description: String
    createdAt: DateTime!
  }

  type Role {
    id: ID!
    name: String!
    description: String
    permissions: [Permission!]!
    createdAt: DateTime!
  }

  input CreateRoleInput {
    name: String!
    description: String
  }

  input UpdateRoleInput {
    description: String
  }

  extend type Query {
    roles: [Role!]! @auth(requires: ["roles:read"])
    role(id: ID!): Role @auth(requires: ["roles:read"])
    permissions: [Permission!]! @auth(requires: ["roles:read"])
  }

  extend type Mutation {
    createRole(input: CreateRoleInput!): Role! @auth(requires: ["roles:manage"])
    updateRole(id: ID!, input: UpdateRoleInput!): Role! @auth(requires: ["roles:manage"])
    deleteRole(id: ID!): Boolean! @auth(requires: ["roles:manage"])
    assignRoleToUser(userId: ID!, roleId: ID!): Boolean! @auth(requires: ["roles:manage"])
    revokeRoleFromUser(userId: ID!, roleId: ID!): Boolean! @auth(requires: ["roles:manage"])
    assignPermissionToRole(roleId: ID!, permissionId: ID!): Boolean!
      @auth(requires: ["roles:manage"])
    revokePermissionFromRole(roleId: ID!, permissionId: ID!): Boolean!
      @auth(requires: ["roles:manage"])
  }
`;
