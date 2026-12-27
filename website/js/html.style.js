/**
 * html.style v2026.1789615030.0
 * Optional JavaScript enhancements
 * Native-first, progressive enhancement
 */

/**
 * Theme Management
 * Browser-native theme detection and switching
 */
const ThemeManager = {
  init() {
    this.setupThemeToggle();
    this.listenForSystemChanges();
  },

  /**
   * Initialize theme from localStorage or system preference
   */
  setupThemeToggle() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme) {
      document.documentElement.style.colorScheme = savedTheme;
    } else if (prefersDark) {
      document.documentElement.style.colorScheme = 'dark';
    }
  },

  /**
   * Toggle between light and dark themes
   */
  toggle() {
    const currentScheme = document.documentElement.style.colorScheme || 'light';
    const newScheme = currentScheme === 'dark' ? 'light' : 'dark';

    document.documentElement.style.colorScheme = newScheme;
    localStorage.setItem('theme', newScheme);

    return newScheme;
  },

  /**
   * Set specific theme
   * @param {'light'|'dark'|'auto'} theme
   */
  setTheme(theme) {
    if (theme === 'auto') {
      document.documentElement.style.colorScheme = '';
      localStorage.removeItem('theme');

      // Apply system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.style.colorScheme = prefersDark ? 'dark' : 'light';
    } else {
      document.documentElement.style.colorScheme = theme;
      localStorage.setItem('theme', theme);
    }
  },

  /**
   * Listen for system theme preference changes
   */
  listenForSystemChanges() {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      // Only auto-switch if user hasn't manually set a preference
      if (!localStorage.getItem('theme')) {
        document.documentElement.style.colorScheme = e.matches ? 'dark' : 'light';
      }
    });
  }
};

/**
 * Dialog Enhancements
 * Gives bare modal <dialog> elements light dismiss by configuring the platform.
 */
const managedDialogs = new WeakSet();

const DialogEnhancements = {
  init() {
    document.querySelectorAll('dialog').forEach(dialog => {
      if (managedDialogs.has(dialog)) return;
      // A dialog owned by <hs-dialog> manages its own dismissal, including the
      // `persistent` opt-out. An author who wrote `closedby` has already chosen.
      if (dialog.closest('hs-dialog') || dialog.hasAttribute('closedby')) return;
      managedDialogs.add(dialog);

      // `any` is light dismiss plus Escape, and the browser does both. Only a
      // modal dialog gets it: on a dialog opened with show(), `any` would close
      // it on every click elsewhere on the page. A non-modal dialog gets
      // `closerequest`, so Escape still closes it, as the keydown handler this
      // replaced did, but clicks elsewhere leave it open. Whether it is modal
      // is only known once it opens, so this is decided on each open.
      dialog.addEventListener('toggle', (event) => {
        if (event.newState !== 'open') return;
        dialog.closedBy = dialog.matches(':modal') ? 'any' : 'closerequest';
      });
    });
  }
};

/**
 * Copy to Clipboard Helper
 * Utility for copying text (code examples, etc.)
 */
const ClipboardHelper = {
  init() {
    // Add copy buttons to code blocks
    document.querySelectorAll('pre code').forEach(codeBlock => {
      const button = document.createElement('button');
      button.textContent = 'Copy';
      button.className = 'button--secondary';
      button.style.position = 'absolute';
      button.style.insetBlockStart = 'var(--p-space-xs)';
      button.style.insetInlineEnd = 'var(--p-space-xs)';
      button.style.fontSize = 'var(--text-small)';
      button.style.padding = 'var(--p-space-xs) var(--space-component)';

      button.addEventListener('click', async () => {
        const code = codeBlock.textContent;
        try {
          await navigator.clipboard.writeText(code);
          button.textContent = 'Copied!';
          setTimeout(() => {
            button.textContent = 'Copy';
          }, 2000);
        } catch (err) {
          console.error('Failed to copy:', err);
        }
      });

      const pre = codeBlock.parentElement;
      pre.style.position = 'relative';
      pre.appendChild(button);
    });
  }
};

/**
 * Initialize all enhancements when DOM is ready
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

function init() {
  ThemeManager.init();
  DialogEnhancements.init();
  // ClipboardHelper.init(); // Uncomment if you want copy buttons on code blocks
}

/**
 * Web Components for Reusable HTML Elements
 * Native browser approach for partial reusability
 * Easy to remove: Delete this entire block if not needed
 */
class SiteHeader extends HTMLElement {
  connectedCallback() {
    // Extract slot content from children (e.g., <span slot="title">Custom</span>)
    const getSlot = (name, fallback) => {
      const el = this.querySelector(`[slot="${name}"]`);
      return el ? el.textContent : fallback;
    };

    const title = getSlot('title', 'html.style');
    const subtitle = getSlot('subtitle', 'Modern Web Standards Framework');
    const nav1 = getSlot('nav1', 'Features');
    const nav2 = getSlot('nav2', 'Components');
    const nav3 = getSlot('nav3', 'Docs');

    // Built with DOM methods, not an HTML string: append() adds strings as
    // text, so slot content is never parsed as markup, and the page works
    // under Trusted Types (ADR-0006).
    const h = (tag, attributes, ...children) => {
      const node = document.createElement(tag);
      for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
      node.append(...children);
      return node;
    };
    const item = (href, text) => h('li', {}, h('a', { href }, text));

    // Replace content with rendered header
    this.replaceChildren(
      h('header', { class: 'site-header' },
        h('div', { class: 'center' },
          h('div', { class: 'cluster', style: 'justify-content: space-between;' },
            h('div', {},
              h('h1', { style: 'margin: 0; font-size: var(--text-heading-lg);' }, title),
              h('p', { style: 'margin: 0; font-size: var(--text-small); color: var(--color-text-secondary);' }, subtitle)
            ),
            h('nav', { class: 'site-nav', 'aria-label': 'Main navigation' },
              h('ul', {},
                item('#features', nav1),
                item('#components', nav2),
                item('#docs', nav3)
              )
            )
          )
        )
      )
    );
  }
}

// Guarded, so loading the script twice (the module and the classic build, or
// one of them twice) does not throw on the second define.
if (!customElements.get('site-header')) {
  customElements.define('site-header', SiteHeader);
}

/**
 * Export for use in other modules
 */
export { ThemeManager, DialogEnhancements, ClipboardHelper };
