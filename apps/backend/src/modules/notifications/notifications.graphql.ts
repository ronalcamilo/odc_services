export const typeDefs = /* GraphQL */ `
  enum DevicePlatform {
    ios
    android
    web
  }

  type SendNotificationResult {
    socketDelivered: Boolean!
    pushSent: Int!
    pushFailed: Int!
    invalidTokensRemoved: Int!
  }

  extend type Mutation {
    registerDeviceToken(token: String!, platform: DevicePlatform!): Boolean! @auth
    unregisterDeviceToken(token: String!): Boolean! @auth
    sendTestNotification(userId: ID!, title: String!, body: String!): SendNotificationResult!
      @auth(requires: ["notifications:test"])
  }
`;
