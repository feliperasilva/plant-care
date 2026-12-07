import { Global, Module } from '@nestjs/common';
import { EMAIL_SENDER_PORT } from '../../common/contracts/email-sender.port';
import { SmtpEmailSenderService } from './smtp-email-sender.service';

@Global()
@Module({
  providers: [
    SmtpEmailSenderService,
    {
      provide: EMAIL_SENDER_PORT,
      useExisting: SmtpEmailSenderService,
    },
  ],
  exports: [EMAIL_SENDER_PORT, SmtpEmailSenderService],
})
export class MailModule {}
