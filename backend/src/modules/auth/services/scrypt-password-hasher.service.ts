import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { PasswordHasherPort } from '../contracts/password-hasher.port';

const scryptAsync = promisify(scrypt);
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/**
 * Hashes and verifies passwords using Node.js native crypto.scrypt.
 */
@Injectable()
export class ScryptPasswordHasherService implements PasswordHasherPort {
  async hash(plainPassword: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES).toString('hex');
    const derivedKey = (await scryptAsync(
      plainPassword,
      salt,
      KEY_LENGTH,
    )) as Buffer;

    return `${salt}:${derivedKey.toString('hex')}`;
  }

  async verify(plainPassword: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split(':');
    if (parts.length !== 2) {
      return false;
    }

    const [salt, expectedHex] = parts;
    const expectedBuffer = Buffer.from(expectedHex, 'hex');
    const derivedKey = (await scryptAsync(
      plainPassword,
      salt,
      expectedBuffer.length,
    )) as Buffer;

    if (derivedKey.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(derivedKey, expectedBuffer);
  }
}
