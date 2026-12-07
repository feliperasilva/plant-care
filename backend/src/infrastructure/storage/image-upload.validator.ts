import { BadRequestException } from '@nestjs/common';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface UploadedImageFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) {
    return false;
  }

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}

/**
 * Validates image MIME type, size limit (10 MB), and binary header signature.
 * Returns the normalized file extension (.jpg, .png, .webp).
 */
export function validateImageFileOrThrow(file: {
  mimetype: string;
  size: number;
  buffer: Buffer;
}): string {
  const extension = MIME_TO_EXTENSION[file.mimetype.toLowerCase()];
  if (!extension) {
    throw new BadRequestException(
      'Unsupported image format. Allowed formats: JPG, PNG, WEBP',
    );
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new BadRequestException(
      'Image size must be between 1 byte and 10 MB',
    );
  }

  if (!hasValidImageSignature(file.buffer, file.mimetype.toLowerCase())) {
    throw new BadRequestException(
      'Image file content does not match declared MIME type',
    );
  }

  return extension;
}
