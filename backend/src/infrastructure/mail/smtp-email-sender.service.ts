import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import {
  EmailSenderPort,
  PasswordResetEmailPayload,
  VerificationEmailPayload,
} from '../../common/contracts/email-sender.port';
import { loadMailConfig, MailConfig } from '../../config/mail.config';
import {
  buildFloristVerificationEmail,
  buildPasswordResetEmail,
} from './mail-templates.util';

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
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: this.config.timeoutMs,
      auth:
        this.config.user && this.config.pass
          ? { user: this.config.user, pass: this.config.pass }
          : undefined,
    });
  }

  async sendFloristVerificationEmail(
    payload: VerificationEmailPayload,
  ): Promise<void> {
    const content = buildFloristVerificationEmail(
      payload,
      this.config.appBaseUrl,
    );

    await this.transporter.sendMail({
      from: this.config.from,
      to: payload.to,
      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    this.logger.log('Florist verification email dispatched via SMTP');
  }

  async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<void> {
    const content = buildPasswordResetEmail(payload, this.config.appBaseUrl);

    await this.transporter.sendMail({
      from: this.config.from,
      to: payload.to,
      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    this.logger.log('Password reset email dispatched via SMTP');
  }
}
