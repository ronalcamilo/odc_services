import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { ProtectedRoute } from "@/components/guards/ProtectedRoute";
import { AppShell } from "@/components/layout/AppShell";
import { PublicShell } from "@/components/layout/PublicShell";
import { useSocketBootstrap } from "@/hooks/useSocketBootstrap";

const Login = lazy(() => import("@/routes/login"));
const ForgotPassword = lazy(() => import("@/routes/forgot-password"));
const ResetPassword = lazy(() => import("@/routes/reset-password"));
const AcceptInvitation = lazy(() => import("@/routes/accept-invitation"));
const ChangePassword = lazy(() => import("@/routes/change-password"));
const Home = lazy(() => import("@/routes/home"));
const UsersList = lazy(() => import("@/routes/users/list"));
const UserDetail = lazy(() => import("@/routes/users/detail"));
const Roles = lazy(() => import("@/routes/roles"));
const Profile = lazy(() => import("@/routes/profile"));
const NotFound = lazy(() => import("@/routes/not-found"));

const router = createBrowserRouter([
  {
    element: <PublicShell />,
    children: [
      { path: "/login", element: <Login /> },
      { path: "/forgot-password", element: <ForgotPassword /> },
      { path: "/reset-password", element: <ResetPassword /> },
      { path: "/accept-invitation", element: <AcceptInvitation /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/change-password", element: <ChangePassword /> },
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/users", element: <UsersList /> },
          { path: "/users/:id", element: <UserDetail /> },
          { path: "/roles", element: <Roles /> },
          { path: "/profile", element: <Profile /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

function SocketBootstrap() {
  useSocketBootstrap();
  return null;
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <SocketBootstrap />
      <RouterProvider router={router} />
    </Suspense>
  );
}
