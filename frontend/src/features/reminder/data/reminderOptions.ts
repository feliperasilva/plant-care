import type { CareType, PlantOption, RecurrenceType, ReminderDraft } from '../types';

export interface CareOptionItem {
  id: CareType;
  label: string;
  iosSymbol: 'drop' | 'leaf' | 'scissors';
  materialSymbol: 'water_drop' | 'eco' | 'content_cut';
}

export interface RecurrenceOptionItem {
  id: RecurrenceType;
  label: string;
}

export const CARE_OPTIONS: readonly CareOptionItem[] = [
  { id: 'water', label: 'Regar', iosSymbol: 'drop', materialSymbol: 'water_drop' },
  { id: 'fertilize', label: 'Adubar', iosSymbol: 'leaf', materialSymbol: 'eco' },
  { id: 'prune', label: 'Podar', iosSymbol: 'scissors', materialSymbol: 'content_cut' },
];

export const RECURRENCE_OPTIONS: readonly RecurrenceOptionItem[] = [
  { id: 'none', label: 'Não repetir' },
  { id: 'daily', label: 'Diariamente' },
  { id: 'weekly', label: 'Semanalmente' },
  { id: 'custom', label: 'Personalizar' },
];

export const PLANT_OPTIONS: readonly PlantOption[] = [
  { id: 'monstera', name: 'Costela-de-adão', species: 'Monstera deliciosa' },
  { id: 'peace-lily', name: 'Lírio-da-paz', species: 'Spathiphyllum wallisii' },
  { id: 'snake-plant', name: 'Espada-de-são-jorge', species: 'Dracaena trifasciata' },
  { id: 'pothos', name: 'Jiboia', species: 'Epipremnum aureum' },
];

export function createInitialReminderDraft(initialPlantId?: string): ReminderDraft {
  const defaultPlant =
    PLANT_OPTIONS.find((plant) => plant.id === initialPlantId) ?? PLANT_OPTIONS[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return {
    plantId: defaultPlant?.id ?? '',
    careType: 'water',
    date: today,
    timeHour: 8,
    timeMinute: 0,
    recurrence: 'none',
    customRecurrence: {
      interval: 3,
      unit: 'days',
    },
    notificationsEnabled: true,
  };
}

export function formatReminderDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatReminderTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
