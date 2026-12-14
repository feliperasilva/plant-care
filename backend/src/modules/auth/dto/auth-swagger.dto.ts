import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterClientSwaggerDto {
  @ApiProperty({ example: 'Maria Silva' })
  name: string;

  @ApiProperty({ example: 'maria@example.com' })
  email: string;

  @ApiProperty({ example: 'PlantCare123', minLength: 8 })
  password: string;

  @ApiProperty({ example: 'PlantCare123', minLength: 8 })
  confirmPassword: string;
}

export class FloristStep1SwaggerDto {
  @ApiProperty({ example: 'Floricultura Verde Vida' })
  name: string;

  @ApiProperty({ example: '11.222.333/0001-81' })
  cnpj: string;

  @ApiProperty({ example: '81999998888' })
  commercialPhone: string;

  @ApiProperty({ example: 'contato@verdevida.com.br' })
  commercialEmail: string;

  @ApiProperty({ example: '50010-000' })
  zipCode: string;

  @ApiProperty({ example: 'PE' })
  state: string;

  @ApiProperty({ example: 'Recife' })
  city: string;

  @ApiProperty({ example: 'Boa Vista' })
  neighborhood: string;

  @ApiProperty({ example: 'Av. Conde da Boa Vista' })
  street: string;

  @ApiProperty({ example: '120' })
  number: string;

  @ApiPropertyOptional({ example: 'Loja 2' })
  complement?: string;
}

export class FloristStep2SwaggerDto {
  @ApiProperty({ example: 'João Pereira' })
  ownerFullName: string;

  @ApiProperty({ example: '81988887777' })
  ownerPhone: string;

  @ApiProperty({ example: 'joao@verdevida.com.br' })
  email: string;

  @ApiProperty({ example: 'Florista123', minLength: 8 })
  password: string;

  @ApiProperty({ example: 'Florista123', minLength: 8 })
  confirmPassword: string;
}

export class LoginSwaggerDto {
  @ApiProperty({ example: 'maria@example.com' })
  email: string;

  @ApiProperty({ example: 'PlantCare123' })
  password: string;
}

export class RefreshTokenSwaggerDto {
  @ApiProperty()
  refreshToken: string;
}

export class LogoutSwaggerDto {
  @ApiPropertyOptional()
  refreshToken?: string;
}

export class ChangePasswordSwaggerDto {
  @ApiProperty()
  currentPassword: string;

  @ApiProperty({ minLength: 8 })
  newPassword: string;

  @ApiProperty({ minLength: 8 })
  confirmNewPassword: string;
}

export class ForgotPasswordSwaggerDto {
  @ApiProperty({ example: 'maria@example.com' })
  email: string;
}

export class ResetPasswordSwaggerDto {
  @ApiProperty()
  token: string;

  @ApiProperty({ minLength: 8 })
  newPassword: string;

  @ApiProperty({ minLength: 8 })
  confirmNewPassword: string;
}

export class VerifyEmailSwaggerDto {
  @ApiProperty()
  token: string;
}

export class ResendVerificationSwaggerDto {
  @ApiProperty({ example: 'joao@verdevida.com.br' })
  email: string;
}

export class GoogleLoginSwaggerDto {
  @ApiProperty({
    description: 'Google Sign-In ID token returned by the mobile/web client',
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ij...',
  })
  idToken: string;
}
