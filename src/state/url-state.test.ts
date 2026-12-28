import { describe, expect, it } from 'vitest';
import {
  buildKeySearch,
  readKeyFromSearch,
  writeKeyToUrl,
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

describe('buildKeySearch', () => {
  it('sets the key parameter and preserves other parameters', () => {
    expect(buildKeySearch('', 'D')).toBe('?key=D');
    expect(buildKeySearch('?foo=1', 'Gb')).toBe('?foo=1&key=Gb');
    expect(buildKeySearch('?key=C', 'F#')).toBe('?key=F%23');
    expect(buildKeySearch('?key=D', 'D')).toBe('?key=D');
  });
});

describe('writeKeyToUrl', () => {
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

    writeKeyToUrl('F#', location, history);

    expect(calls).toEqual([{ data: { marker: true }, url: '/circle/?foo=1&key=F%23#top' }]);
  });

  it('drops the hash-free query when there is nothing else to keep', () => {
    let written: string | undefined;
    const history: HistoryLike = {
      state: null,
      replaceState(_data, _unused, url) {
        written = String(url);
      },
    };
    writeKeyToUrl('C', { pathname: '/circle/', search: '', hash: '' }, history);
    expect(written).toBe('/circle/?key=C');
  });
});
