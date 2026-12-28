# Favicon Generation Guide

The `favicon.svg` file is an orange circle with "hs" cut out of it, so the background shows through the letters. The letters come from [Nabla](https://fonts.google.com/specimen/Nabla), a 3D color font under the SIL Open Font License 1.1. The icon uses only the front face of each letter, turned upright, because the 3D sides are too small to see in a browser tab. The letters are outlines, not text, because an SVG used as an icon cannot load a web font. They run past the edge of the circle on purpose. The website header uses the full name in the 3D form, in `website/logo.svg`.

To generate PNG fallbacks for broader compatibility, use one of these methods:

## Option 1: Using Sharp (Node.js)

```bash
npm install sharp
```

```javascript
const sharp = require('sharp');
const fs = require('fs');

const sizes = [16, 32, 180, 192, 512];
const svg = fs.readFileSync('favicon.svg');

sizes.forEach(size => {
  sharp(svg)
    .resize(size, size)
    .png()
    .toFile(`favicon-${size}x${size}.png`)
    .then(() => console.log(`Generated ${size}x${size}`));
});
```

## Option 2: Using ImageMagick

```bash
# 16x16 and 32x32 for favicon.ico
magick favicon.svg -resize 16x16 favicon-16x16.png
magick favicon.svg -resize 32x32 favicon-32x32.png

# Apple touch icon
magick favicon.svg -resize 180x180 apple-touch-icon.png

# Android icons for PWA
magick favicon.svg -resize 192x192 android-chrome-192x192.png
magick favicon.svg -resize 512x512 android-chrome-512x512.png

# Combine into .ico file
magick favicon-16x16.png favicon-32x32.png favicon.ico
```

## Option 3: Using Inkscape

```bash
inkscape favicon.svg --export-filename=favicon-16x16.png -w 16 -h 16
inkscape favicon.svg --export-filename=favicon-32x32.png -w 32 -h 32
inkscape favicon.svg --export-filename=apple-touch-icon.png -w 180 -h 180
inkscape favicon.svg --export-filename=android-chrome-192x192.png -w 192 -h 192
inkscape favicon.svg --export-filename=android-chrome-512x512.png -w 512 -h 512
```

## Option 4: Online Tools

- [RealFaviconGenerator](https://realfavicongenerator.net/) - Upload SVG, generates all sizes
- [Favicon.io](https://favicon.io/) - Simple favicon generator

## Required Files

After generation, put the files next to `favicon.svg` in your copy of `dist/`
(see [Link the Fallbacks](#link-the-fallbacks)). You should have:

```
dist/
├── favicon.svg              # Modern browsers
├── favicon.ico              # Legacy browsers (16x16, 32x32)
├── favicon-16x16.png        # Fallback
├── favicon-32x32.png        # Fallback
├── apple-touch-icon.png     # iOS (180x180)
├── android-chrome-192x192.png  # Android/PWA
└── android-chrome-512x512.png  # Android/PWA
```

## Dark Mode Note

The orange circle is visible in light and dark mode. The letters are transparent, so they take the color of the browser tab. The SVG and the PNG files match.

iOS fills transparent pixels of `apple-touch-icon.png` with black, so the letters and the corners outside the circle turn black there. For that file, flatten the icon onto an opaque background first, for example `magick favicon.svg -background white -flatten -resize 180x180 apple-touch-icon.png`.

## Link the Fallbacks

The starter links only `favicon.svg`, which every floor browser renders. It
links no file that it does not ship. `build.js` copies only `favicon.svg` from
`src/`, so put the generated files next to it in your copy of `dist/`. Then
add them to each page's `<head>`, with relative paths so they also resolve
from `file://`:

```html
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
```

And to the `icons` list in `site.webmanifest`:

```json
{ "src": "android-chrome-192x192.png", "sizes": "192x192", "type": "image/png" },
{ "src": "android-chrome-512x512.png", "sizes": "512x512", "type": "image/png" }
```
