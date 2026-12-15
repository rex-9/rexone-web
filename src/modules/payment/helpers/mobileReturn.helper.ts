export type TMobileReturnStatus = "success" | "cancel";

export interface IMobileReturnParams {
  status: TMobileReturnStatus;
  sessionId: string | null;
}

export interface IBuildMobileReturnDeepLinkOptions {
  scheme: string;
  status: TMobileReturnStatus;
  sessionId: string | null;
}

const VALID_SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{1,200}$/;
const VALID_SCHEME_REGEX = /^[a-z][a-z0-9+.-]{0,63}$/;

export function parseMobileReturnParams(
  searchParams: URLSearchParams,
): IMobileReturnParams {
  const rawStatus = searchParams.get("status")?.trim().toLowerCase();
  const status: TMobileReturnStatus =
    rawStatus === "success" ? "success" : "cancel";

  const rawSessionId = searchParams.get("session_id")?.trim() ?? "";
  const sessionId =
    status === "success" && VALID_SESSION_ID_REGEX.test(rawSessionId)
      ? rawSessionId
      : null;

  return { status, sessionId };
}

export function buildMobileReturnDeepLink({
  scheme,
  status,
  sessionId,
}: IBuildMobileReturnDeepLinkOptions): string {
  const normalizedScheme = scheme.trim().toLowerCase();
  if (!VALID_SCHEME_REGEX.test(normalizedScheme)) {
    throw new Error("Invalid mobile deep link scheme.");
  }

  const query = new URLSearchParams({ status });
  if (status === "success" && sessionId) {
    query.set("session_id", sessionId);
  }

  return `${normalizedScheme}://payment?${query.toString()}`;
}
