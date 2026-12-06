import { ScryptPasswordHasherService } from './scrypt-password-hasher.service';

describe('ScryptPasswordHasherService', () => {
  const hasher = new ScryptPasswordHasherService();

  it('hashes passwords with unique salts and verifies matching plaintext', async () => {
    const hash1 = await hasher.hash('PlantCare123');
    const hash2 = await hasher.hash('PlantCare123');

    expect(hash1).not.toBe(hash2);
    expect(await hasher.verify('PlantCare123', hash1)).toBe(true);
    expect(await hasher.verify('WrongPass123', hash1)).toBe(false);
  });

  it('returns false for malformed stored hashes', async () => {
    expect(await hasher.verify('PlantCare123', 'not-a-valid-hash')).toBe(false);
  });
});
