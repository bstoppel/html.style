/**
 * Anchor positioning for floating components.
 *
 * `<hs-menu>` and `<hs-tooltip>` both need a box placed against a trigger and
 * moved when it would leave the viewport. CSS Anchor Positioning does both:
 * `position-area` places the box, and `position-try-fallbacks` flips it. It is
 * inside the 2026 browser floor, so the platform does all of the placing.
 * docs/positioning.md has the decision record.
 *
 * What is left for script is the pairing. Anchor names are idents, every
 * trigger and box pair needs its own, and a light-DOM component cannot know
 * which names are free on the consumer's page. So `tether` generates a name,
 * puts it on both elements, and this module holds the rules that read it.
 *
 * ## Using it
 *
 *     import { anchorStyles, tether } from './position.js';
 *
 *     static styles = [anchorStyles, css`...`];
 *
 *     #detach = null;
 *
 *     #open() {
 *       this.#panel.showPopover();
 *       this.#detach = tether(this.#panel, this.#button);
 *     }
 *
 *     #close() {
 *       this.#detach?.();
 *       this.#detach = null;
 *       this.#panel.hidePopover();
 *     }
 *
 * The floating element is expected to be a popover: the top layer and light
 * dismiss come from the platform, and reimplementing either would break the
 * rule in CONTRIBUTING.
 *
 * ## Contract
 *
 *   data-hs-anchored    present while the box is tethered
 *   --hs-anchor-gap     distance from the anchor, set by components and
 *                       consumers. A token like every other setting, so it
 *                       themes and scales with the rest.
 *
 * Nothing reports which side won. Anchor positioning exposes no way to read
 * back which `position-try-fallbacks` tactic applied, so nothing that has to
 * survive a flip — a tooltip arrow, say — can be styled from an attribute.
 */

/**
 * The `position-area` for each placement and alignment. `span-self-inline-end`
 * reads oddly until you say it out loud: the box starts at the anchor's
 * inline-start edge and runs the other way, which is what lining up their start
 * edges means.
 *
 * The keywords are the `self-` forms because a plain `inline-end` follows the
 * CONTAINING BLOCK's direction. A popover's containing block is the viewport,
 * which takes the document root's direction, so a menu inside an RTL subtree
 * of an LTR page would line up its left edges. The `self-` forms follow the
 * floating element's own direction, which it inherits from where it was
 * authored.
 *
 * Centring is `span-all`, not `center`. A position-area cell is also the box's
 * containing block, so `center` would cap the box at the ANCHOR's width — a
 * tooltip on an 80px button wrapping into a column four lines tall. `span-all`
 * gives it the whole inline axis and still centres it on the anchor.
 */
const AREA = {
  'block-end start': 'self-block-end span-self-inline-end',
  'block-end end': 'self-block-end span-self-inline-start',
  'block-end center': 'self-block-end span-all',
  'block-start start': 'self-block-start span-self-inline-end',
  'block-start end': 'self-block-start span-self-inline-start',
  'block-start center': 'self-block-start span-all',
};

/**
 * The positioning rules. A component adds this to its own `static styles`; it
 * has to live in the same shadow root as the floating element, because outside
 * CSS cannot reach in.
 *
 * A native `CSSStyleSheet` rather than Lit's `css` tag, so this module imports
 * nothing. That keeps it loadable straight from `dist/components/`, which the
 * Lit-importing component modules are not.
 */
export const anchorStyles = new CSSStyleSheet();

anchorStyles.replaceSync(`
  [data-hs-anchored] {
    position: fixed;
    /* A popover's UA styles centre it with inset: 0 and margin: auto. Clear
       both, so position-area decides where the box goes. */
    inset: auto;
    /* The gap is a block-axis margin and never a uniform one: an inline margin
       would push the box off the very edge it is being lined up with. */
    margin-block: var(--hs-anchor-gap, var(--space-component, 0.5rem));
    margin-inline: 0;
    position-anchor: var(--hs-anchor-name);
    position-area: var(--hs-anchor-area);
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
`);

/**
 * Put the anchor stylesheet on a root that needs it.
 *
 * A shadow component adds `anchorStyles` to its own `static styles`. A light-DOM
 * one cannot: its floating element sits in the consumer's document, and that is
 * the root the rules have to reach. Additive and idempotent, and every rule in
 * the sheet is scoped to `[data-hs-anchored]`, which nothing but this module
 * ever sets.
 *
 * @param {Document|ShadowRoot} root - Usually `element.getRootNode()`.
 */
export function adoptAnchorStyles(root) {
  if (root.adoptedStyleSheets.includes(anchorStyles)) return;
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, anchorStyles];
}

/** Anchor names are idents and every pairing needs its own, so they are generated. */
let names = 0;

/**
 * Place `floating` against `anchor`, and keep it placed.
 *
 * @param {HTMLElement} floating - The box being placed. Usually a popover.
 * @param {HTMLElement} anchor - What it is placed against.
 * @param {object} [options]
 * @param {'block-end'|'block-start'} [options.placement] - Preferred side.
 *   Flips to the other one when the box would not fit.
 * @param {'start'|'end'|'center'} [options.align] - Preferred inline alignment.
 *   `start` and `end` flip the same way; `center` stays centred and is kept
 *   inside its containing block instead.
 * @returns {() => void} Undoes everything this set. Call it on close.
 */
export function tether(floating, anchor, options = {}) {
  const { placement = 'block-end', align = 'start' } = options;
  const name = `--hs-anchor-${++names}`;

  anchor.style.setProperty('anchor-name', name);
  floating.style.setProperty('--hs-anchor-name', name);
  floating.style.setProperty('--hs-anchor-area', AREA[`${placement} ${align}`]);
  floating.dataset.hsAnchored = '';

  return () => {
    anchor.style.removeProperty('anchor-name');
    floating.style.removeProperty('--hs-anchor-name');
    floating.style.removeProperty('--hs-anchor-area');
    delete floating.dataset.hsAnchored;
  };
}
