import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });

    it('should return privacy policy HTML', () => {
      const html = appController.getPrivacyPolicy();
      expect(html).toContain('Política de Privacidade — PlantCare');
      expect(html).toContain('Pl@ntNet API');
    });

    it('should return terms of service HTML', () => {
      const html = appController.getTermsOfService();
      expect(html).toContain('Termos de Serviço — PlantCare');
    });
  });
});
