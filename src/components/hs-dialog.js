/**
 * <hs-dialog> — light DOM, wrapping a real <dialog>.
 *
 * The platform already does the hard parts: the top layer, the backdrop, the
 * focus trap, inert-ing the page behind, Escape to close, returning focus to
 * whatever opened it, and `<form method="dialog">`. None of that is
 * reimplemented here — a native <dialog> does it, and this element wraps one.
 *
 * What it adds is the part the platform leaves to script:
 *
 *   - `<dialog open>` shows NON-modally. A bare `<dialog>` can open as a modal
 *     from a button with `commandfor` and `command="show-modal"`, but a built-in
 *     command cannot target this wrapper, and a modal has no attribute for its
 *     state. The `open` attribute here means modal.
 *   - Backdrop dismissal, as an attribute. This sets the native `closedBy`, so
 *     the PLATFORM does the dismissing; `persistent` narrows it to Escape.
 *   - An accessible name. The <dialog> is named from its first heading, so a
 *     screen reader announces more than "dialog". `aria-label` or
 *     `aria-labelledby` on the host replace that, and are passed to the
 *     <dialog>, where they take effect.
 *
 * Children are moved into the <dialog> once, on connect, so consumers write
 * their content directly and `<form method="dialog">` still finds its ancestor:
 *
 *   <hs-dialog id="confirm">
 *     <h2>Delete this?</h2>
 *     <form method="dialog">
 *       <button value="cancel">Cancel</button>
 *       <button value="delete">Delete</button>
 *     </form>
 *   </hs-dialog>
 *
 * @element hs-dialog
 * @summary A modal dialog, built on the native `<dialog>`.
 *
 * @cssprop [--hs-dialog-max-inline-size] - Maximum dialog width.
 * @cssprop [--hs-dialog-padding] - Internal padding.
 * @cssprop [--hs-dialog-radius] - Corner radius.
 * @cssprop [--hs-dialog-background] - Dialog surface.
 * @cssprop [--hs-dialog-backdrop] - Backdrop color.
 *
 * @attr {boolean} open - Present means the dialog is open, as a modal.
 * @attr {boolean} persistent - Do not close on backdrop click. Escape still
 *   works; the platform owns that and it is not overridden.
 * @attr {string} aria-label - Accessible name for the dialog. Passed to the
 *   wrapped <dialog>. Without it, or `aria-labelledby`, the dialog is named
 *   from its first heading.
 * @attr {string} aria-labelledby - IDs of the elements that name the dialog.
 *   Passed to the wrapped <dialog>, and takes precedence over `aria-label`.
 *
 * @slot - The dialog's content.
 *
 * @fires hs-open - Fired after the dialog opens.
 * @fires hs-close - Fired after it closes. `detail` carries `{ returnValue }`.
 */

export class HsDialog extends HTMLElement {
  static observedAttributes = ['open', 'persistent', 'aria-label', 'aria-labelledby'];

  #dialog = null;
  /** Who set the <dialog>'s name: 'host', 'heading', or null for nobody here. */
  #nameSource = null;

