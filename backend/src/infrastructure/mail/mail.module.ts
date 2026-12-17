import { Global, Module } from '@nestjs/common';
import { EMAIL_SENDER_PORT } from '../../common/contracts/email-sender.port';
import { loadMailConfig } from '../../config/mail.config';
import { BrevoApiEmailSenderService } from './brevo-api-email-sender.service';
import { SmtpEmailSenderService } from './smtp-email-sender.service';

@Global()
@Module({
  providers: [
    BrevoApiEmailSenderService,
    SmtpEmailSenderService,
    {
      provide: EMAIL_SENDER_PORT,
      inject: [BrevoApiEmailSenderService, SmtpEmailSenderService],
      useFactory: (
        brevoApiSender: BrevoApiEmailSenderService,
        smtpSender: SmtpEmailSenderService,
      ) => (loadMailConfig().brevoApiKey ? brevoApiSender : smtpSender),
    },
  ],
  exports: [
    EMAIL_SENDER_PORT,
    BrevoApiEmailSenderService,
    SmtpEmailSenderService,
  ],
})
export class MailModule {}
