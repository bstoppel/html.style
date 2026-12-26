/**
 * Wait for every finite animation and transition to finish, so axe measures
 * the colors a page rests at rather than a frame of a fade.
 *
 * Chrome 161 can start a transition from the browser's default button color
 * to the stylesheet's color on first render, although the platform's own
 * conformance test expects no transition there
 * (css/css-transitions/no-transition-from-ua-to-blocking-stylesheet.html).
 * Scanning mid-fade reports a contrast failure for a color that lasts one
 * motion duration. Infinite animations are skipped: they never finish.
 *
 * It waits only for animations that exist when it runs, so call it after
 * page.goto, which has already waited for the load event, or after the
 * interaction that starts the animation. getAnimations() updates style first,
 * so an animation started by the previous step is included.
 *
 * Every axe scan calls this first. The bug above hits any page with a styled
 * button, not only the one a spec is about.
 */
export async function settled(page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => {}))
    )
  );
}
