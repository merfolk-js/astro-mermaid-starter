import { beforeEach, describe, expect, it, vi } from 'vitest';

import './theme-toggle';

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
  document.body.innerHTML = `
    <theme-toggle>
      <button type="button"></button>
    </theme-toggle>
  `;
});

describe('ThemeToggle', () => {
  it('is registered as a custom element', () => {
    expect(customElements.get('theme-toggle')).toBeDefined();
  });

  it('sets role=switch on the button', () => {
    const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
    expect(button.getAttribute('role')).toBe('switch');
  });

  it('sets aria-checked to false in light mode', () => {
    const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
    expect(button.getAttribute('aria-checked')).toBe('false');
  });

  it('sets aria-checked to true in dark mode', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.innerHTML = `
      <theme-toggle>
        <button type="button"></button>
      </theme-toggle>
    `;
    await Promise.resolve();
    const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
    expect(button.getAttribute('aria-checked')).toBe('true');
  });

  it('updates aria-checked when data-theme changes without a click', async () => {
    await Promise.resolve();
    const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
    expect(button.getAttribute('aria-checked')).toBe('false');

    // As ThemeProvider does for an OS theme change or a bfcache restore.
    document.documentElement.setAttribute('data-theme', 'dark');
    await vi.waitFor(() => expect(button.getAttribute('aria-checked')).toBe('true'));

    document.documentElement.setAttribute('data-theme', 'light');
    await vi.waitFor(() => expect(button.getAttribute('aria-checked')).toBe('false'));
  });

  it('dispatches theme-change event on click', () => {
    const events: CustomEvent<{ theme: string }>[] = [];
    document.addEventListener('theme-change', (e) =>
      events.push(e as CustomEvent<{ theme: string }>),
    );

    document.querySelector<HTMLButtonElement>('theme-toggle button')!.click();

    expect(events).toHaveLength(1);
    expect(events[0]!.detail.theme).toMatch(/^(light|dark)$/);
  });

  describe("data-preview, which shows the other theme's icon", () => {
    const pointer = (type: string, pointerType: string) => new PointerEvent(type, { pointerType });

    it('is on while a mouse is over the button', () => {
      const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
      button.dispatchEvent(pointer('pointerenter', 'mouse'));
      expect(button.hasAttribute('data-preview')).toBe(true);
      button.dispatchEvent(pointer('pointerleave', 'mouse'));
      expect(button.hasAttribute('data-preview')).toBe(false);
    });

    it('goes on a click, until the mouse has left and come back', () => {
      const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
      button.dispatchEvent(pointer('pointerenter', 'mouse'));
      button.click();
      expect(button.hasAttribute('data-preview')).toBe(false);
      button.dispatchEvent(pointer('pointermove', 'mouse'));
      expect(button.hasAttribute('data-preview')).toBe(false);
      button.dispatchEvent(pointer('pointerleave', 'mouse'));
      button.dispatchEvent(pointer('pointerenter', 'mouse'));
      expect(button.hasAttribute('data-preview')).toBe(true);
    });

    it('stays off for a touch', () => {
      const button = document.querySelector<HTMLButtonElement>('theme-toggle button')!;
      button.dispatchEvent(pointer('pointerenter', 'touch'));
      expect(button.hasAttribute('data-preview')).toBe(false);
    });
  });
});
