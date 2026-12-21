import { beforeEach, describe, expect, it } from 'vitest';

import { currentHeading, initToc } from './toc';

describe('currentHeading', () => {
  const headings = [
    { id: 'install', top: -400 },
    { id: 'build', top: 40 },
    { id: 'deploy', top: 900 },
  ];

  it('is the last heading at or above the line', () => {
    expect(currentHeading(headings, 96)).toBe('build');
    expect(currentHeading(headings, 40)).toBe('build');
    expect(currentHeading(headings, 39)).toBe('install');
  });

  it('is undefined above the first heading', () => {
    expect(currentHeading(headings, -500)).toBeUndefined();
    expect(currentHeading([], 96)).toBeUndefined();
  });
});

describe('the bar', () => {
  const bar = () => document.querySelector<HTMLDetailsElement>('details[data-toc-bar]')!;

  beforeEach(() => {
    document.body.innerHTML = `
      <details data-toc-bar open>
        <summary>On this page <span data-toc-current></span></summary>
        <nav data-toc><a href="#install">Install</a></nav>
      </details>
      <h2 id="install">Install</h2>
      <p id="outside">Text</p>
    `;
    initToc();
  });

  it('closes when a link in it is followed', () => {
    bar().querySelector('a')!.click();
    expect(bar().open).toBe(false);
  });

  it('closes on Escape and returns focus to the summary', () => {
    bar().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(bar().open).toBe(false);
    expect(document.activeElement).toBe(bar().querySelector('summary'));
  });

  it('closes on a click outside it', () => {
    document.getElementById('outside')!.click();
    expect(bar().open).toBe(false);
  });
});
