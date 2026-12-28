/**
 * html.style theme bootstrap
 *
 * Applies the stored colour scheme before first paint, so a reader who chose
 * dark never sees a flash of light. Load it in <head>, before the stylesheet,
 * as a classic blocking script:
 *
 *   <script src="js/html.style.theme.js"></script>
 *
 * It is a file rather than an inline script so the page works under a strict
 * Content Security Policy (script-src 'self'), see ADR-0006. A classic script
 * also runs from file://, where module scripts are blocked.
 */
(() => {
  try {
    const theme = localStorage.getItem('theme');
    if (theme) {
      document.documentElement.style.colorScheme = theme;
    } else if (matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.style.colorScheme = 'dark';
    }
  } catch {
    // Blocked storage throws. The page then follows the system preference
    // through color-scheme: light dark, which is the right default anyway.
  }
})();
