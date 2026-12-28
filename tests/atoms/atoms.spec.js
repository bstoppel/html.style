import { test, expect } from '@playwright/test';

/**
 * Atoms are semantic HTML styled directly, and the framework's whole claim is
 * that writing plain markup is enough. That only holds while every element the
 * reset touches gets something back.
 *
 * These assert computed style rather than the presence of a rule, because the
 * failure being guarded against is an element rendering as undifferentiated
 * text — which is what `<blockquote>` did: the reset zeroes every margin, and
 * nothing replaced it, so a quotation was indistinguishable from a paragraph.
 */

const computed = (page, selector, properties) =>
  page.evaluate(
    ({ selector, properties }) => {
      const style = getComputedStyle(document.querySelector(selector));
      return Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]));
    },
    { selector, properties }
  );

test.describe('atoms', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/examples.html');
  });

  test('hidden hides an element, whatever display it has', async ({ page }) => {
    const shown = await page.evaluate(() => {
      const selectors = [
        'section', 'button', 'img', 'table', 'hs-card', 'hs-alert', 'hs-field',
        ...['stack', 'cluster', 'grid', 'switcher', 'sidebar', 'frame', 'card', 'alert', 'badge', 'card-grid', 'hero'].map((c) => `.${c}`),
      ];
      return selectors.filter((selector) => {
        const isClass = selector.startsWith('.');
        const el = document.createElement(isClass ? 'div' : selector);
        if (isClass) el.className = selector.slice(1);
        el.hidden = true;
        document.body.append(el);
        const visible = getComputedStyle(el).display !== 'none';
        el.remove();
        return visible;
      });
    });
    expect(shown).toEqual([]);
  });

  test('hidden beats a consumer display rule, even an important one', async ({ page }) => {
    const display = await page.evaluate(() => {
      // An unlayered consumer stylesheet, as a site would add after ours.
      const style = document.createElement('style');
      style.textContent = '.consumer-flex { display: flex !important; }';
      document.head.append(style);
      const el = document.createElement('div');
      el.className = 'consumer-flex';
      el.hidden = true;
      document.body.append(el);
      return getComputedStyle(el).display;
    });
    expect(display).toBe('none');
  });

  test('hidden="until-found" stays available to find-in-page', async ({ page }) => {
    const display = await page.evaluate(() => {
      const el = document.createElement('div');
      el.setAttribute('hidden', 'until-found');
      document.body.append(el);
      return getComputedStyle(el).display;
    });
    expect(display).not.toBe('none');
  });

  test('a quotation does not read as body text', async ({ page }) => {
    const quote = await computed(page, 'blockquote', [
      'border-inline-start-width',
      'padding-inline-start',
      'color',
    ]);
    const paragraph = await computed(page, 'main p', ['color']);

    // The rule beside it is what says "quote"; an indent alone reads as an
    // accident of layout.
    expect(Number.parseFloat(quote['border-inline-start-width'])).toBeGreaterThan(0);
    expect(Number.parseFloat(quote['padding-inline-start'])).toBeGreaterThan(0);
    expect(quote.color).not.toBe(paragraph.color);
  });

  test('a description list distinguishes terms from descriptions', async ({ page }) => {
    const term = await computed(page, 'dt', ['font-weight']);
    const description = await computed(page, 'dd', ['padding-inline-start']);

    expect(term['font-weight']).toBe('600');
    expect(Number.parseFloat(description['padding-inline-start'])).toBeGreaterThan(0);
  });

  test('weights apply to a static font, not only to a variable one (#127)', async ({ page }) => {
    // font-variation-settings: "wght" only moves a font that has a wght axis.
    // Georgia, Arial and the serif stack have none, so every weight set that
    // way computed to 400 and drew as body text. font-weight drives the wght
    // axis on a variable font and picks the nearest face on a static one.
    const weights = await page.evaluate(() => {
      const box = document.createElement('div');
      box.style.fontFamily = 'Georgia, serif';
      box.innerHTML = `
        <h2>Heading</h2>
        <p><strong>strong</strong> <b>b</b></p>
        <dl><dt>Term</dt><dd>Description</dd></dl>
        <button type="button">Button</button>
        <label for="weight-probe">Label</label><input id="weight-probe">
        <fieldset><legend>Legend</legend></fieldset>
        <details><summary>Summary</summary></details>
        <table><tr><th>Header</th></tr></table>`;
      document.body.append(box);
      const selectors = ['h2', 'strong', 'b', 'dt', 'button', 'label', 'legend', 'summary', 'th'];
      return Object.fromEntries(
        selectors.map((s) => [s, getComputedStyle(box.querySelector(s)).fontWeight])
      );
    });

    expect(weights).toEqual({
      h2: '700',
      strong: '600',
      b: '600',
      dt: '600',
      button: '500',
      label: '500',
      legend: '600',
      summary: '600',
      th: '600',
    });
  });

  test('a table caption is aligned with its cells, not centred', async ({ page }) => {
    const caption = await computed(page, 'caption', ['text-align', 'padding-block-end']);

    // The UA centres it, which reads as a title floating above an unrelated
    // table rather than a label belonging to it.
    expect(caption['text-align']).toBe('start');
    expect(Number.parseFloat(caption['padding-block-end'])).toBeGreaterThan(0);
  });

  test('a highlight inherits the text colour so it survives dark mode', async ({ page }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/examples.html');

      const mark = await computed(page, 'mark', ['color']);
      const body = await computed(page, 'body', ['color']);

      // The UA's black-on-yellow is unreadable once the surface goes dark.
      // Inheriting means a highlight can never contrast worse than the text
      // around it.
      expect(mark.color, colorScheme).toBe(body.color);
    }
  });

  test('widgets the browser draws are themed rather than rebuilt', async ({ page }) => {
    // Resolve the token through an element rather than reading the custom
    // property, which comes back as the unresolved light-dark() text while
    // accent-color comes back already resolved for the current scheme.
    const action = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--color-action-primary)';
      document.body.append(probe);
      const resolved = getComputedStyle(probe).color;
      probe.remove();
      return resolved;
    });

    for (const selector of [
      'input[type="checkbox"]',
      'input[type="radio"]',
      'input[type="range"]',
      'progress',
    ]) {
      const { 'accent-color': accent } = await computed(page, selector, ['accent-color']);
      expect(accent, selector).toBe(action);
    }
  });

  test('a range slider is not framed like a text box', async ({ page }) => {
    const range = await computed(page, 'input[type="range"]', [
      'border-top-width',
      'padding-top',
    ]);

    // The shared input rule would wrap the slider in the border and padding
    // meant for something you type into.
    expect(Number.parseFloat(range['border-top-width'])).toBe(0);
    expect(Number.parseFloat(range['padding-top'])).toBe(0);
  });

  test('meter keeps its own value-based colouring', async ({ page }) => {
    const meter = await computed(page, 'meter', ['accent-color']);

    // Deliberate: a meter's green/amber/red says whether the value is good,
    // which is information the brand colour would destroy.
    expect(meter['accent-color']).toBe('auto');
  });
});

