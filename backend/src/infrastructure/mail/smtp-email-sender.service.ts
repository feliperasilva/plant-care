import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import {
  EmailSenderPort,
  PasswordResetEmailPayload,
  VerificationEmailPayload,
} from '../../common/contracts/email-sender.port';
import { loadMailConfig, MailConfig } from '../../config/mail.config';

/**
 * SMTP transactional email sender backed by Nodemailer.
 */
@Injectable()
export class SmtpEmailSenderService implements EmailSenderPort {
  private readonly logger = new Logger(SmtpEmailSenderService.name);
  private readonly config: MailConfig;
  private readonly transporter: Transporter;

  constructor() {
    this.config = loadMailConfig();
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth:
        this.config.user && this.config.pass
          ? { user: this.config.user, pass: this.config.pass }
          : undefined,
    });
  }

  async sendFloristVerificationEmail(
    payload: VerificationEmailPayload,
  ): Promise<void> {
    const verificationUrl = `${this.config.appBaseUrl}/auth/email/verify?token=${encodeURIComponent(payload.token)}`;

    await this.transporter.sendMail({
      from: this.config.from,
      to: payload.to,
      subject: 'PlantCare - Confirm your florist account email',
      text: [
        `Hello ${payload.recipientName},`,
        '',
        'Please confirm your florist access email to activate your account.',
        `Verification link: ${verificationUrl}`,
        `Or use token: ${payload.token}`,
      ].join('\n'),
      html: `<p>Hello ${payload.recipientName},</p><p>Please confirm your florist access email to activate your account.</p><p><a href="${verificationUrl}">Confirm email</a></p><p>Token: <code>${payload.token}</code></p>`,
    });

    this.logger.log('Florist verification email dispatched via SMTP');
  }

  async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<void> {
    const resetUrl = `${this.config.appBaseUrl}/auth/password/reset?token=${encodeURIComponent(payload.token)}`;

    await this.transporter.sendMail({
      from: this.config.from,
      to: payload.to,
      subject: 'PlantCare - Password reset request',
      text: [
        'We received a request to reset your PlantCare password.',
        `Reset link: ${resetUrl}`,
        `Or use token: ${payload.token}`,
        'If you did not request this, you can safely ignore this email.',
      ].join('\n'),
      html: `<p>We received a request to reset your PlantCare password.</p><p><a href="${resetUrl}">Reset password</a></p><p>Token: <code>${payload.token}</code></p><p>If you did not request this, you can safely ignore this email.</p>`,
    });

    this.logger.log('Password reset email dispatched via SMTP');
  }
}
