import type { LinkingOptions } from "@react-navigation/native";
import * as Linking from "expo-linking";

import type { RootStackParamList } from "./types";

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL("/"), "appmobile://"],
  config: {
    screens: {
      Splash: "splash",
      Auth: {
        screens: {
          Login: "login",
          ForgotPassword: "forgot-password",
          ResetPassword: "reset-password",
          AcceptInvitation: "accept-invitation",
        },
      },
      ChangePassword: "change-password",
      App: {
        screens: {
          Home: "home",
          Notifications: "notifications",
          Profile: "profile",
        },
      },
    },
  },
};
