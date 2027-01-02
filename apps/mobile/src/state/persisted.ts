export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface PersistedStore<T> {
  get(): T;
  isReady(): boolean;
  set(update: (current: T) => T): void;
  subscribe(listener: () => void): () => void;
  load(): Promise<void>;
}

export function createMemoryStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Valor em memória com cópia no aparelho. Dado gravado inválido volta ao inicial. */
export function createPersistedStore<T>(
  storage: KeyValueStorage,
  key: string,
  initial: T,
  parse: (raw: unknown) => T,
): PersistedStore<T> {
  let value = initial;
  let ready = false;
  let pending: ((current: T) => T)[] = [];
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const save = () => storage.setItem(key, JSON.stringify(value)).catch((e: unknown) => console.warn(`não foi possível salvar ${key}`, e));

  return {
    get: () => value,
    isReady: () => ready,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(update) {
      // Um toque antes do fim da leitura não pode ser perdido nem apagar o que estava salvo.
      if (!ready) pending.push(update);
      value = update(value);
      notify();
      if (ready) void save();
    },
    async load() {
      if (ready) return;
      let stored = initial;
      try {
        const raw = await storage.getItem(key);
        if (raw !== null) stored = parse(JSON.parse(raw));
      } catch {
        stored = initial;
      }
      value = pending.reduce((current, update) => update(current), stored);
      ready = true;
      if (pending.length) void save();
      pending = [];
      notify();
    },
  };
}
