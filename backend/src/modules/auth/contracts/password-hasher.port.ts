export const PASSWORD_HASHER_PORT = Symbol('PASSWORD_HASHER_PORT');

/**
 * Abstraction for secure password hashing and verification (DIP).
 */
export interface PasswordHasherPort {
  hash(plainPassword: string): Promise<string>;
  verify(plainPassword: string, storedHash: string): Promise<boolean>;
}
