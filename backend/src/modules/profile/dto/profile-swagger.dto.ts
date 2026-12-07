import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileSwaggerDto {
  @ApiPropertyOptional({ example: 'Maria Oliveira' })
  name?: string;

  @ApiPropertyOptional({ example: 'maria.oliveira@example.com' })
  email?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.plantcare.local/avatars/maria.jpg',
    nullable: true,
  })
  avatarUrl?: string | null;
}

export class UpdatePreferencesSwaggerDto {
  @ApiPropertyOptional({ example: true })
  notificationsEnabled?: boolean;

  @ApiPropertyOptional({ example: false })
  locationEnabled?: boolean;

  @ApiPropertyOptional({ enum: ['CELSIUS', 'FAHRENHEIT'], example: 'CELSIUS' })
  temperatureUnit?: 'CELSIUS' | 'FAHRENHEIT';
}
