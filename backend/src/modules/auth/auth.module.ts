import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { GOOGLE_TOKEN_VERIFIER_PORT } from './contracts/google-token-verifier.port';
import { PASSWORD_HASHER_PORT } from './contracts/password-hasher.port';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from './guards/optional-jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthService } from './services/auth.service';
import { GoogleTokenVerifierService } from './services/google-token-verifier.service';
import { ScryptPasswordHasherService } from './services/scrypt-password-hasher.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    OptionalJwtAuthGuard,
    RolesGuard,
    ScryptPasswordHasherService,
    GoogleTokenVerifierService,
    {
      provide: PASSWORD_HASHER_PORT,
      useExisting: ScryptPasswordHasherService,
    },
    {
      provide: GOOGLE_TOKEN_VERIFIER_PORT,
      useExisting: GoogleTokenVerifierService,
    },
  ],
  exports: [
    AuthService,
    JwtAuthGuard,
    OptionalJwtAuthGuard,
    RolesGuard,
    JwtModule,
  ],
})
export class AuthModule {}
