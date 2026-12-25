// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

describe('coverFile', () => {
  const post = (frontmatter: string) => ({
    id: 'a-post',
    filePath: fixture('a-post.md', `---\ntitle: A post\n${frontmatter}\n---\n\nsrc: ./no.png\n`),
  });

  it.each([
    'cover:\n  src: ./cover.svg\n  alt: Red.',
    'cover:\n  alt: Red.\n  src: "./cover.svg"',
    "cover:\n  src: './cover.svg' # the art\n  alt: Red.",
    'cover: { src: ./cover.svg, alt: Red. }',
    'cover: { alt: Red., src: cover.svg }',
  ])('reads the path from the post: %j', (frontmatter) => {
    expect(coverFile(post(frontmatter))).toBe(svg);
  });

  it('names the post when the path leads to no file', () => {
    expect(() => coverFile(post('cover:\n  src: "@/assets/a.png"\n  alt: A.'))).toThrow(
      /Post "a-post".*path from the post's file/,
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
