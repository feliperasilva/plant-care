import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import {
  renderPrivacyPolicyHtml,
  renderTermsOfServiceHtml,
} from './common/legal/legal-pages.template';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('privacy-policy')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiTags('Legal')
  @ApiOperation({ summary: 'Public privacy policy page (HTML)' })
  getPrivacyPolicy(): string {
    return renderPrivacyPolicyHtml();
  }

  @Get('terms-of-service')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiTags('Legal')
  @ApiOperation({ summary: 'Public terms of service page (HTML)' })
  getTermsOfService(): string {
    return renderTermsOfServiceHtml();
  }
}
