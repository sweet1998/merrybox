import type { CardReceipt, SentCardRecord } from '../types/studio';

const STORAGE_KEY = 'merrybox_sent_cards_v1';
const MAX_SENT_CARDS = 20;

export function loadSentCards(): SentCardRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SentCardRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as SentCardRecord).id === 'string' &&
          typeof (item as SentCardRecord).ownerToken === 'string'
      )
      .slice(0, MAX_SENT_CARDS);
  } catch {
    return [];
  }
}

function writeSentCards(records: SentCardRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_SENT_CARDS)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function saveSentCard(record: SentCardRecord): SentCardRecord[] {
  const existing = loadSentCards().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_SENT_CARDS);
  writeSentCards(next);
  return next;
}

export function updateSentCardReceipt(id: string, receipt: CardReceipt | null): SentCardRecord[] {
  const current = loadSentCards();
  const next = current.map((item) => (item.id === id ? { ...item, receipt } : item));
  writeSentCards(next);
  return next;
}
