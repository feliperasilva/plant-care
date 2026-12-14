import type { CareType } from '@/features/reminder/types';
import type { CareLogType } from '@/services/plants/plantsApi';

export type NotificationCareType = CareType | CareLogType | string;

export interface ReminderNotificationContent {
  title: string;
  body: string;
}

const GENERIC_PLANT_NAMES = new Set(['', 'planta', 'sua planta', 'sua plantinha']);

function normalizePlantNameForPossessive(plantName?: string | null): string {
  const trimmed = plantName?.trim() ?? '';
  if (!trimmed) {
    return 'plantinha';
  }

  const lower = trimmed.toLowerCase();
  if (GENERIC_PLANT_NAMES.has(lower)) {
    return 'plantinha';
  }

  // Avoid constructions like "Sua sua Monstera" or "da sua sua plantinha".
  if (lower.startsWith('sua ')) {
    const withoutPrefix = trimmed.slice(4).trim();
    return withoutPrefix || 'plantinha';
  }

  return trimmed;
}

function normalizeCareKind(careType: NotificationCareType): CareType | 'other' {
  switch (careType) {
    case 'water':
    case 'WATERING':
      return 'water';
    case 'fertilize':
    case 'FERTILIZING':
      return 'fertilize';
    case 'prune':
    case 'PRUNING':
      return 'prune';
    default:
      return 'other';
  }
}

export function buildReminderNotificationContent(params: {
  plantName?: string | null;
  careType: NotificationCareType;
}): ReminderNotificationContent {
  const plantLabel = normalizePlantNameForPossessive(params.plantName);
  const careKind = normalizeCareKind(params.careType);

  switch (careKind) {
    case 'water':
      return {
        title: `Sua ${plantLabel} está esperando por você! 🌱`,
        body: 'Está na hora de regar sua plantinha. Reserve um minutinho para cuidar dela.',
      };
    case 'fertilize':
      return {
        title: `Sua ${plantLabel} merece um cuidado especial! 🌿`,
        body: 'Hoje é dia de renovar os nutrientes para ajudar sua planta a crescer saudável.',
      };
    case 'prune':
      return {
        title: `Vamos cuidar da sua ${plantLabel}? ✂️`,
        body: 'Um pequeno cuidado na poda pode ajudar sua planta a continuar bonita e saudável.',
      };
    case 'other':
      return {
        title: 'Tem um cuidado especial esperando! 🍃',
        body: `Está na hora de cuidar da sua ${plantLabel}. Não deixe esse carinho para depois!`,
      };
  }
}
