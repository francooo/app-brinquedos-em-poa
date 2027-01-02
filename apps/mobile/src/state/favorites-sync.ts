/** Favoritos mudados no aparelho e ainda não confirmados pela conta: id → salvo ou removido. */
export type PendingFavorites = Readonly<Record<string, boolean>>;

const MAX = 500;

export function parsePending(raw: unknown): PendingFavorites {
  if (typeof raw !== 'object' || raw === null) return {};
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean'));
}

export function toChanges(pending: PendingFavorites): { add: string[]; remove: string[] } {
  const ids = (saved: boolean) => Object.keys(pending).filter((id) => pending[id] === saved).slice(0, MAX);
  return { add: ids(true), remove: ids(false) };
}

/** Retira o que foi enviado, menos o que mudou de novo enquanto o envio acontecia. */
export function settle(pending: PendingFavorites, sent: PendingFavorites): PendingFavorites {
  return Object.fromEntries(Object.entries(pending).filter(([id, saved]) => sent[id] !== saved));
}

/** A lista da conta manda, com as mudanças locais ainda não enviadas por cima. */
export function merge(account: readonly string[], pending: PendingFavorites): string[] {
  const added = Object.keys(pending).filter((id) => pending[id] && !account.includes(id));
  return [...added, ...account.filter((id) => pending[id] !== false)];
}
