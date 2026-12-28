import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * Icons: the files that dist/ and website/ ship, and icons.html, the page that
 * makes them. The starter once linked icon files that did not exist, and a
 * missing icon shows no error on the page.
 */

const PNG_SIZES = {
  'apple-touch-icon.png': 180,
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-512.png': 512,
};

/** Width and height are at a fixed place in every PNG file. */
const pngSize = (file) => {
  const bytes = fs.readFileSync(file);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};

const local = (href) => !/^(https?:)?\/\//.test(href);

/**
 * The HTML outside comments. A comment runs from <!-- to the next -->, or to
 * the end if it is never closed. Cut by position, not by one regex replace,
 * so nothing that is left can still start a comment.
 */
const withoutComments = (html) =>
  html
    .split('<!--')
    .map((part, i) => {
      if (i === 0) return part;
      const end = part.indexOf('-->');
      return end === -1 ? '' : part.slice(end + 3);
    })
    .join('');

for (const dir of ['dist', 'website']) {
  test(`every icon that ${dir} names exists, at the size it states`, () => {
    for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) {
      const html = withoutComments(fs.readFileSync(path.join(dir, name), 'utf8'));
      for (const [tag] of html.matchAll(/<link\b[^>]*rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g)) {
        const href = tag.match(/href="([^"]+)"/)[1];
        expect(local(href) && fs.existsSync(path.join(dir, href)), `${dir}/${name}: ${href}`).toBe(true);
      }
    }

    const { icons } = JSON.parse(fs.readFileSync(path.join(dir, 'site.webmanifest'), 'utf8'));
    for (const { src, sizes } of icons) {
      expect(pngSize(path.join(dir, src)).join('x'), src).toBe(sizes);
    }
    expect(pngSize(path.join(dir, 'apple-touch-icon.png'))).toEqual([180, 180]);
    // Nothing links it, so nothing above covers it.
    expect(fs.existsSync(path.join(dir, 'favicon.ico'))).toBe(true);
  });
}

test.describe('icons.html', () => {
  // A file input takes any name; most logo files have a viewBox and no size.
  const logo = {
    name: 'logo.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="oklch(0.5 0.2 30)"/></svg>'
    ),
  };

  const choose = async (page, file) => {
    await page.locator('#logo').setInputFiles(file);
    await page.locator('#icon-results').waitFor();
  };

  /** The bytes behind a download link. */
  const bytes = async (page, name) =>
    Buffer.from(
      await page.locator(`a[download="${name}"]`).evaluate(async (a) => [
        ...new Uint8Array(await (await fetch(a.href)).arrayBuffer()),
      ])
    );

  /** One pixel of an image file, as [r, g, b, a]. */
  const pixel = (page, file, x, y) =>
    page.evaluate(
      async ({ data, x, y }) => {
        const image = await createImageBitmap(new Blob([new Uint8Array(data)]));
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
        context.drawImage(image, 0, 0);
        return [...context.getImageData(x, y, 1, 1).data];
      },
      { data: [...file], x, y }
    );

  test('makes every file from one SVG', async ({ page }) => {
    await page.goto('/icons.html');
    await expect(page.locator('#icon-results')).toBeHidden();
    await choose(page, logo);

    for (const [name, size] of Object.entries(PNG_SIZES)) {
      const png = await bytes(page, name);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], name).toEqual([size, size]);
      expect((await pixel(page, png, size / 2, size / 2))[3], `${name} has the logo`).toBe(255);
      // A phone fills a transparent corner itself: iOS uses black.
      const solid = name.startsWith('apple') || name.includes('maskable');
      expect((await pixel(page, png, 0, 0))[3], `${name} corner`).toBe(solid ? 255 : 0);
    }

    const ico = await bytes(page, 'favicon.ico');
    expect(ico.readUInt16LE(2), 'type: icon').toBe(1);
    const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
      const offset = ico.readUInt32LE(6 + 16 * i + 12);
      expect(ico.toString('latin1', offset + 1, offset + 4)).toBe('PNG');
      return ico.readUInt32BE(offset + 16);
    });
    expect(sizes).toEqual([16, 32, 48]);
  });

  test('the background and size apply to phone icons only', async ({ page }) => {
    await page.goto('/icons.html');
    await choose(page, logo);
    await page.locator('#background').fill('#003366');
    await page.locator('#scale').fill('50');

    // Half size: a point at 20% is inside the logo at 80%, and outside it now.
    await expect
      .poll(async () => pixel(page, await bytes(page, 'icon-maskable-512.png'), 102, 256))
      .toEqual([0, 0x33, 0x66, 255]);
    expect((await pixel(page, await bytes(page, 'icon-512.png'), 0, 0))[3]).toBe(0);
  });

  test('says so when the file is not an SVG', async ({ page }) => {
    await page.goto('/icons.html');
    await page
      .locator('#logo')
      .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
    await expect(page.locator('#icon-message')).toHaveText('logo.png could not be read as an SVG.');
    await expect(page.locator('#icon-results')).toBeHidden();
  });

  test('works from file:// and under the strict policy', async ({ page }) => {
    await page.goto('file://' + path.resolve('dist/icons.html'));
    await choose(page, logo);

    await page.route('**/icons.html', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'content-security-policy':
            "script-src 'self'; object-src 'none'; base-uri 'self'; require-trusted-types-for 'script'",
        },
      });
    });
    await page.goto('/icons.html');
    await choose(page, logo);
  });

  test('the shipped icons come from the shipped SVG', async ({ page }) => {
    await page.goto('/icons.html');
    await choose(page, 'src/favicon.svg');

    // Compared by sight, not by bytes: PNG output differs between versions.
    for (const [name, size] of Object.entries(PNG_SIZES)) {
      const difference = await page.evaluate(
        async ({ shipped, name, size }) => {
          const read = async (blob) => {
            const context = new OffscreenCanvas(size, size).getContext('2d');
            context.drawImage(await createImageBitmap(blob), 0, 0);
            return context.getImageData(0, 0, size, size).data;
          };
          const link = document.querySelector(`a[download="${name}"]`);
          const a = await read(await (await fetch(link.href)).blob());
          const b = await read(new Blob([new Uint8Array(shipped)]));
          let far = 0;
          for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 48) far++;
          return far / a.length;
        },
        { shipped: [...fs.readFileSync(path.join('dist', name))], name, size }
      );
      expect(difference, `${name}: run npm run icons`).toBeLessThan(0.005);
    }
  });

  test('fits a phone, and shows the color in its color input', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/icons.html');
    await choose(page, logo);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const swatch = await page.locator('#background').evaluate((el) => {
      const style = getComputedStyle(el);
      return el.clientHeight - parseFloat(style.paddingBlockStart) - parseFloat(style.paddingBlockEnd);
    });
    expect(swatch).toBeGreaterThan(12);
  });
});
