"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, getProfile, itemsTotal, phaseAt, saveProfile, todayStr } from "@/lib/db";
import { analyzeDay, sumMacros, targets } from "@/lib/nutrition";
import { IconClose, IconPlus, IconProfile } from "./Icons";
import {
  btnPrimary, btnSecondary, cap, CaloriePlate, fmtDate, inputCls, MacroRow, MacroTags, PhaseBadge, r0,
  ScreenTitle, SectionTitle, Sheet,
} from "./ui";

export default function Today({ goProfile, goAdd }: { goProfile: () => void; goAdd: () => void }) {
  const today = todayStr();
  const profile = useLiveQuery(async () => (await getProfile()) ?? null, []);
  const phases = useLiveQuery(() => db.phases.toArray(), []) ?? [];
  const meals = useLiveQuery(() => db.meals.where("date").equals(today).sortBy("createdAt"), [today]) ?? [];
  const todayWeight = useLiveQuery(() => db.weights.where("date").equals(today).first(), [today]);
  const [kg, setKg] = useState("");

  if (profile === null) {
    return (
      <div className="flex min-h-[70dvh] flex-col justify-center">
        <CaloriePlate eaten={0} goal={0} label="kcal" />
        <h1 className="mt-8 text-[30px] leading-tight font-extrabold tracking-tight" style={{ fontStretch: "88%" }}>
          Escreve o que comeste, nós contamos as macros.
        </h1>
        <p className="mt-3 text-muted">
          Começa pelo teu perfil: com o peso, a altura e a fase (bulk, manter ou cut) calculamos as tuas metas diárias.
        </p>
        <button className={`${btnPrimary} mt-8`} onClick={goProfile}>Criar perfil</button>
      </div>
    );
  }
  if (!profile) return null;

  const phase = phaseAt(phases, today)?.phase ?? "manter";
  const goal = targets(profile, phase);
  const total = sumMacros(meals.map((m) => itemsTotal(m.items)));
  const notes = analyzeDay(total, goal, phase);

  async function logWeight() {
    const v = Number(kg.replace(",", "."));
    if (!v || !profile) return;
    if (todayWeight) await db.weights.update(todayWeight.id!, { kg: v });
    else await db.weights.add({ date: today, kg: v });
    await saveProfile({ ...profile, weightKg: v });
    setKg("");
  }

  return (
    <div className="space-y-4">
      <ScreenTitle
        kicker={cap(fmtDate(today, { weekday: "long", day: "numeric", month: "long" }))}
        right={
          <div className="flex items-center gap-2">
            <button onClick={goProfile} aria-label="Mudar fase"><PhaseBadge phase={phase} /></button>
            <button onClick={goProfile} aria-label="Perfil"
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sheet">
              <IconProfile width={20} height={20} />
            </button>
          </div>
        }
      >
        Hoje
      </ScreenTitle>

      <Sheet className="pt-7">
        <CaloriePlate eaten={total.kcal} goal={goal.kcal} />
        <div className="mt-7 space-y-4">
          <MacroRow k="protein" value={total.protein} goal={goal.protein} />
          <MacroRow k="carbs" value={total.carbs} goal={goal.carbs} />
          <MacroRow k="fat" value={total.fat} goal={goal.fat} />
        </div>
      </Sheet>

      <Sheet>
        <SectionTitle>Como está o dia</SectionTitle>
        <ul className="space-y-2.5">
          {notes.map((n) => (
            <li key={n} className="flex gap-3 text-[15px] leading-snug">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-ink" />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet>
        <SectionTitle action={meals.length > 0 && <span className="text-sm text-muted">{meals.length} {meals.length === 1 ? "refeição" : "refeições"}</span>}>
          Refeições
        </SectionTitle>
        {meals.length === 0 ? (
          <button onClick={goAdd} className="flex w-full items-center gap-4 rounded-2xl border border-dashed border-line p-4 text-left">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-chalk"><IconPlus /></span>
            <span>
              <span className="block font-semibold">Regista a primeira refeição</span>
              <span className="text-sm text-muted">Ex.: “2 bifes de frango e 4 colheres de arroz”</span>
            </span>
          </button>
        ) : (
          <ul className="-mx-1 divide-y divide-line">
            {meals.map((m) => (
              <li key={m.id} className="flex items-center gap-3.5 px-1 py-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-chalk text-center">
                  <span className="num text-[15px] leading-none">{new Date(m.createdAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.title}</p>
                  <p className="truncate text-[13px] text-muted">{m.items.map((i) => i.name.split(" (")[0]).join(", ")}</p>
                  <MacroTags m={itemsTotal(m.items)} className="mt-0.5" />
                </div>
                <button className="grid h-9 w-9 place-items-center rounded-full text-muted" aria-label={`Apagar ${m.title}`}
                  onClick={() => confirm(`Apagar "${m.title}"?`) && db.meals.delete(m.id!)}>
                  <IconClose width={18} height={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet>
        <SectionTitle action={todayWeight && <span className="text-sm text-muted">Registado: <b className="text-ink">{todayWeight.kg} kg</b></span>}>
          Peso de hoje
        </SectionTitle>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input className={`${inputCls} pr-10`} inputMode="decimal" placeholder={String(profile.weightKg)} value={kg}
              onChange={(e) => setKg(e.target.value)} aria-label="Peso em kg" />
            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted">kg</span>
          </div>
          <button className={btnSecondary} onClick={logWeight} disabled={!kg}>Guardar</button>
        </div>
        <p className="mt-2 text-xs text-muted">Pesa-te de manhã, em jejum, para comparar dias iguais.</p>
      </Sheet>

      <p className="pt-1 text-center text-xs text-muted">Meta diária: {goal.kcal} kcal e {r0(goal.protein)} g de proteína</p>
    </div>
  );
}
