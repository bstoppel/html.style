import { test } from '@playwright/test';

test('tmp transition check', async ({ page }) => {
  await page.setContent(`<style>@layer reset{[hidden]:not([hidden="until-found" i]){display:none !important}} div{display:flex;transition:opacity 1s, display 1s allow-discrete} div[hidden]{opacity:0} .x{display:flex !important}</style><div id=a>a</div><div id=b class=x hidden>b</div>`);
  await page.waitForTimeout(100);
  const r = await page.evaluate(async () => {
    const a = document.getElementById('a');
    a.hidden = true;
    await new Promise((res) => setTimeout(res, 200));
    const mid = getComputedStyle(a).display;
    await new Promise((res) => setTimeout(res, 1100));
    return [mid, getComputedStyle(a).display, getComputedStyle(document.getElementById('b')).display];
  });
  console.log('RESULT', JSON.stringify(r));
});
