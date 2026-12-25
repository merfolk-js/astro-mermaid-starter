/** What marks a page as an article, such as a blog post, in its metadata (Base.astro). */
export interface Article {
  publishedTime: Date;
  modifiedTime?: Date | undefined;
  tags?: string[];
}
