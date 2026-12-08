import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePlantSwaggerDto {
  @ApiProperty({ example: 'Costela-de-adão' })
  name: string;

  @ApiPropertyOptional({ example: 'Monstera deliciosa', nullable: true })
  species?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.plantcare.local/plants/monstera.jpg',
    nullable: true,
  })
  photoUrl?: string | null;

  @ApiPropertyOptional({ example: 'Sala de estar', nullable: true })
  location?: string | null;

  @ApiProperty({ enum: ['INDOOR', 'OUTDOOR', 'BOTH'], example: 'INDOOR' })
  environment: 'INDOOR' | 'OUTDOOR' | 'BOTH';

  @ApiPropertyOptional({
    example: 'Gosta de luz indireta e solo levemente úmido.',
    nullable: true,
  })
  notes?: string | null;
}

export class UpdatePlantSwaggerDto {
  @ApiPropertyOptional({ example: 'Costela-de-adão grande' })
  name?: string;

  @ApiPropertyOptional({ example: 'Monstera deliciosa', nullable: true })
  species?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.plantcare.local/plants/monstera-new.jpg',
    nullable: true,
  })
  photoUrl?: string | null;

  @ApiPropertyOptional({ example: 'Perto da janela', nullable: true })
  location?: string | null;

  @ApiPropertyOptional({
    enum: ['INDOOR', 'OUTDOOR', 'BOTH'],
    example: 'BOTH',
  })
  environment?: 'INDOOR' | 'OUTDOOR' | 'BOTH';

  @ApiPropertyOptional({ example: 'Regar a cada 4 dias.', nullable: true })
  notes?: string | null;
}

export class IdentifyPlantSwaggerDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  photo: unknown;

  @ApiPropertyOptional({
    enum: ['auto', 'leaf', 'flower', 'fruit', 'bark'],
    default: 'auto',
    example: 'auto',
  })
  organ?: 'auto' | 'leaf' | 'flower' | 'fruit' | 'bark';

  @ApiPropertyOptional({ example: 'pt' })
  lang?: string;
}
