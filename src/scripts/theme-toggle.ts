const rootInDarkMode = () => document.documentElement.getAttribute('data-theme') === 'dark';

class ThemeToggle extends HTMLElement {
  // Removes the button's listeners.
  #listeners: AbortController | null = null;
  // Keeps aria-checked in sync with data-theme, however the theme changed
  // (this toggle, an OS theme change, or a bfcache restore).
  #themeObserver: MutationObserver | null = null;

  connectedCallback() {
    queueMicrotask(() => {
      const button = this.querySelector<HTMLButtonElement>('button');

      if (button) {
        button.setAttribute('role', 'switch');
        button.setAttribute('aria-checked', String(rootInDarkMode()));
        this.#themeObserver = new MutationObserver(() => {
          button.setAttribute('aria-checked', String(rootInDarkMode()));
        });
        this.#themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme'],
        });

        this.#listeners = new AbortController();
        const { signal } = this.#listeners;
        const onClick = () => {
          const themeChangeEvent = new CustomEvent('theme-change', {
            detail: {
              theme: rootInDarkMode() ? 'light' : 'dark',
            },
          });
          document.dispatchEvent(themeChangeEvent);
          // The icon shown is now the new theme's own, and stays until the mouse has left and come
          // back, or the click would look undone.
          button.removeAttribute('data-preview');
        };
        button.addEventListener('click', onClick, { signal });
        // Shows the other theme's icon. Not for a touch, which has no hover: the icon would change
        // during the tap.
        button.addEventListener(
          'pointerenter',
          (event) => {
            if (event.pointerType !== 'touch') button.setAttribute('data-preview', '');
          },
          { signal },
        );
        button.addEventListener('pointerleave', () => button.removeAttribute('data-preview'), {
          signal,
        });
      } else {
        console.warn('Theme Toggle: No button found');
      }
    });
  }

  disconnectedCallback() {
    this.#themeObserver?.disconnect();
    this.#themeObserver = null;
    this.#listeners?.abort();
    this.#listeners = null;
  }
}

customElements.define('theme-toggle', ThemeToggle);
