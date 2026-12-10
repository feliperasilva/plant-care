const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function validateLoginFields(email: string, password: string): string | null {
  const normalizedEmail = email.trim();
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    return 'Informe um e-mail válido.';
  }

  if (!password) {
    return 'Informe sua senha.';
  }

  return null;
}

export function validateRegisterFields(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  const trimmedName = params.name.trim();
  if (trimmedName.length < 2) {
    return 'O nome deve ter pelo menos 2 caracteres.';
  }

  const normalizedEmail = params.email.trim();
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    return 'Informe um e-mail válido.';
  }

  if (params.password.length < MIN_PASSWORD_LENGTH) {
    return `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }

  if (!/[A-Za-z]/.test(params.password) || !/\d/.test(params.password)) {
    return 'A senha deve conter pelo menos uma letra e um número.';
  }

  if (params.password !== params.confirmPassword) {
    return 'A confirmação de senha não confere.';
  }

  return null;
}
