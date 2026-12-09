// A file, not an inline script: the CSP (script-src 'self') blocks inline scripts.
// D54: runs before the first paint, so a saved light or dark theme doesn't flash. Same key as src/ui/theme.ts.
try {
  const theme = localStorage.getItem("ca-ra.theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {
  // Storage blocked: the system theme.
}
