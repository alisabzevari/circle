import { describe, expect, it, vi } from 'vitest';
import type { KeyId } from '../domain/types';
import { AppStore, loadInitialState } from './app-store';
import type { AppState, Preferences, ThemeMode } from './types';

const INITIAL: AppState = { selectedKey: 'C', theme: 'system', updateReady: false };

function setup(initial: AppState = INITIAL) {
  const persist = vi.fn<(prefs: Preferences) => void>();
  const writeKey = vi.fn<(key: KeyId) => void>();
  const applyTheme = vi.fn<(theme: ThemeMode) => void>();
  const store = new AppStore(initial, { persist, writeKey, applyTheme });
  return { store, persist, writeKey, applyTheme };
}

describe('AppStore', () => {
  it('exposes the initial state and does not alias the object passed in', () => {
    const initial: AppState = { selectedKey: 'D', theme: 'dark', updateReady: false };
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
    const { store, persist, writeKey, applyTheme } = setup();
    const before = store.getState();
    const listener = vi.fn();
    store.subscribe(listener);

    store.selectKey('D');

    expect(store.getState()).toEqual({ selectedKey: 'D', theme: 'system', updateReady: false });
    expect(store.getState()).not.toBe(before);
    expect(before.selectedKey).toBe('C');
    expect(persist).toHaveBeenCalledWith({ selectedKey: 'D', theme: 'system' });
    expect(writeKey).toHaveBeenCalledWith('D');
    expect(applyTheme).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores selecting the current key or an unknown id', () => {
    const { store, persist, writeKey } = setup({ ...INITIAL, selectedKey: 'D' });
    const listener = vi.fn();
    store.subscribe(listener);

    store.selectKey('D');
    store.selectKey('H' as KeyId);

    expect(store.getState().selectedKey).toBe('D');
    expect(persist).not.toHaveBeenCalled();
    expect(writeKey).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('toggles between F♯ and G♭ only on the enharmonic slot', () => {
    const { store, persist, writeKey } = setup({ ...INITIAL, selectedKey: 'D' });
    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('D');
    expect(persist).not.toHaveBeenCalled();

    store.selectKey('F#');
    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('Gb');
    expect(writeKey).toHaveBeenLastCalledWith('Gb');
    expect(persist).toHaveBeenLastCalledWith({ selectedKey: 'Gb', theme: 'system' });

    store.toggleEnharmonic();
    expect(store.getState().selectedKey).toBe('F#');
  });

  it('changes theme: applies it, persists and emits', () => {
    const { store, persist, writeKey, applyTheme } = setup();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setTheme('dark');

    expect(store.getState()).toEqual({ selectedKey: 'C', theme: 'dark', updateReady: false });
    expect(applyTheme).toHaveBeenCalledWith('dark');
    expect(persist).toHaveBeenCalledWith({ selectedKey: 'C', theme: 'dark' });
    expect(writeKey).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(1);

    store.setTheme('dark');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);

    store.setTheme('system');
    expect(applyTheme).toHaveBeenLastCalledWith('system');
    expect(store.getState().theme).toBe('system');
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
      store.setTheme('light');
    }).not.toThrow();
    expect(store.getState()).toEqual({ selectedKey: 'E', theme: 'light', updateReady: false });
  });
});

describe('loadInitialState', () => {
  const prefs: Preferences = { selectedKey: 'Eb', theme: 'dark' };

  it('prefers a valid key from the URL over stored preferences', () => {
    expect(loadInitialState('?key=A', prefs)).toEqual({
      selectedKey: 'A',
      theme: 'dark',
      updateReady: false,
    });
  });

  it('falls back to stored preferences and then to defaults', () => {
    expect(loadInitialState('', prefs)).toEqual({
      selectedKey: 'Eb',
      theme: 'dark',
      updateReady: false,
    });
    expect(loadInitialState('?key=H', prefs).selectedKey).toBe('Eb');
    expect(loadInitialState()).toEqual({ selectedKey: 'C', theme: 'system', updateReady: false });
  });
});
