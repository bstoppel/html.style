# Positioning floating elements

How `<hs-menu>`, `<hs-tooltip>`, and the `<hs-combobox>` list are placed next to
their trigger.

## Menu and tooltip

The platform does the placing:

- **The Popover API** puts the box in the top layer and closes it on an outside
  click.
- **CSS anchor positioning** places the box. `position-area` sets the side, and
  `position-try-fallbacks` flips it when it would leave the viewport.

Script does one job. Every trigger and box pair needs its own anchor name, and a
component cannot know which names are free on the page. `tether()` in
`src/components/position.js` generates one.

**Use the `self-` keywords,** such as `self-block-end span-self-inline-end`. A
plain keyword follows the direction of the containing block. For a popover, that
is the viewport, so a menu in a right-to-left section of a left-to-right page
lines up with the wrong edge.

Set `--hs-anchor-gap` to change the distance from the trigger.

## Combobox

The list sits directly under its input with `position: absolute`. It is not a
popover and is not in the top layer.

- The list and the input stay in one shadow root, so `aria-activedescendant` and
  `aria-controls` can refer to each other.
- A popover would bring its own way to close, which would compete with the
  combobox's handling of Escape.

The cost is that an ancestor with `overflow: hidden` clips the list. Anchor
positioning could remove that limit. It is open work.
