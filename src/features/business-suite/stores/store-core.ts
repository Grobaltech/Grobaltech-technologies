import { useSyncExternalStore } from 'react';

type Listener = () => void;
type StateUpdater<T> = Partial<T> | ((state: T) => Partial<T>);

export function createReactStore<T extends object>(initializer: (set: (update: StateUpdater<T>) => void, get: () => T) => T) {
  let state: T;
  const listeners = new Set<Listener>();
  const get = () => state;
  const set = (update: StateUpdater<T>) => {
    const partial = typeof update === 'function' ? update(state) : update;
    const next = { ...state, ...partial };
    if (Object.keys(next).every((key) => Object.is(next[key as keyof T], state[key as keyof T]))) return;
    state = next;
    listeners.forEach((listener) => listener());
  };
  state = initializer(set, get);
  const subscribe = (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  function useStore<Selected = T>(selector: (value: T) => Selected = ((value) => value as unknown as Selected)) {
    return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
  }
  useStore.getState = get;
  useStore.setState = set;
  useStore.subscribe = subscribe;
  return useStore;
}
