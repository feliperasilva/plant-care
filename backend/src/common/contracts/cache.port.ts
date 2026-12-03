export const CACHE_PORT = Symbol('CACHE_PORT');

/**
 * Contract for cache providers (e.g. Redis) following Dependency Inversion.
 */
export interface CachePort {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
}
