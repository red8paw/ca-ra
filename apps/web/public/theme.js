// D54: runs before the first paint, so a saved light or dark theme doesn't flash. Same key as src/ui/theme.ts.
// The player page is dark in every theme (D54). The page React shows clears this mark (clearBootDarkMark).
if (location.pathname.startsWith("/songs/")) document.documentElement.dataset.alwaysDark = "";
try {
  const theme = localStorage.getItem("ca-ra.theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {
  // Storage blocked: the system theme.
}
