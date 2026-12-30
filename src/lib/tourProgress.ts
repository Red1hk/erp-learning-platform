/** The tour is deliberately independent of educational progress and ERP records. */
export const TOUR_STORAGE_KEY = 'erp-lab-tour-v1';
export type TourLanguage = 'en' | 'fr';
export interface TourStep {
  id: string;
  target: string | readonly string[];
  title: Record<TourLanguage, string>;
  body: Record<TourLanguage, string>;
}
export interface TourProgress {
  version: 1;
  auto: boolean;
  seen: string[];
}
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

export function newTourProgress(auto: boolean): TourProgress {
  return { version: 1, auto, seen: [] };
}

export function parseTourProgress(raw: string | null, autoEligible: boolean): TourProgress {
  if (!raw) return newTourProgress(autoEligible);
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return newTourProgress(autoEligible);
    const state = value as Partial<TourProgress>;
    if (state.version !== 1 || typeof state.auto !== 'boolean' || !Array.isArray(state.seen)) {
      return newTourProgress(autoEligible);
    }
    return {
      version: 1,
      auto: state.auto,
      seen: [...new Set(state.seen.filter((area): area is string =>
        typeof area === 'string' && area.length > 0 && area.length <= 80,
      ))].slice(0, 100),
    };
  } catch {
    return newTourProgress(autoEligible);
  }
}

function storagePort(): StoragePort | undefined {
  try { return typeof window !== 'undefined' ? window.localStorage : undefined; }
  catch { return undefined; }
}

export function loadTourProgress(autoEligible: boolean, storage = storagePort()): TourProgress {
  try { return parseTourProgress(storage?.getItem(TOUR_STORAGE_KEY) ?? null, autoEligible); }
  catch { return newTourProgress(autoEligible); }
}

export function saveTourProgress(state: TourProgress, storage = storagePort()): void {
  try { storage?.setItem(TOUR_STORAGE_KEY, JSON.stringify(state)); }
  catch { /* The caller retains this state in memory if persistence is denied. */ }
}

export function shouldAutoTour(state: TourProgress, area: string): boolean {
  return state.auto && !state.seen.includes(area);
}

export function finishTour(state: TourProgress, area: string): TourProgress {
  return { ...state, seen: [...new Set([...state.seen, area])] };
}

export function skipTours(state: TourProgress): TourProgress {
  return { ...state, auto: false };
}