  connectedCallback() {
    if (!this.#dialog) {
      this.#dialog = document.createElement('dialog');
      // Move the authored content inside, so `method="dialog"` forms and
      // autofocus resolve against a real <dialog> ancestor.
      this.#dialog.append(...this.childNodes);
      this.append(this.#dialog);

      this.#dialog.addEventListener('close', this.#onNativeClose);
    }
    this.#syncClosedBy();
    this.#syncName();
    if (this.hasAttribute('open')) this.show();
  }

  attributeChangedCallback(name, previous, current) {
    if (!this.isConnected || previous === current) return;
    if (name === 'persistent') {
      this.#syncClosedBy();
      return;
    }
    if (name === 'aria-label' || name === 'aria-labelledby') {
      this.#syncName();
      return;
    }
    if (name !== 'open') return;
    if (current === null) this.close();
    else this.show();
  }

  /**
   * Hand dismissal to the platform. `any` is light dismiss plus Escape;
   * `closerequest` is Escape only, which is what `persistent` means. Escape is
   * never taken away — a modal the keyboard cannot close is a trap.
   */
  #syncClosedBy() {
    if (!this.#dialog) return;
    this.#dialog.closedBy = this.hasAttribute('persistent') ? 'closerequest' : 'any';
  }

  /**
   * Name the <dialog>. The host is a plain element with no role, so a name set
   * on it would be ignored; the consumer's `aria-label` or `aria-labelledby` is
   * passed to the <dialog> instead. With neither, the first heading names it
   * through ARIA element reflection, so no generated id is needed. A name the
   * consumer set on the <dialog> itself, through `.dialog`, is left alone.
   */
  #syncName() {
    const dialog = this.#dialog;
    if (!dialog) return;
    const label = this.getAttribute('aria-label');
    const labelledBy = this.getAttribute('aria-labelledby');

    if (label !== null || labelledBy !== null) {
      if (label === null) dialog.removeAttribute('aria-label');
      else dialog.setAttribute('aria-label', label);
      // Setting the attribute also drops any reflected heading.
      if (labelledBy === null) dialog.ariaLabelledByElements = null;
      else dialog.setAttribute('aria-labelledby', labelledBy);
      this.#nameSource = 'host';
      return;
    }

    // The host's name was removed: take back what was passed down.
    if (this.#nameSource === 'host') {
      dialog.removeAttribute('aria-label');
      dialog.ariaLabelledByElements = null;
    }

    // Reflection writes an empty aria-labelledby, so an empty one is ours.
    const ownLabelledBy = dialog.getAttribute('aria-labelledby');
    if (dialog.hasAttribute('aria-label') || ownLabelledBy) {
      // aria-labelledby wins over aria-label, so a reflected heading would
      // hide the consumer's aria-label. A consumer's aria-labelledby attribute
      // already replaced the reflected heading, and writing null here would
      // delete that attribute, so leave it.
      if (this.#nameSource === 'heading' && !ownLabelledBy) dialog.ariaLabelledByElements = null;
      this.#nameSource = null;
      return;
    }

    const heading = dialog.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]');
    dialog.ariaLabelledByElements = heading ? [heading] : null;
    this.#nameSource = heading ? 'heading' : null;
  }

  /**
   * The wrapped native element, for anything this API does not cover.
   * Opening it directly with `dialog.showModal()` skips `show()`, so the
   * element neither resets `returnValue` nor fires `hs-open`.
   * @type {HTMLDialogElement | null}
   */
  get dialog() {
    return this.#dialog;
  }

  /**
   * Whether the dialog is open. Set it to open or close the dialog.
   * @type {boolean}
   */
  get open() {
    return this.hasAttribute('open');
  }

  set open(value) {
    this.toggleAttribute('open', Boolean(value));
  }

  /**
   * Open as a modal. Idempotent. Resets the native `returnValue` to an empty
   * string, so a value set on `.dialog` before opening is not kept.
   */
  show() {
    if (!this.#dialog || this.#dialog.open) return;
    // Again here: content can arrive after connect, as a framework render does.
    this.#syncName();
    // Firefox and Safari keep the last answer when Escape or a click outside
    // closes the dialog, so a cancelled "Delete" would report "delete" again.
    this.#dialog.returnValue = '';
    // showModal(), not the `open` attribute: only the method puts the dialog in
    // the top layer, traps focus, and inerts the rest of the page.
    this.#dialog.showModal();
    if (!this.hasAttribute('open')) this.setAttribute('open', '');
    this.dispatchEvent(new CustomEvent('hs-open', { bubbles: true }));
  }

  /** Close, optionally setting the native returnValue. */
  close(returnValue) {
    if (!this.#dialog?.open) return;
    this.#dialog.close(returnValue);
  }

  // Fires for every close path — Escape, form submission, and close() — so the
  // attribute and the event are kept in one place rather than three.
  #onNativeClose = () => {
    this.removeAttribute('open');
    this.dispatchEvent(
      new CustomEvent('hs-close', {
        bubbles: true,
        detail: { returnValue: this.#dialog.returnValue },
      })
    );
  };
}

if (!customElements.get('hs-dialog')) customElements.define('hs-dialog', HsDialog);