/**
 * The neutral ramp carries a trace of the brand hue, which is what stops a
 * surface reading as a slab of grey next to a coloured button.
 *
 * The visual snapshots do not cover this: a palette shift this subtle falls
 * under Playwright's per-pixel threshold and the screenshots pass unchanged.
 * Asserting the channels directly is what catches it.
 */
test.describe('media sizing (#130)', () => {
  // width and height attributes map to presentational width and height. The
  // reset caps the width at the container; without block-size: auto the
  // attribute height stays, and a 1200x600 image in a 300px column draws
  // 300x600.
  test('img and video keep their attribute ratio in a narrow container', async ({ page }) => {
    await page.goto('/examples.html');

    const sizes = await page.evaluate(async () => {
      const box = document.createElement('div');
      box.style.cssText = 'display: block; inline-size: 300px';
      const img = document.createElement('img');
      img.alt = '';
      img.width = 1200;
      img.height = 600;
      img.src =
        "data:image/svg+xml," +
        encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='600'/>");
      const video = document.createElement('video');
      video.width = 1200;
      video.height = 600;
      box.append(img, video);
      document.body.append(box);
      await img.decode();
      const size = (el) => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height };
      };
      return { img: size(img), video: size(video) };
    });

    expect(sizes.img).toEqual({ width: 300, height: 150 });
    expect(sizes.video).toEqual({ width: 300, height: 150 });
  });

  // The attributes map to aspect-ratio: auto W / H, and the "auto" lets the
  // file's own ratio win once it loads. So block-size: auto drops the height
  // attribute: a 64x64 img of a 2:1 file draws 64x32, not a 64x64 crop. A
  // fixed-size crop needs a CSS block-size (or .frame). This pins that
  // behaviour change so it stays documented.
  test('a loaded img takes its file ratio over a mismatched attribute ratio', async ({ page }) => {
    await page.goto('/examples.html');

    const sizes = await page.evaluate(async () => {
      const src =
        "data:image/svg+xml," +
        encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='600'/>");
      const make = (style) => {
        const img = document.createElement('img');
        img.alt = '';
        img.width = 64;
        img.height = 64;
        img.src = src;
        if (style) img.style.cssText = style;
        return img;
      };
      const auto = make('');
      const crop = make('block-size: 64px; object-fit: cover');
      const frame = document.createElement('div');
      frame.className = 'frame';
      frame.style.cssText = 'inline-size: 64px; --frame-ratio: 1';
      const framed = make('');
      frame.append(framed);
      document.body.append(auto, crop, frame);
      await Promise.all([auto.decode(), crop.decode(), framed.decode()]);
      const size = (el) => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height };
      };
      return { auto: size(auto), crop: size(crop), framed: size(framed) };
    });

    expect(sizes.auto).toEqual({ width: 64, height: 32 });
    expect(sizes.crop).toEqual({ width: 64, height: 64 });
    expect(sizes.framed).toEqual({ width: 64, height: 64 });
  });
});

