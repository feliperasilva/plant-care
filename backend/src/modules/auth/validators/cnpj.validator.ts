const CNPJ_LENGTH = 14;
const CNPJ_FIRST_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_SECOND_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Strips non-digit characters from a CNPJ string.
 */
export function normalizeCnpj(value: string): string {
  return value.replace(/\D/g, '');
}

function calculateCheckDigit(digits: string, weights: number[]): number {
  let sum = 0;
  for (let index = 0; index < weights.length; index += 1) {
    sum += Number(digits[index]) * weights[index];
  }

  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

/**
 * Validates Brazilian CNPJ length, non-repeated digits, and check digits.
 */
export function isValidCnpj(rawCnpj: string): boolean {
  const digits = normalizeCnpj(rawCnpj);
  if (digits.length !== CNPJ_LENGTH) {
    return false;
  }

  if (/^(\d)\1{13}$/.test(digits)) {
    return false;
  }

  const firstDigit = calculateCheckDigit(digits, CNPJ_FIRST_WEIGHTS);
  if (firstDigit !== Number(digits[12])) {
    return false;
  }

  const secondDigit = calculateCheckDigit(digits, CNPJ_SECOND_WEIGHTS);
  return secondDigit === Number(digits[13]);
}
