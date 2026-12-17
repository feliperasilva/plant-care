import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  EmailSenderPort,
  PasswordResetEmailPayload,
  VerificationEmailPayload,
} from '../../common/contracts/email-sender.port';
import { loadMailConfig } from '../../config/mail.config';
import {
  buildFloristVerificationEmail,
  buildPasswordResetEmail,
  parseSenderAddress,
  type RenderedEmailContent,
} from './mail-templates.util';

/**
 * Transactional email sender using Brevo HTTP API v3 (HTTPS port 443),
 * avoiding outbound SMTP port blocks in cloud environments like Railway.
 */
@Injectable()
export class BrevoApiEmailSenderService implements EmailSenderPort {
  private readonly logger = new Logger(BrevoApiEmailSenderService.name);

  async sendFloristVerificationEmail(
    payload: VerificationEmailPayload,
  ): Promise<void> {
    const config = loadMailConfig();
    const content = buildFloristVerificationEmail(payload, config.appBaseUrl);
    await this.dispatchEmail(payload.to, content);
    this.logger.log('Florist verification email dispatched via Brevo API');
  }

  async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<void> {
    const config = loadMailConfig();
    const content = buildPasswordResetEmail(payload, config.appBaseUrl);
    await this.dispatchEmail(payload.to, content);
    this.logger.log('Password reset email dispatched via Brevo API');
  }

  private async dispatchEmail(
    toEmail: string,
    content: RenderedEmailContent,
  ): Promise<void> {
    const config = loadMailConfig();
    if (!config.brevoApiKey) {
      throw new ServiceUnavailableException(
        'Email delivery service is not configured',
      );
    }

    const sender = parseSenderAddress(config.from);

    let response: Response;
    try {
      response = await fetch(config.brevoApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'api-key': config.brevoApiKey,
        },
        body: JSON.stringify({
          sender,
          to: [{ email: toEmail }],
          subject: content.subject,
          htmlContent: content.html,
          textContent: content.text,
        }),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
    } catch {
      this.logger.warn('Network error or timeout while calling Brevo API');
      throw new ServiceUnavailableException(
        'Email delivery service is currently unavailable',
      );
    }

    if (!response.ok) {
      this.logger.error(`Brevo API returned HTTP ${response.status}`);
      throw new ServiceUnavailableException(
        'Email delivery service rejected the request',
      );
    }
  }
}
