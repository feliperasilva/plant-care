import { BadRequestException } from '@nestjs/common';
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageFileOrThrow,
} from './image-upload.validator';

describe('image-upload.validator', () => {
  const validPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const validJpg = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
  const validWebp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');

  it('accepts valid JPG, PNG, and WEBP files within 10 MB', () => {
    expect(
      validateImageFileOrThrow({
        mimetype: 'image/png',
        size: validPng.length,
        buffer: validPng,
      }),
    ).toBe('.png');

    expect(
      validateImageFileOrThrow({
        mimetype: 'image/jpeg',
        size: validJpg.length,
        buffer: validJpg,
      }),
    ).toBe('.jpg');

    expect(
      validateImageFileOrThrow({
        mimetype: 'image/webp',
        size: validWebp.length,
        buffer: validWebp,
      }),
    ).toBe('.webp');
  });

  it('rejects unsupported MIME types, oversized files, and spoofed signatures', () => {
    expect(() =>
      validateImageFileOrThrow({
        mimetype: 'image/gif',
        size: 20,
        buffer: validPng,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateImageFileOrThrow({
        mimetype: 'image/png',
        size: MAX_IMAGE_SIZE_BYTES + 1,
        buffer: validPng,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateImageFileOrThrow({
        mimetype: 'image/jpeg',
        size: 16,
        buffer: Buffer.from('not-actually-a-jpeg'),
      }),
    ).toThrow(BadRequestException);
  });
});
