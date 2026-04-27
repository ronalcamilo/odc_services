export const typeDefs = /* GraphQL */ `
  type Tokens {
    accessToken: String!
    refreshToken: String!
  }

  type AuthPayload {
    tokens: Tokens!
    user: User!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input ChangePasswordInput {
    currentPassword: String!
    newPassword: String!
  }

  extend type Query {
    me: User @auth
  }

  extend type Mutation {
    login(input: LoginInput!): AuthPayload!
    refreshToken(refreshToken: String!): Tokens!
    logout(refreshToken: String!): Boolean! @auth
    logoutAll: Boolean! @auth
    changePassword(input: ChangePasswordInput!): Boolean! @auth
  }
`;
