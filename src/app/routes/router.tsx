import { createBrowserRouter } from "react-router";

import { AuthCallbackPage } from "@/pages/auth-callback";
import { BoardPage } from "@/pages/board";
import { CheckEmailPage } from "@/pages/check-email";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { NotFoundPage } from "@/pages/not-found";
import { SignupPage } from "@/pages/signup";
import { WorkspacesPage } from "@/pages/workspaces";
import { ROUTE_PATTERNS } from "@/shared/config/paths";

export const router = createBrowserRouter([
  {
    path: ROUTE_PATTERNS.HOME,
    Component: HomePage,
  },
  {
    path: ROUTE_PATTERNS.LOGIN,
    Component: LoginPage,
  },
  {
    path: ROUTE_PATTERNS.SIGNUP,
    Component: SignupPage,
  },
  {
    path: ROUTE_PATTERNS.CHECK_EMAIL,
    Component: CheckEmailPage,
  },
  {
    path: ROUTE_PATTERNS.AUTH_CALLBACK,
    Component: AuthCallbackPage,
  },
  {
    path: ROUTE_PATTERNS.WORKSPACES,
    Component: WorkspacesPage,
  },
  {
    path: ROUTE_PATTERNS.BOARD,
    Component: BoardPage,
  },
  {
    path: ROUTE_PATTERNS.NOT_FOUND,
    Component: NotFoundPage,
  },
]);
