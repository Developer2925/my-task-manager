export const INTRO_COOKIE = "tasky-intro";

/** One-shot flag set after a fresh sign-in. Not HttpOnly on purpose: the page clears it as soon as the intro starts. It carries no data. */
export const introCookie = (secure: boolean) => `${INTRO_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=60${secure ? "; Secure" : ""}`;

export const introFlag = (v: string | undefined): boolean => v === "1";

type Box = { left: number; top: number; width: number; height: number };

/** Where the lockup has to go to land on the real logo. No visible target (phone layout): lift a little and fade. */
export function flight(from: Box, to: Box | null): { x: number; y: number; scale: number; fade?: true } {
  if (!to || to.width <= 0) return { x: 0, y: -12, scale: 0.9, fade: true };
  return { x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height / 2 - (from.top + from.height / 2), scale: to.width / from.width };
}
