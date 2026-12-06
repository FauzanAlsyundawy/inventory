import { createSeedWarehouseState } from '../data/seedData';
import type { WarehouseState } from './warehouseLogic';

const STORAGE_KEY = 'lokagudang_warehouse_state_v1';

export function isValidWarehouseState(data: unknown): data is WarehouseState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<WarehouseState>;
  if (!Array.isArray(candidate.items) || !Array.isArray(candidate.transactions)) {
    return false;
  }
  return candidate.items.every(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.sku === 'string' &&
      typeof item.name === 'string' &&
      typeof item.stock === 'number',
  );
}

export function loadWarehouseState(): WarehouseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedWarehouseState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidWarehouseState(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to fresh seed data if storage is unavailable or corrupted
  }
  return createSeedWarehouseState();
}

export function saveWarehouseState(state: WarehouseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/storage errors gracefully
  }
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
