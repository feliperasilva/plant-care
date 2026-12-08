export interface MappedWeatherCondition {
  code: number;
  category:
    | 'CLEAR'
    | 'PARTLY_CLOUDY'
    | 'CLOUDY'
    | 'FOG'
    | 'DRIZZLE'
    | 'RAIN'
    | 'SNOW'
    | 'THUNDERSTORM'
    | 'UNKNOWN';
  label: string;
}

/**
 * Maps WMO weather interpretation codes returned by Open-Meteo into normalized categories and labels.
 */
export function mapWmoWeatherCode(
  code: unknown,
): MappedWeatherCondition | null {
  if (typeof code !== 'number' || !Number.isInteger(code)) {
    return null;
  }

  if (code === 0) {
    return { code, category: 'CLEAR', label: 'Céu limpo' };
  }
  if (code === 1 || code === 2) {
    return { code, category: 'PARTLY_CLOUDY', label: 'Parcialmente nublado' };
  }
  if (code === 3) {
    return { code, category: 'CLOUDY', label: 'Nublado' };
  }
  if (code === 45 || code === 48) {
    return { code, category: 'FOG', label: 'Neblina' };
  }
  if (code >= 51 && code <= 57) {
    return { code, category: 'DRIZZLE', label: 'Garoa' };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { code, category: 'RAIN', label: 'Chuva' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { code, category: 'SNOW', label: 'Neve' };
  }
  if (code >= 95 && code <= 99) {
    return { code, category: 'THUNDERSTORM', label: 'Tempestade' };
  }

  return { code, category: 'UNKNOWN', label: 'Condição indefinida' };
}
