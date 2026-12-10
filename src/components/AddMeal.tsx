"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { db, type FoodItem, itemsTotal, nowMs, todayStr } from "@/lib/db";
import { type Food, macrosFor } from "@/lib/foods";
import { parseMeal, searchFoods } from "@/lib/parse";
import { IconClose, IconMinus, IconPlus } from "./Icons";
import { btnPrimary, inputCls, MacroTags, r0, ScreenTitle, Sheet } from "./ui";

export const MEAL_TYPES = ["Pequeno-almoço", "Almoço", "Lanche", "Jantar", "Ceia"] as const;
type MealType = (typeof MEAL_TYPES)[number];

function mealTypeNow(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "Pequeno-almoço";
  if (h < 15) return "Almoço";
  if (h < 19) return "Lanche";
  if (h < 22) return "Jantar";
  return "Ceia";
}

const EXAMPLES = ["2 bifes de frango e 4 colheres de arroz", "3 ovos mexidos e 2 torradas com manteiga", "iogurte grego com 30 g de aveia e banana"];

interface Row {
  key: string;
  food: Food;
  grams: number;
  text?: string;
}

export default function AddMeal({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [text, setText] = useState("");
  const [type, setType] = useState<MealType>(mealTypeNow());
  const [date, setDate] = useState(todayStr());
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<Row[]>([]);
  const [query, setQuery] = useState("");

  const recent = useLiveQuery(async () => {
    const last = await db.meals.orderBy("createdAt").reverse().limit(40).toArray();
    return [...new Set(last.map((m) => m.notes?.trim()).filter((n): n is string => !!n))].slice(0, 4);
  }, []) ?? [];

  const parsed = useMemo(() => parseMeal(text), [text]);

  const rows: Row[] = [
    ...parsed.items.map((it, i) => ({ key: `${i}-${it.food.id}`, food: it.food, grams: it.grams, text: it.text })),
    ...extra,
  ]
    .filter((r) => !removed.has(r.key))
    .map((r) => ({ ...r, grams: overrides[r.key] ?? r.grams }));

  const items: FoodItem[] = rows.map((r) => ({ name: r.food.name, grams: r.grams, ...macrosFor(r.food, r.grams) }));
  const total = itemsTotal(items);
  const results = searchFoods(query);

  const setGrams = (key: string, g: number) => setOverrides((o) => ({ ...o, [key]: Math.max(0, Math.round(g)) }));
  const step = (g: number) => (g >= 100 ? 25 : 10);

  function addFood(food: Food) {
    setExtra((e) => [...e, { key: `x${nowMs()}-${food.id}`, food, grams: food.portion }]);
    setQuery("");
  }

  async function save() {
    await db.meals.add({
      date,
      createdAt: nowMs(),
      title: type,
      items: items.filter((i) => i.grams > 0),
      notes: text.trim() || undefined,
    });
    onDone();
  }

  return (
    <div className="space-y-4">
      <ScreenTitle
        right={
          <button onClick={onCancel} aria-label="Cancelar" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sheet">
            <IconClose width={18} height={18} />
          </button>
        }
      >
        Nova refeição
      </ScreenTitle>

      <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none]">
        <div className="flex w-max gap-2">
          {MEAL_TYPES.map((t) => (
            <button key={t} onClick={() => setType(t)}
              className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors ${type === t ? "bg-ink text-white" : "border border-line bg-sheet text-muted"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <Sheet className="p-0 ring-ink transition focus-within:ring-2">
        <label htmlFor="meal-text" className="block px-5 pt-4 text-[13px] font-medium text-muted">O que comeste?</label>
        <textarea id="meal-text" autoFocus rows={3} value={text}
          onChange={(e) => { setText(e.target.value); setOverrides({}); setRemoved(new Set()); }}
          placeholder="Ex.: dois bifes de frango, quatro colheres de arroz e salada"
          className="w-full resize-none bg-transparent px-5 pt-1 pb-4 text-[19px] leading-snug outline-none focus-visible:outline-none placeholder:text-muted/60" />
        {!text && (
          <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3.5">
            {(recent.length ? recent : EXAMPLES).map((ex) => (
              <button key={ex} onClick={() => setText(ex)} className="max-w-full truncate rounded-full bg-chalk px-3 py-1.5 text-left text-[13px] text-muted">
                {recent.length ? "↺ " : ""}{ex}
              </button>
            ))}
          </div>
        )}
      </Sheet>

      {parsed.unmatched.length > 0 && (
        <p className="rounded-2xl border border-carbs/40 bg-carbs/10 px-4 py-3 text-[14px] text-[#7a5800]">
          Não reconheci: <b>{parsed.unmatched.join(", ")}</b>. Escreve de outra forma ou pesquisa abaixo.
        </p>
      )}

      {rows.length > 0 && (
        <Sheet className="sheet-up">
          <ul className="divide-y divide-line">
            {rows.map((r) => {
              const m = macrosFor(r.food, r.grams);
              return (
                <li key={r.key} className="py-3.5 first:pt-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{r.food.name}</p>
                      {r.text && <p className="truncate text-xs text-muted">“{r.text}”</p>}
                    </div>
                    <button className="-mt-1 -mr-1 grid h-8 w-8 shrink-0 place-items-center text-muted" aria-label={`Remover ${r.food.name}`}
                      onClick={() => setRemoved((s) => new Set(s).add(r.key))}>
                      <IconClose width={16} height={16} />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <MacroTags m={m} />
                    <div className="flex shrink-0 items-center rounded-full border border-line">
                      <button className="grid h-9 w-9 place-items-center" aria-label="Menos" onClick={() => setGrams(r.key, r.grams - step(r.grams))}>
                        <IconMinus width={16} height={16} />
                      </button>
                      <label className="flex items-baseline">
                        <input type="number" inputMode="numeric" aria-label={`Gramas de ${r.food.name}`}
                          className="num w-12 bg-transparent text-center text-[17px] outline-none"
                          value={r.grams} onChange={(e) => setGrams(r.key, Number(e.target.value))} />
                        <span className="text-xs text-muted">g</span>
                      </label>
                      <button className="grid h-9 w-9 place-items-center" aria-label="Mais" onClick={() => setGrams(r.key, r.grams + step(r.grams))}>
                        <IconPlus width={16} height={16} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-2 flex items-end justify-between rounded-2xl bg-chalk p-4">
            <div>
              <p className="text-sm text-muted">Total</p>
              <p className="num text-[34px] leading-none">{r0(total.kcal)}<span className="ml-1 text-base font-semibold text-muted">kcal</span></p>
            </div>
            <div className="space-y-0.5 text-right text-[13px]">
              <p className="text-protein">Proteína {r0(total.protein)} g</p>
              <p className="text-[#a87900]">Hidratos {r0(total.carbs)} g</p>
              <p className="text-fat">Gordura {r0(total.fat)} g</p>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">Valores aproximados. Ajusta as gramas se souberes o peso real.</p>
        </Sheet>
      )}

      {(text || extra.length > 0) && (
        <div className="relative">
          <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Juntar alimento (pesquisar)" aria-label="Pesquisar alimento" />
          {results.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl border border-line bg-sheet shadow-[0_12px_32px_-12px_rgba(28,31,29,.35)]">
              {results.map((f) => (
                <li key={f.id}>
                  <button onClick={() => addFood(f)} className="flex w-full items-center justify-between px-4 py-3 text-left active:bg-chalk">
                    <span className="font-medium">{f.name}</span>
                    <span className="text-xs text-muted">{f.kcal} kcal/100 g</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="flex items-center gap-3">
            <label className="text-sm text-muted" htmlFor="meal-date">Dia</label>
            <input id="meal-date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button className={btnPrimary} onClick={save}>Guardar {type.toLowerCase()} ({r0(total.kcal)} kcal)</button>
        </>
      )}
    </div>
  );
}

