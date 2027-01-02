import { PLAN_SLOTS, type PlanSlot } from '@brinca/shared';

export interface SavedPlan {
  saturday: string;
  places: Partial<Record<PlanSlot, string>>;
}

/** Aceita só o formato esperado; o resto é descartado pelo armazenamento. */
export function parsePlan(raw: unknown): SavedPlan | null {
  if (typeof raw !== 'object' || raw === null || !('saturday' in raw) || !('places' in raw)) return null;
  const { saturday, places } = raw;
  if (typeof saturday !== 'string' || typeof places !== 'object' || places === null) return null;
  const known = Object.entries(places).filter(([slot, id]) => PLAN_SLOTS.includes(slot as PlanSlot) && typeof id === 'string');
  return { saturday, places: Object.fromEntries(known) };
}
