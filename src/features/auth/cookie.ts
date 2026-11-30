export const sessionCookieName = "sabero-local-session";

export function isSessionToken(value: string | undefined): value is string {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}
