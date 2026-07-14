type StateCreator<TState> = (
  set: (
    partial:
      | Partial<TState>
      | ((state: TState) => Partial<TState>),
  ) => void,
  get: () => TState,
) => TState;

export function create<TState>(creator: StateCreator<TState>) {
  let state: TState;
  const listeners = new Set<() => void>();

  const set = (
    partial:
      | Partial<TState>
      | ((state: TState) => Partial<TState>),
  ) => {
    const nextPartial = typeof partial === 'function' ? partial(state) : partial;
    state = { ...state, ...nextPartial };
    listeners.forEach((listener) => listener());
  };

  const get = () => state;

  state = creator(set, get);

  const useStore = ((selector?: (value: TState) => unknown) =>
    selector ? selector(state) : state) as {
    (selector?: (value: TState) => unknown): unknown;
    getState: () => TState;
    setState: typeof set;
    subscribe: (listener: () => void) => () => void;
  };

  useStore.getState = get;
  useStore.setState = set;
  useStore.subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return useStore;
}

