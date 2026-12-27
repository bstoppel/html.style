# Site navigation

How the site header turns its links into a menu when it is narrow, with no
script and no width media query.

- **A container query decides.** The header is the container. At any width,
  either the links show or the toggle does. That is a choice between two states,
  so a container query fits, and an intrinsic layout switch does not.
- **The toggle is native.** A `<button popovertarget>` opens the list, which has
  the `popover` attribute. The browser handles Escape, outside clicks, and the
  expanded state that assistive technology reads.
- **There is one list of links.** When the header is wide, CSS puts the popover
  back in the normal flow. The author writes the links once.
- **The markup is ordinary navigation:** a `<nav>`, plain links, and
  `aria-current="page"` on the current one.

## What not to use

- **`<hs-menu>` or `role="menu"`.** They are for actions, with arrow keys between
  items. Navigation is a list of links, reached with Tab.
- **`<details>`.** Assistive technology announces it as a disclosure of content,
  which does not describe a navigation menu.
- **A second copy of the links** for the narrow layout. Every change would have
  to be made twice.

Menus with nested levels are not covered.