test.describe('surface tint', () => {
  /** Resolve a token to its rendered channels. */
  const channels = (page, token) =>
    page.evaluate((name) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${name})`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();

      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return { r, g, b };
    }, token);

  const surfaces = [
    '--color-surface-base',
    '--color-surface-elevated',
    '--color-surface-sunken',
  ];

  for (const colorScheme of ['light', 'dark']) {
    test(`every surface carries the brand hue in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/examples.html');

      for (const token of surfaces) {
        const { r, g, b } = await channels(page, token);
        // Achromatic means all three channels are equal. Any tint at all breaks
        // that, which is a cheap and exact test for "not grey".
        expect(r === g && g === b, `${token} in ${colorScheme}`).toBe(false);
      }
    });
  }

  test('setting the chroma to zero returns a strictly grey ramp', async ({ page }) => {
    await page.goto('/examples.html');
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--p-neutral-chroma', '0')
    );

    // The tint is one dial, and turning it off has to actually turn it off.
    for (const token of surfaces) {
      const { r, g, b } = await channels(page, token);
      expect(r === g && g === b, token).toBe(true);
    }
  });

  test('the tint does not cost text contrast', async ({ page }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/examples.html');

      const ratio = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const luminance = (css) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
            const channel = v / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const resolve = (name) => {
          const probe = document.createElement('span');
          probe.style.color = `var(${name})`;
          document.body.append(probe);
          const value = getComputedStyle(probe).color;
          probe.remove();
          return value;
        };

        const text = luminance(resolve('--color-text-primary'));
        const surface = luminance(resolve('--color-surface-base'));
        const [high, low] = text > surface ? [text, surface] : [surface, text];
        return (high + 0.05) / (low + 0.05);
      });

      // Guards the dial being turned up far enough to matter. Body text sits
      // near 18:1 either way; AA needs 4.5:1.
      expect(ratio, colorScheme).toBeGreaterThan(7);
    }
  });
});

test.describe('text on a fill', () => {
  test('a button label meets AA on every brand, and on any fill a consumer sets', async ({ page }) => {
    // The label comes from contrast-color(), so it follows the fill rather than
    // assuming the default brand's lightness. A fixed light label failed AA on
    // the blue (3.93:1) and green (4.24:1) presets, and on any pale override.
    const cases = [
      ...['', 'blue', 'green', 'red', 'orange'].map((brand) => ({ brand })),
      { fill: 'oklch(0.85 0.15 95)' }, // pale yellow
      { fill: 'oklch(0.62 0 0)' }, // mid grey, near the black/white crossover
      { fill: 'oklch(0.3 0.1 260)' }, // deep navy
    ];

    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/examples.html');

      const results = await page.evaluate((cases) => {
        // The brand hue and the button background both transition. Measure
        // where they come to rest, not a frame of the fade.
        const still = document.createElement('style');
        still.textContent = '*, :root { transition: none !important; }';
        document.head.append(still);

        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const luminance = (css) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
            const channel = v / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };

        const root = document.documentElement;
        const button = document.createElement('button');
        button.textContent = 'Probe';
        document.body.append(button);

        return cases.map(({ brand, fill }) => {
          if (brand) root.dataset.brand = brand;
          else delete root.dataset.brand;
          if (fill) root.style.setProperty('--color-action-primary', fill);
          else root.style.removeProperty('--color-action-primary');

          const style = getComputedStyle(button);
          const text = luminance(style.color);
          const surface = luminance(style.backgroundColor);
          const [high, low] = text > surface ? [text, surface] : [surface, text];
          return { label: brand || fill || 'default', color: style.color, ratio: (high + 0.05) / (low + 0.05) };
        });
      }, cases);

      for (const { label, color, ratio } of results) {
        expect(ratio, `${colorScheme} ${label}`).toBeGreaterThanOrEqual(4.5);
        // contrast-color() resolves to black or white and nothing between.
        expect(['rgb(0, 0, 0)', 'rgb(255, 255, 255)'], `${colorScheme} ${label}`).toContain(color);
      }
    }
  });
});

