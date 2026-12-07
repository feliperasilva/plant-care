import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCareLogSwaggerDto {
  @ApiProperty({
    enum: ['WATERING', 'FERTILIZING', 'PRUNING', 'OTHER'],
    example: 'WATERING',
  })
  type: 'WATERING' | 'FERTILIZING' | 'PRUNING' | 'OTHER';

  @ApiProperty({ example: '2026-12-07T14:00:00.000Z' })
  performedAt: string;

  @ApiPropertyOptional({ example: 'Rega completa com 300ml.', nullable: true })
  notes?: string | null;
}

export class CreateCareScheduleSwaggerDto {
  @ApiProperty({
    enum: ['WATERING', 'FERTILIZING', 'PRUNING', 'OTHER'],
    example: 'WATERING',
  })
  type: 'WATERING' | 'FERTILIZING' | 'PRUNING' | 'OTHER';

  @ApiProperty({ example: '2026-12-08T12:00:00.000Z' })
  scheduledAt: string;

  @ApiPropertyOptional({
    enum: ['NONE', 'DAILY', 'WEEKLY', 'CUSTOM_DAYS'],
    default: 'NONE',
  })
  recurrenceType?: 'NONE' | 'DAILY' | 'WEEKLY' | 'CUSTOM_DAYS';

  @ApiPropertyOptional({ example: 3, nullable: true })
  recurrenceIntervalDays?: number | null;

  @ApiPropertyOptional({
    example: 'Verificar umidade do solo.',
    nullable: true,
  })
  notes?: string | null;
}

export class UpdateCareScheduleSwaggerDto {
  @ApiPropertyOptional({
    enum: ['WATERING', 'FERTILIZING', 'PRUNING', 'OTHER'],
  })
  type?: 'WATERING' | 'FERTILIZING' | 'PRUNING' | 'OTHER';

  @ApiPropertyOptional({ example: '2026-12-09T12:00:00.000Z' })
  scheduledAt?: string;

  @ApiPropertyOptional({
    enum: ['NONE', 'DAILY', 'WEEKLY', 'CUSTOM_DAYS'],
  })
  recurrenceType?: 'NONE' | 'DAILY' | 'WEEKLY' | 'CUSTOM_DAYS';

  @ApiPropertyOptional({ example: 5, nullable: true })
  recurrenceIntervalDays?: number | null;

  @ApiPropertyOptional({ nullable: true })
  notes?: string | null;
}
