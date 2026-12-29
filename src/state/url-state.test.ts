import { describe, expect, it } from 'vitest';
import {
  buildStateSearch,
  readKeyFromSearch,
  readModeFromSearch,
  writeStateToUrl,
  type HistoryLike,
  type LocationLike,
} from './url-state';

describe('readKeyFromSearch', () => {
  it('reads valid key ids from the query string', () => {
    expect(readKeyFromSearch('?key=D')).toBe('D');
    expect(readKeyFromSearch('?key=Gb')).toBe('Gb');
    expect(readKeyFromSearch('?key=F%23')).toBe('F#');
    expect(readKeyFromSearch('?foo=1&key=A&bar=2')).toBe('A');
  });

  it('returns null for missing or invalid keys', () => {
    expect(readKeyFromSearch('')).toBeNull();
    expect(readKeyFromSearch('?foo=1')).toBeNull();
    expect(readKeyFromSearch('?key=H')).toBeNull();
    expect(readKeyFromSearch('?key=')).toBeNull();
    expect(readKeyFromSearch('?key=Dm')).toBeNull();
  });
});

describe('readModeFromSearch', () => {
  it('reads major or minor from the query string', () => {
    expect(readModeFromSearch('?mode=minor')).toBe('minor');
    expect(readModeFromSearch('?mode=major')).toBe('major');
    expect(readModeFromSearch('?foo=1&mode=minor&bar=2')).toBe('minor');
  });

  it('returns null for missing or invalid modes', () => {
    expect(readModeFromSearch('')).toBeNull();
    expect(readModeFromSearch('?mode=')).toBeNull();
    expect(readModeFromSearch('?mode=dorian')).toBeNull();
  });
});

describe('buildStateSearch', () => {
  it('sets the key and omits the default major mode', () => {
    expect(buildStateSearch('', 'D', 'major')).toBe('?key=D');
    expect(buildStateSearch('?foo=1', 'Gb', 'major')).toBe('?foo=1&key=Gb');
    expect(buildStateSearch('?key=C&mode=minor', 'F#', 'major')).toBe('?key=F%23');
  });

  it('adds mode=minor while preserving other parameters', () => {
    expect(buildStateSearch('', 'C', 'minor')).toBe('?key=C&mode=minor');
    expect(buildStateSearch('?foo=1', 'Eb', 'minor')).toBe('?foo=1&key=Eb&mode=minor');
    expect(buildStateSearch('?key=D&mode=minor', 'D', 'minor')).toBe('?key=D&mode=minor');
  });
});

describe('writeStateToUrl', () => {
  it('replaces the current history entry keeping pathname, other params and hash', () => {
    const calls: { data: unknown; url: string | undefined }[] = [];
    const location: LocationLike = {
      pathname: '/circle/',
      search: '?foo=1',
      hash: '#top',
    };
    const history: HistoryLike = {
      state: { marker: true },
      replaceState(data, _unused, url) {
        calls.push({ data, url: typeof url === 'string' ? url : undefined });
      },
    };

    writeStateToUrl('F#', 'minor', location, history);

    expect(calls).toEqual([
      { data: { marker: true }, url: '/circle/?foo=1&key=F%23&mode=minor#top' },
    ]);
  });

  it('drops the mode parameter when switching back to major', () => {
    let written: string | undefined;
    const history: HistoryLike = {
      state: null,
      replaceState(_data, _unused, url) {
        written = String(url);
      },
    };
    writeStateToUrl(
      'C',
      'major',
      { pathname: '/circle/', search: '?key=C&mode=minor', hash: '' },
      history,
    );
    expect(written).toBe('/circle/?key=C');
  });
});
