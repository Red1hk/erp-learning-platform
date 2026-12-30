import { describe, expect, it } from 'vitest';
import {
  TOUR_STORAGE_KEY, finishTour, loadTourProgress, newTourProgress, parseTourProgress,
  saveTourProgress, shouldAutoTour, skipTours,
} from './tourProgress';

describe('local guided tour progress', () => {
  it('onboards only eligible new visitors when there is no prior state', () => {
    expect(shouldAutoTour(parseTourProgress(null, true), 'home')).toBe(true);
    expect(shouldAutoTour(parseTourProgress(null, false), 'home')).toBe(false);
  });
  it('completes an area exactly once and leaves other areas available', () => {
    const state = finishTour(finishTour(newTourProgress(true), 'home'), 'home');
    expect(state.seen).toEqual(['home']);
    expect(shouldAutoTour(state, 'home')).toBe(false);
    expect(shouldAutoTour(state, 'portal')).toBe(true);
  });
  it('skips future automatic tours without deleting completion', () => {
    const state = skipTours(finishTour(newTourProgress(true), 'home'));
    expect(state.seen).toEqual(['home']);
    expect(shouldAutoTour(state, 'portal')).toBe(false);
  });
  it('keeps existing state when loaded by a returning visitor', () => {
    expect(parseTourProgress('{"version":1,"auto":true,"seen":["home","home",null]}', false))
      .toEqual({version: 1, auto: true, seen: ['home']});
  });
  it.each(['bad', 'null', '{"version":2}', '{"version":1,"auto":true,"seen":null}'])(
    'falls back on unsupported or malformed stored data %s', (raw) => {
      expect(parseTourProgress(raw, false)).toEqual(newTourProgress(false));
    },
  );
  it('persists only the independent tour key', () => {
    const map = new Map([['erp-education-progress', 'untouched']]);
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => { map.set(key, value); },
    };
    const state = finishTour(newTourProgress(true), 'home');
    saveTourProgress(state, storage);
    expect(loadTourProgress(false, storage)).toEqual(state);
    expect(map.get(TOUR_STORAGE_KEY)).toBe(JSON.stringify(state));
    expect(map.get('erp-education-progress')).toBe('untouched');
  });
  it('is safe when storage is denied', () => {
    const storage = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
    };
    const state = finishTour(loadTourProgress(true, storage), 'home');
    expect(() => saveTourProgress(state, storage)).not.toThrow();
    expect(shouldAutoTour(state, 'home')).toBe(false);
  });
});
