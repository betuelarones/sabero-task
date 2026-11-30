export const themeStorageKey = "sabero-theme";
export type Theme = "light" | "dark";

export const initializeTheme = `
try {
  const theme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
  if (theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}
`;
