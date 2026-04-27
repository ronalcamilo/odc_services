export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token?: string };
  AcceptInvitation: { token?: string };
};

export type AppTabsParamList = {
  Home: undefined;
  Notifications: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  ChangePassword: undefined;
  App: undefined;
};
