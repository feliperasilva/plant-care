export const EMAIL_SENDER_PORT = Symbol('EMAIL_SENDER_PORT');

export interface VerificationEmailPayload {
  to: string;
  recipientName: string;
  token: string;
}

export interface PasswordResetEmailPayload {
  to: string;
  token: string;
}

/**
 * Abstraction for transactional email delivery (DIP).
 */
export interface EmailSenderPort {
  sendFloristVerificationEmail(
    payload: VerificationEmailPayload,
  ): Promise<void>;
  sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void>;
}
