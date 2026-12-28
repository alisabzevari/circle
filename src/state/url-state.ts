import { isKeyId } from '../domain/keys';
import type { KeyId } from '../domain/types';

export const KEY_PARAM = 'key';

/** Read a valid key id from a query string (`?key=D`), or `null`. */
export function readKeyFromSearch(search: string): KeyId | null {
  const value = new URLSearchParams(search).get(KEY_PARAM);
  return value !== null && isKeyId(value) ? value : null;
}

/** Return `search` with the `key` parameter set, other parameters preserved. */
export function buildKeySearch(currentSearch: string, key: KeyId): string {
  const params = new URLSearchParams(currentSearch);
  params.set(KEY_PARAM, key);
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

/** Mirror the selected key into the URL without adding history entries. */
export function writeKeyToUrl(
  key: KeyId,
  location: LocationLike = window.location,
  history: HistoryLike = window.history,
): void {
  const search = buildKeySearch(location.search, key);
  history.replaceState(history.state, '', `${location.pathname}${search}${location.hash}`);
}