test.describe(':user-valid / :user-invalid (#74)', () => {
  // #text-input and #email-input are bare atoms - no <hs-field>, no JS of
  // any kind - which is the point: this used to need a hand-rolled
  // blur/focus listener pair to get this feedback (removed from
  // html.style.js, along with the rest of FormEnhancements, #135). Native
  // pseudo-classes now cover any
  // input/select/textarea on the page for free.
  test('an untouched required field is not flagged on load', async ({ page }) => {
    await page.goto('/examples.html');
    const state = await page.locator('#text-input').evaluate((el) => ({
      invalid: el.matches(':user-invalid'),
      valid: el.matches(':user-valid'),
    }));
    expect(state.invalid).toBe(false);
    expect(state.valid).toBe(false);
  });

  test('blurring an invalid bare input borders it red, no hs-field involved', async ({ page }) => {
    await page.goto('/examples.html');
    const input = page.locator('#email-input');

    const before = await input.evaluate((el) => getComputedStyle(el).borderColor);
    await input.fill('not-an-email');
    await input.blur();
    await page.waitForTimeout(350);
    const after = await input.evaluate((el) => ({
      matchesUserInvalid: el.matches(':user-invalid'),
      borderColor: getComputedStyle(el).borderColor,
    }));

    expect(after.matchesUserInvalid).toBe(true);
    expect(after.borderColor).not.toBe(before);
  });

  test('fixing it live, while still focused, clears the red border', async ({ page }) => {
    await page.goto('/examples.html');
    const input = page.locator('#email-input');

    await input.fill('not-an-email');
    await input.blur();
    await page.waitForTimeout(350);
    const flagged = await input.evaluate((el) => el.matches(':user-invalid'));

    // Refocus and correct it without blurring again - :user-invalid
    // revalidates on every keystroke once it has matched once.
    await input.fill('someone@example.com');
    await page.waitForTimeout(350);
    const fixed = await input.evaluate((el) => ({
      invalid: el.matches(':user-invalid'),
      valid: el.matches(':user-valid'),
      borderColor: getComputedStyle(el).borderColor,
    }));

    expect(flagged).toBe(true);
    expect(fixed.invalid).toBe(false);
    expect(fixed.valid).toBe(true);
  });
});

test.describe('textarea field-sizing', () => {
  // field-sizing: content grows the box with its text and no script. It also
  // stops `rows` from sizing the box, which typed attr() puts back as the
  // minimum. #textarea in examples.html has rows="4".
  const height = (page) =>
    page.locator('#textarea').evaluate((el) => Math.round(el.getBoundingClientRect().height));

  test('starts at the height rows asks for, and grows as text is typed', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/examples.html');

    const lineHeight = await page
      .locator('#textarea')
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).lineHeight));
    const empty = await height(page);

    await page.locator('#textarea').fill(Array.from({ length: 8 }, (_, i) => `line ${i + 1}`).join('\n'));
    const eight = await height(page);

    // Four rows of text plus padding and border; an unsized field-sizing box
    // would be one line tall.
    expect(empty).toBeGreaterThan(4 * lineHeight);
    expect(empty).toBeLessThan(5 * lineHeight);
    // Four more lines than rows asked for, four more line heights.
    expect(eight - empty).toBeCloseTo(4 * lineHeight, -1);
  });

  test('stops growing at half the viewport, then scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/examples.html');

    await page.locator('#textarea').fill(Array.from({ length: 60 }, (_, i) => `line ${i + 1}`).join('\n'));
    const scrolls = await page
      .locator('#textarea')
      .evaluate((el) => el.scrollHeight > el.clientHeight);

    expect(await height(page)).toBe(400);
    expect(scrolls).toBe(true);
  });

  test('a wide cols floor still fits a narrow container', async ({ page }) => {
    // min-inline-size beats max-inline-size, so the cols floor has to be
    // clamped to the container or the field overflows it (WCAG 1.4.10).
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/examples.html');

    const sizes = await page.evaluate(() => {
      const box = document.createElement('div');
      box.style.cssText = 'display: block; inline-size: 300px';
      const field = document.createElement('textarea');
      field.setAttribute('cols', '60');
      field.style.inlineSize = '100%';
      box.append(field);
      document.body.append(box);
      return {
        field: field.getBoundingClientRect().width,
        box: box.getBoundingClientRect().width,
      };
    });

    expect(sizes.field).toBeLessThanOrEqual(sizes.box);
  });

  test('cols still sets the width when there is room', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/examples.html');

    const widths = await page.evaluate(() => {
      // A plain block box: the page body may stretch its children.
      const make = (cols) => {
        const box = document.createElement('div');
        box.style.cssText = 'display: block; inline-size: 1000px';
        const field = document.createElement('textarea');
        field.setAttribute('cols', String(cols));
        box.append(field);
        document.body.append(box);
        return field.getBoundingClientRect().width;
      };
      return { narrow: make(20), wide: make(60) };
    });

    expect(widths.wide).toBeGreaterThan(widths.narrow);
  });
});
