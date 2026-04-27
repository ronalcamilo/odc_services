export const typeDefs = /* GraphQL */ `
  extend type Mutation {
    requestPasswordReset(email: String!): Boolean!
    resetPassword(token: String!, newPassword: String!): Boolean!
  }
`;
