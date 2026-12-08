import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateEvolutionEntrySwaggerDto {
  @ApiProperty({ example: 'Nova folha brotou após troca de vaso.' })
  description: string;

  @ApiProperty({ example: '2026-12-07T14:00:00.000Z' })
  entryDate: string;

  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  photo?: unknown;
}

export class UpdateEvolutionEntrySwaggerDto {
  @ApiPropertyOptional({ example: 'Folha abriu completamente.' })
  description?: string;

  @ApiPropertyOptional({ example: '2026-12-08T10:00:00.000Z' })
  entryDate?: string;

  @ApiPropertyOptional({ example: false })
  removePhoto?: boolean;

  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  photo?: unknown;
}
