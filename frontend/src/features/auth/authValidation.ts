const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface ForgotPasswordFieldErrors {
  email?: string;
}

export interface ResetPasswordFieldErrors {
  token?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

export interface ValidationResult<TFieldErrors> {
  isValid: boolean;
  fieldErrors: TFieldErrors;
  summaryMessage: string | null;
}

export function validateLoginForm(
  email: string,
  password: string
): ValidationResult<LoginFieldErrors> {
  const fieldErrors: LoginFieldErrors = {};
  const normalizedEmail = email.trim();

  if (!normalizedEmail) {
    fieldErrors.email = 'Informe seu e-mail para entrar.';
  } else if (!EMAIL_REGEX.test(normalizedEmail)) {
    fieldErrors.email = 'Digite um e-mail válido, como nome@exemplo.com.';
  }

  if (!password) {
    fieldErrors.password = 'Informe sua senha para continuar.';
  }

  const firstError = fieldErrors.email ?? fieldErrors.password ?? null;
  const summaryMessage =
    fieldErrors.email && fieldErrors.password
      ? 'Preencha seu e-mail e sua senha para entrar.'
      : firstError;

  return {
    isValid: firstError === null,
    fieldErrors,
    summaryMessage,
  };
}

export function validateForgotPasswordForm(
  email: string
): ValidationResult<ForgotPasswordFieldErrors> {
  const fieldErrors: ForgotPasswordFieldErrors = {};
  const normalizedEmail = email.trim();

  if (!normalizedEmail) {
    fieldErrors.email = 'Informe seu e-mail para recuperar a senha.';
  } else if (!EMAIL_REGEX.test(normalizedEmail)) {
    fieldErrors.email = 'Digite um e-mail válido, como nome@exemplo.com.';
  }

  const summaryMessage = fieldErrors.email ?? null;
  return {
    isValid: summaryMessage === null,
    fieldErrors,
    summaryMessage,
  };
}

export function validateResetPasswordForm(params: {
  token: string;
  newPassword: string;
  confirmNewPassword: string;
}): ValidationResult<ResetPasswordFieldErrors> {
  const fieldErrors: ResetPasswordFieldErrors = {};

  if (!params.token.trim()) {
    fieldErrors.token = 'Informe o código de recuperação enviado por e-mail.';
  }

  if (!params.newPassword) {
    fieldErrors.newPassword = `Crie uma senha com pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  } else if (params.newPassword.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.newPassword = `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  } else if (!/[A-Za-z]/.test(params.newPassword) || !/\d/.test(params.newPassword)) {
    fieldErrors.newPassword = 'Inclua pelo menos uma letra e um número na senha.';
  }

  if (!params.confirmNewPassword) {
    fieldErrors.confirmNewPassword = 'Confirme sua nova senha.';
  } else if (params.newPassword !== params.confirmNewPassword) {
    fieldErrors.confirmNewPassword = 'As senhas não coincidem.';
  }

  const summaryMessage =
    fieldErrors.token ?? fieldErrors.newPassword ?? fieldErrors.confirmNewPassword ?? null;

  return {
    isValid: summaryMessage === null,
    fieldErrors,
    summaryMessage,
  };
}

export function validateRegisterForm(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): ValidationResult<RegisterFieldErrors> {
  const fieldErrors: RegisterFieldErrors = {};
  const trimmedName = params.name.trim();

  if (!trimmedName) {
    fieldErrors.name = 'Informe seu nome completo.';
  } else if (trimmedName.length < 2) {
    fieldErrors.name = 'O nome deve ter pelo menos 2 caracteres.';
  }

  const normalizedEmail = params.email.trim();
  if (!normalizedEmail) {
    fieldErrors.email = 'Informe seu e-mail para continuar.';
  } else if (!EMAIL_REGEX.test(normalizedEmail)) {
    fieldErrors.email = 'Digite um e-mail válido, como nome@exemplo.com.';
  }

  if (!params.password) {
    fieldErrors.password = `Crie uma senha com pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  } else if (params.password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  } else if (!/[A-Za-z]/.test(params.password) || !/\d/.test(params.password)) {
    fieldErrors.password = 'Inclua pelo menos uma letra e um número na senha.';
  }

  if (!params.confirmPassword) {
    fieldErrors.confirmPassword = 'Confirme sua senha digitando-a novamente.';
  } else if (params.password !== params.confirmPassword) {
    fieldErrors.confirmPassword = 'As senhas não coincidem. Digite a mesma senha nos dois campos.';
  }

  const firstError =
    fieldErrors.name ??
    fieldErrors.email ??
    fieldErrors.password ??
    fieldErrors.confirmPassword ??
    null;

  const errorCount = Object.keys(fieldErrors).length;
  const summaryMessage =
    errorCount > 1 ? 'Revise os campos destacados antes de continuar.' : firstError;

  return {
    isValid: firstError === null,
    fieldErrors,
    summaryMessage,
  };
}

export function validateLoginFields(email: string, password: string): string | null {
  return validateLoginForm(email, password).summaryMessage;
}

export function validateRegisterFields(params: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  return validateRegisterForm(params).summaryMessage;
}
