import { isValidCnpj, normalizeCnpj } from './cnpj.validator';

describe('cnpj.validator', () => {
  it('normalizes masked CNPJ strings to 14 digits', () => {
    expect(normalizeCnpj('11.222.333/0001-81')).toBe('11222333000181');
  });

  it('validates legitimate CNPJs with or without formatting', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11222333000181')).toBe(true);
  });

  it('rejects repeated digits, wrong length, and invalid check digits', () => {
    expect(isValidCnpj('00000000000000')).toBe(false);
    expect(isValidCnpj('11111111111111')).toBe(false);
    expect(isValidCnpj('11222333000182')).toBe(false);
    expect(isValidCnpj('123456')).toBe(false);
  });
});
