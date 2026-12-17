import type {
  PasswordResetEmailPayload,
  VerificationEmailPayload,
} from '../../common/contracts/email-sender.port';

export interface RenderedEmailContent {
  subject: string;
  text: string;
  html: string;
}

export function buildFloristVerificationEmail(
  payload: VerificationEmailPayload,
  appBaseUrl: string,
): RenderedEmailContent {
  const base = appBaseUrl.replace(/\/+$/, '');
  const verificationUrl = `${base}/auth/email/verify?token=${encodeURIComponent(payload.token)}`;

  return {
    subject: 'PlantCare - Confirm your florist account email',
    text: [
      `Hello ${payload.recipientName},`,
      '',
      'Please confirm your florist access email to activate your account.',
      `Verification link: ${verificationUrl}`,
      `Or use token: ${payload.token}`,
    ].join('\n'),
    html: `<p>Hello ${payload.recipientName},</p><p>Please confirm your florist access email to activate your account.</p><p><a href="${verificationUrl}">Confirm email</a></p><p>Token: <code>${payload.token}</code></p>`,
  };
}

export function buildPasswordResetEmail(
  payload: PasswordResetEmailPayload,
  appBaseUrl: string,
): RenderedEmailContent {
  const base = appBaseUrl.replace(/\/+$/, '');
  const resetUrl = `${base}/reset-password?token=${encodeURIComponent(payload.token)}`;

  return {
    subject: 'PlantCare - Recuperação de senha',
    text: [
      'Recebemos uma solicitação para redefinir a senha da sua conta PlantCare.',
      `Link para redefinir: ${resetUrl}`,
      `Ou use o código: ${payload.token}`,
      'Se você não solicitou isso, ignore este e-mail.',
    ].join('\n'),
    html: `<p>Recebemos uma solicitação para redefinir a senha da sua conta <strong>PlantCare</strong>.</p><p><a href="${resetUrl}">Redefinir senha</a></p><p>Ou copie e cole o código abaixo no aplicativo:</p><p><code>${payload.token}</code></p><p>Se você não solicitou isso, ignore este e-mail.</p>`,
  };
}

export function parseSenderAddress(from: string): {
  name?: string;
  email: string;
} {
  const match = /^(.+?)\s*<([^<>]+)>$/.exec(from.trim());
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, '');
    const email = match[2].trim();
    return { ...(name ? { name } : {}), email };
  }
  return { email: from.trim() };
}
