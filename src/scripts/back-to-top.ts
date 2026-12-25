/**
 * The back-to-top button (BackToTop.astro): shown, with `data-show`, while the site header is out
 * of view, so a page that fits the screen never shows it. A click scrolls to the top, smoothly
 * unless the reader asked their system for less motion. Without JavaScript the button stays hidden.
 *
 * Expected markup: a `button[data-back-to-top]` and the page's `<header>`.
 */
const button = document.querySelector<HTMLButtonElement>('[data-back-to-top]');
const header = document.querySelector('header');

if (button && header) {
  new IntersectionObserver(([entry]) => {
    button.toggleAttribute('data-show', !entry?.isIntersecting);
  }).observe(header);

  button.addEventListener('click', () => {
    // Checked on each click, so a change to the setting applies without a reload.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}
