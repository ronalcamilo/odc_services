export const typeDefs = /* GraphQL */ `
  type Invitation {
    id: ID!
    email: String!
    expiresAt: DateTime!
    usedAt: DateTime
    roleName: String!
    invitedByEmail: String
    createdAt: DateTime!
  }

  input InviteUserInput {
    email: String!
    roleId: ID!
  }

  input AcceptInvitationInput {
    token: String!
    password: String!
    firstName: String!
    lastName: String!
  }

  extend type Query {
    pendingInvitations: [Invitation!]! @auth(requires: ["users:read"])
  }

  extend type Mutation {
    inviteUser(input: InviteUserInput!): Invitation! @auth(requires: ["users:invite"])
    acceptInvitation(input: AcceptInvitationInput!): AuthPayload!
  }
`;
