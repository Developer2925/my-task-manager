/** Status and browser bar colour = the page background, so the bars never show a brand colour. */
export const BAR = { light: "#F4F3F0", dark: "#161512" };

/** A forced theme wins over the phone's setting. */
export const barColor = (theme: string | undefined, prefersDark: boolean): string => (theme === "dark" || (theme !== "light" && prefersDark) ? BAR.dark : BAR.light);
