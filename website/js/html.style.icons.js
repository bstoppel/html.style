/**
 * Makes the icon files of a site from one SVG, for icons.html.
 *
 * Everything happens in the page. Nothing is uploaded, and no tool has to be
 * installed. `npm run icons` drives the same page, so html.style's own icons
 * and yours come from the same code.
 *
 * A classic script, so the page works from file://.
 */
(() => {
  const form = document.querySelector('#icon-form');
  if (!form) return;

  const results = document.querySelector('#icon-results');
  const message = document.querySelector('#icon-message');

  /**
   * `solid` icons get the background color and room around the logo. iOS fills
   * transparent pixels with black, and Android cuts the icon into its own shape.
   */
  const PNGS = [
    { name: 'apple-touch-icon.png', size: 180, solid: true },
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
    { name: 'icon-maskable-512.png', size: 512, solid: true },
  ];

  /** One .ico holds several sizes. Browsers and other tools pick from them. */
  const ICO_SIZES = [16, 32, 48];

  /** Object URLs hold memory until they are released, so each run frees the last one's. */
  let urls = [];

  /** A newer run makes an older one stale, for example while a slider moves. */
  let run = 0;

  function urlFor(blob) {
    const url = URL.createObjectURL(blob);
    urls.push(url);
    return url;
  }

  /**
   * Firefox draws nothing on a canvas from an SVG with no width and height, and
   * many logo files have only a viewBox. This sets both on the root tag. It
   * edits the text because parsing it as markup is a Trusted Types sink.
   */
  function withSize(svg, size) {
    return svg.replace(/<svg\b(?:"[^"]*"|'[^']*'|[^>"'])*>/, (tag) =>
      tag
        .replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g, '')
        .replace('<svg', `<svg width="${size}" height="${size}"`)
    );
  }

  async function draw(svg, size, { background, scale = 1 } = {}) {
    const inner = Math.round(size * scale);
    const url = URL.createObjectURL(new Blob([withSize(svg, inner)], { type: 'image/svg+xml' }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();

      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      if (background) {
        context.fillStyle = background;
        context.fillRect(0, 0, size, size);
      }
      const offset = (size - inner) / 2;
      context.drawImage(image, offset, offset, inner, inner);
      return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** An .ico file is a small table of sizes and offsets, then the PNG files. */
  async function ico(svg) {
    const images = await Promise.all(
      ICO_SIZES.map(async (size) => new Uint8Array(await (await draw(svg, size)).arrayBuffer()))
    );
    const header = new DataView(new ArrayBuffer(6 + 16 * images.length));
    header.setUint16(2, 1, true); // type: icon
    header.setUint16(4, images.length, true);

    let offset = header.byteLength;
    images.forEach((image, i) => {
      const entry = 6 + 16 * i;
      header.setUint8(entry, ICO_SIZES[i]);
      header.setUint8(entry + 1, ICO_SIZES[i]);
      header.setUint16(entry + 4, 1, true); // color planes
      header.setUint16(entry + 6, 32, true); // bits per pixel
      header.setUint32(entry + 8, image.length, true);
      header.setUint32(entry + 12, offset, true);
      offset += image.length;
    });
    return new Blob([header, ...images], { type: 'image/x-icon' });
  }

  function show(name, blob) {
    const url = urlFor(blob);
    for (const link of results.querySelectorAll('a[download]')) {
      if (link.download === name) link.href = url;
    }
    for (const image of results.querySelectorAll('img[data-icon]')) {
      if (image.dataset.icon === name) image.src = url;
    }
  }

  async function update() {
    const file = form.elements.logo.files[0];
    if (!file) return;

    const current = ++run;
    const background = form.elements.background.value;
    const scale = Number(form.elements.scale.value) / 100;

    try {
      const svg = await file.text();
      const files = [
        ['favicon.svg', new Blob([svg], { type: 'image/svg+xml' })],
        ['favicon.ico', await ico(svg)],
      ];
      for (const { name, size, solid } of PNGS) {
        files.push([name, await draw(svg, size, solid ? { background, scale } : {})]);
      }
      if (current !== run) return;

      const stale = urls;
      urls = [];
      for (const [name, blob] of files) show(name, blob);
      stale.forEach((url) => URL.revokeObjectURL(url));

      results.hidden = false;
      message.textContent = `Made ${files.length} files from ${file.name}.`;
    } catch {
      if (current !== run) return;
      results.hidden = true;
      message.textContent = `${file.name} could not be read as an SVG.`;
    }
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', (event) => event.preventDefault());
})();
