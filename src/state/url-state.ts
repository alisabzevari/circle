import { isKeyId } from '../domain/keys';
import type { KeyId, Mode } from '../domain/types';

export const KEY_PARAM = 'key';
export const MODE_PARAM = 'mode';

/** Read a valid key id from a query string (`?key=D`), or `null`. */
export function readKeyFromSearch(search: string): KeyId | null {
  const value = new URLSearchParams(search).get(KEY_PARAM);
  return value !== null && isKeyId(value) ? value : null;
}

/** Read a valid mode from a query string (`?mode=minor`), or `null`. */
export function readModeFromSearch(search: string): Mode | null {
  const value = new URLSearchParams(search).get(MODE_PARAM);
  return value === 'major' || value === 'minor' ? value : null;
}

/**
 * Return `search` with the selected slot and mode mirrored, other parameters preserved.
 * Major is the default, so `mode` is omitted for major keys to keep URLs short.
 */
export function buildStateSearch(currentSearch: string, key: KeyId, mode: Mode): string {
  const params = new URLSearchParams(currentSearch);
  params.set(KEY_PARAM, key);
  if (mode === 'minor') params.set(MODE_PARAM, mode);
  else params.delete(MODE_PARAM);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export interface LocationLike {
  readonly search: string;
  readonly pathname: string;
  readonly hash: string;
}

export interface HistoryLike {
  readonly state: unknown;
  replaceState(data: unknown, unused: string, url?: string | URL | null): void;
}

/** Mirror the selected key and mode into the URL without adding history entries. */
export function writeStateToUrl(
  key: KeyId,
  mode: Mode,
  location: LocationLike = window.location,
  history: HistoryLike = window.history,
): void {
  const search = buildStateSearch(location.search, key, mode);
  history.replaceState(history.state, '', `${location.pathname}${search}${location.hash}`);
}
