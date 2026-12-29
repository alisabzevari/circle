import { describe, expect, it, vi } from 'vitest';
import type { KeyId, Mode } from '../domain/types';
import { AppStore, loadInitialState } from './app-store';
import type { AppState, Preferences } from './types';

const INITIAL: AppState = { selectedKey: 'C', mode: 'major', updateReady: false };

function setup(initial: AppState = INITIAL) {
  const persist = vi.fn<(prefs: Preferences) => void>();
  const writeUrl = vi.fn<(key: KeyId, mode: Mode) => void>();
  const store = new AppStore(initial, { persist, writeUrl });
  return { store, persist, writeUrl };
}

describe('AppStore', () => {
  it('exposes the initial state and does not alias the object passed in', () => {
    const initial: AppState = { selectedKey: 'D', mode: 'minor', updateReady: false };
    const { store } = setup(initial);
    expect(store.getState()).toEqual(initial);
    expect(store.getState()).not.toBe(initial);
  });

  it('notifies subscribers until they unsubscribe', () => {
    const { store } = setup();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.selectKey('G');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.selectKey('D');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('selects a key: replaces state, persists, mirrors the URL and emits', () => {
    const { store, persist, writeUrl } = setup();
    const before = store.getState();
    const listener = vi.fn();
    store.subscribe(listener);

    store.selectKey('D');

    expect(store.getState()).toEqual({ selectedKey: 'D', mode: 'major', updateReady: false });
    expect(store.getState()).not.toBe(before);
    expect(before.selectedKey).toBe('C');
    expect(persist).toHaveBeenCalledWith({ selectedKey: 'D', mode: 'major' });
    expect(writeUrl).toHaveBeenCalledWith('D', 'major');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('switches mode: replaces state, persists, mirrors the URL and emits', () => {
    const { store, persist, writeUrl } = setup();
    const before = store.getState();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setMode('minor');

    expect(store.getState()).toEqual({ selectedKey: 'C', mode: 'minor', updateReady: false });
    expect(store.getState()).not.toBe(before);
    expect(persist).toHaveBeenCalledWith({ selectedKey: 'C', mode: 'minor' });
    expect(writeUrl).toHaveBeenCalledWith('C', 'minor');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores setting the current mode', () => {
    const { store, persist, writeUrl } = setup({ ...INITIAL, mode: 'minor' });
    const listener = vi.fn();
    store.subscribe(listener);

    store.setMode('minor');

    expect(store.getState().mode).toBe('minor');
    expect(persist).not.toHaveBeenCalled();
    expect(writeUrl).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('ignores selecting the current key or an unknown id', () => {
    const { store, persist, writeUrl } = setup({ ...INITIAL, selectedKey: 'D' });
    const listener = vi.fn();
    store.subscribe(listener);

    store.selectKey('D');
    store.selectKey('H' as KeyId);

    expect(store.getState().selectedKey).toBe('D');
    expect(persist).not.toHaveBeenCalled();
    expect(writeUrl).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('toggles between F♯ and G♭ only on the enharmonic slot', () => {
    const { store, persist, writeUrl } = setup({ ...INITIAL, selectedKey: 'D' });
    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('D');
    expect(persist).not.toHaveBeenCalled();

    store.selectKey('F#');
    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('Gb');
    expect(writeUrl).toHaveBeenLastCalledWith('Gb', 'major');
    expect(persist).toHaveBeenLastCalledWith({ selectedKey: 'Gb', mode: 'major' });

    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('F#');
  });

  it('tracks update readiness without persisting it', () => {
    const { store, persist } = setup();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setUpdateReady(true);
    expect(store.getState().updateReady).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    store.setUpdateReady(true);
    expect(listener).toHaveBeenCalledTimes(1);

    store.dismissUpdate();
    expect(store.getState().updateReady).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(persist).not.toHaveBeenCalled();
  });

  it('applies an update through the registered handler', () => {
    const { store } = setup();
    const handler = vi.fn();

    store.applyUpdate();
    expect(handler).not.toHaveBeenCalled();

    store.setUpdateHandler(handler);
    store.setUpdateReady(true);

    store.applyUpdate();
    expect(handler).toHaveBeenCalledWith(true);
    expect(store.getState().updateReady).toBe(false);
  });

  it('works with the default dependencies outside a browser', () => {
    const store = new AppStore(INITIAL);
    expect(() => {
      store.selectKey('E');
      store.setMode('minor');
    }).not.toThrow();
    expect(store.getState()).toEqual({ selectedKey: 'E', mode: 'minor', updateReady: false });
  });
});

describe('loadInitialState', () => {
  const prefs: Preferences = { selectedKey: 'Eb', mode: 'minor' };

  it('prefers a valid key and mode from the URL over stored preferences', () => {
    expect(loadInitialState('?key=A&mode=minor', prefs)).toEqual({
      selectedKey: 'A',
      mode: 'minor',
      updateReady: false,
    });
    expect(loadInitialState('?key=A', prefs)).toEqual({
      selectedKey: 'A',
      mode: 'minor',
      updateReady: false,
    });
  });

  it('falls back to stored preferences and then to defaults', () => {
    expect(loadInitialState('', prefs)).toEqual({
      selectedKey: 'Eb',
      mode: 'minor',
      updateReady: false,
    });
    expect(loadInitialState('?key=H', prefs).selectedKey).toBe('Eb');
    expect(loadInitialState('?mode=dorian', prefs).mode).toBe('minor');
    expect(loadInitialState()).toEqual({ selectedKey: 'C', mode: 'major', updateReady: false });
  });
});
