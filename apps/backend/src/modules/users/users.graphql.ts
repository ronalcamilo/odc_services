export const typeDefs = /* GraphQL */ `
  type User {
    id: ID!
    email: String!
    firstName: String
    lastName: String
    status: String!
    mustChangePassword: Boolean!
    roles: [String!]!
    permissions: [String!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type UsersConnection {
    items: [User!]!
    total: Int!
    page: Int!
    limit: Int!
  }

  input UsersFilter {
    search: String
    role: String
    status: String
  }

  input UpdateUserInput {
    firstName: String
    lastName: String
  }

  extend type Query {
    users(filter: UsersFilter, page: Int = 1, limit: Int = 20): UsersConnection!
      @auth(requires: ["users:read"])
    user(id: ID!): User @auth(requires: ["users:read"])
  }

  extend type Mutation {
    updateUser(id: ID!, input: UpdateUserInput!): User! @auth
    deactivateUser(id: ID!): Boolean! @auth(requires: ["users:delete"])
  }
`;
