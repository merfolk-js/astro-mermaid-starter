// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { coverFile, coverPng } from './cover-image';

const folder = mkdtempSync(path.join(tmpdir(), 'cover-'));
afterAll(() => {
  rmSync(folder, { recursive: true });
});

/** Writes a file in the temporary folder, and gives its path. */
function fixture(name: string, data: string | Buffer): string {
  const file = path.join(folder, name);
  writeFileSync(file, data);
  return file;
}

const svg = fixture(
  'cover.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="63">' +
    '<rect width="120" height="63" fill="#ff0000"/></svg>',
);

/** A post in the temporary folder with this frontmatter. Its text has a `src:` of its own. */
function post(frontmatter: string, newline = '\n') {
  const source = `---\ntitle: A post\n${frontmatter}\n---\n\ncover:\n  src: ./no.png\n`;
  return { id: 'a-post', filePath: fixture('a-post.md', source.replaceAll('\n', newline)) };
}

describe('coverFile', () => {
  fixture('a,b}.svg', '<svg/>');
  mkdirSync(path.join(folder, 'posts'));

  it.each([
    ['cover:\n  src: ./cover.svg\n  alt: Red.', 'cover.svg'],
    ['cover:\n  alt: Red.\n  src: "./cover.svg"', 'cover.svg'],
    ["cover:\n  src: './cover.svg' # the art\n  alt: Red.", 'cover.svg'],
    ['cover:\n  # src: ./old.svg\n  src: ./cover.svg\n  alt: Red.', 'cover.svg'],
    ['cover:\n  alt: "Set src: here"\n  src: ./cover.svg', 'cover.svg'],
    ['cover:\n  src: ./a,b}.svg\n  alt: Red.', 'a,b}.svg'],
    ['cover: { src: ./cover.svg, alt: Red. }', 'cover.svg'],
    ['cover: { alt: "src: no", src: "cover.svg" }', 'cover.svg'],
    ['cover: {\n  alt: Red.,\n  src: ./cover.svg,\n}', 'cover.svg'],
  ])('reads the path from the post: %j', (frontmatter, name) => {
    expect(coverFile(post(frontmatter), folder)).toBe(path.join(folder, name));
  });

  it('reads a post with Windows line endings', () => {
    expect(coverFile(post('cover:\n  src: ./cover.svg\n  alt: Red.', '\r\n'), folder)).toBe(svg);
  });

  it("starts a relative post path at the root, and `../` at the post's folder", () => {
    fixture('posts/a-post.md', '---\ncover:\n  src: ../cover.svg\n  alt: Red.\n---\n');
    expect(coverFile({ id: 'a-post', filePath: 'posts/a-post.md' }, folder)).toBe(svg);
  });

  it('names the post and the path tried when there is no cover file', () => {
    expect(() => coverFile(post('cover:\n  src: ./gone.png\n  alt: A.'), folder)).toThrow(
      `Post "a-post": no cover file at ${path.join(folder, 'gone.png')}.`,
    );
    expect(() => coverFile(post('cover:\n  src: ./gone.png\n  alt: A.'), folder)).not.toThrow(
      /alias/,
    );
  });

  it('says that import aliases are not supported, for one', () => {
    expect(() => coverFile(post('cover:\n  src: "@/assets/a.png"\n  alt: A.'), folder)).toThrow(
      /Import aliases are not supported/,
    );
  });

  it('names the post when its own file is not there', () => {
    expect(() => coverFile({ id: 'a-post', filePath: 'gone.md' }, folder)).toThrow(
      `Post "a-post": could not read its file, ${path.join(folder, 'gone.md')}`,
    );
  });
});

/** The size, opacity and channel means of the share PNG made from an image file. */
async function shareImage(file: string) {
  const png = sharp(await coverPng(file));
  const { format, width, height } = await png.metadata();
  const { isOpaque, channels } = await png.stats();
  const means = channels.slice(0, 3).map(({ mean }) => Math.round(mean));
  return { format, width, height, isOpaque, means };
}

const size = { format: 'png', width: 1200, height: 630, isOpaque: true };

describe('coverPng', () => {
  it('draws an SVG at the size of a share image', async () => {
    expect(await shareImage(svg)).toEqual({ ...size, means: [255, 0, 0] });
  });

  it('keeps the edges of a small SVG sharp', async () => {
    const split = fixture(
      'split.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="6.3">' +
        '<rect width="6" height="6.3" fill="#000000"/>' +
        '<rect x="6" width="6" height="6.3" fill="#ffffff"/></svg>',
    );
    const { data, info } = await sharp(await coverPng(split))
      .raw()
      .toBuffer({ resolveWithObject: true });
    // The middle row's red channel: black, then white, but for a few pixels where they meet.
    const start = (info.width * info.height * info.channels) / 2;
    const row = Array.from({ length: info.width }, (_, x) => data[start + x * info.channels]);
    const mixed = row.filter((value) => value !== 0 && value !== 255);
    expect([row[0], row.at(-1)]).toEqual([0, 255]);
    expect(mixed.length).toBeLessThanOrEqual(4);
  });

  it('puts a clear image on white', async () => {
    const background = { r: 0, g: 0, b: 0, alpha: 0 };
    const png = await sharp({ create: { width: 1200, height: 630, channels: 4, background } })
      .png()
      .toBuffer();
    expect(await shareImage(fixture('clear.png', png))).toEqual({
      ...size,
      means: [255, 255, 255],
    });
  });
});
