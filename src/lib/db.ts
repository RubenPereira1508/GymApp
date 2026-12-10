// Base de dados local (IndexedDB) — os dados ficam só neste dispositivo.
import Dexie, { type EntityTable } from "dexie";
import type { Phase, Profile } from "./nutrition";

export interface FoodItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Meal {
  id?: number;
  date: string; // YYYY-MM-DD (hora local)
  createdAt: number;
  title: string;
  items: FoodItem[];
  notes?: string; // texto que o utilizador escreveu
}

export interface WeightEntry {
  id?: number;
  date: string;
  kg: number;
}

export interface PhaseEntry {
  id?: number;
  startDate: string;
  phase: Phase;
}

export interface Setting {
  key: string;
  value: unknown;
}

export const db = new Dexie("gymapp") as Dexie & {
  meals: EntityTable<Meal, "id">;
  weights: EntityTable<WeightEntry, "id">;
  phases: EntityTable<PhaseEntry, "id">;
  settings: EntityTable<Setting, "key">;
};

db.version(1).stores({
  meals: "++id, date, createdAt",
  weights: "++id, date",
  phases: "++id, startDate",
  settings: "key",
});

export function todayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function getProfile(): Promise<Profile | undefined> {
  const row = await db.settings.get("profile");
  return row?.value as Profile | undefined;
}

export async function saveProfile(p: Profile) {
  await db.settings.put({ key: "profile", value: p });
}

/** Fase em vigor numa data (a última que começou até essa data). */
export function phaseAt(phases: PhaseEntry[], date: string): PhaseEntry | undefined {
  return [...phases]
    .filter((p) => p.startDate <= date)
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))[0];
}

export function itemsTotal(items: FoodItem[]) {
  return items.reduce(
    (a, i) => ({
      kcal: a.kcal + i.kcal,
      protein: a.protein + i.protein,
      carbs: a.carbs + i.carbs,
      fat: a.fat + i.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** Ajusta as gramas de um alimento e reescala as macros proporcionalmente. */
export function rescale(item: FoodItem, grams: number): FoodItem {
  const g = Math.max(1, grams);
  const f = g / Math.max(1, item.grams);
  return {
    ...item,
    grams: g,
    kcal: item.kcal * f,
    protein: item.protein * f,
    carbs: item.carbs * f,
    fat: item.fat * f,
  };
}

export const nowMs = () => Date.now();
