export const ROUTE_PATTERNS = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  CHECK_EMAIL: "/check-email",
  AUTH_CALLBACK: "/auth/callback",
  WORKSPACES: "/workspaces",
  BOARD: "/workspaces/:workspaceId",
  NOT_FOUND: "*",
} as const;

export const PATHS = {
  BOARD: (workspaceId: string) => `${ROUTE_PATTERNS.WORKSPACES}/${encodeURIComponent(workspaceId)}`,
} as const;
