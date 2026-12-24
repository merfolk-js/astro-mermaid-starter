export interface SiteConfig {
  title: string;
  description: string;
  /**
   * The address the site is served from, with no trailing path. Astro's `site` is set from it, and
   * share images and canonical links need it to build absolute URLs. Change it to your domain.
   */
  url: string;
  /** Source repository, linked with a GitHub icon at the end of the header nav. Omit to drop it. */
  repoUrl?: string;
}

export const siteConfig: SiteConfig = {
  title: 'Astro Mermaid Starter',
  url: 'https://merfolk-astro-starter.jasonworden.com',
  description:
    'An Astro theme for Mermaid-heavy content sites, with linted, zoomable diagrams, callouts, code themes and search.',
  repoUrl: 'https://github.com/merfolk-js/astro-mermaid-starter',
};
