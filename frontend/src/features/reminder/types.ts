export type CareType = 'water' | 'fertilize' | 'prune';

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'custom';

export type CustomRecurrenceUnit = 'days' | 'weeks';

export interface PlantOption {
  id: string;
  name: string;
  species: string;
}

export interface CustomRecurrenceConfig {
  interval: number;
  unit: CustomRecurrenceUnit;
}

export interface ReminderDraft {
  plantId: string;
  careType: CareType;
  date: Date;
  timeHour: number;
  timeMinute: number;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
  notificationsEnabled: boolean;
}
