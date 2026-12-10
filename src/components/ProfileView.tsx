"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db, getProfile, phaseAt, saveProfile, todayStr } from "@/lib/db";
import {
  ACTIVITY_LABEL, type Activity, bmi, bmiLabel, type Phase, PHASE_LABEL, type Profile, targets, tdee,
} from "@/lib/nutrition";
import { IconChevron, IconClose } from "./Icons";
import {
  btnPrimary, btnSecondary, Field, fmtDate, inputCls, MACRO, PhaseBadge, r0, ScreenTitle, SectionTitle, Segmented, Sheet,
} from "./ui";

const EMPTY: Profile = { sex: "m", age: 25, heightCm: 175, weightKg: 75, activity: "moderado" };

const PHASE_HINT: Record<Phase, string> = {
  bulk: "Excedente de ~10% para ganhar massa com pouca gordura.",
  manter: "Calorias de manutenção para consolidar.",
  cut: "Défice de ~20% e proteína alta para perder gordura e manter músculo.",
};

function weeksSince(date: string) {
  const days = Math.floor((new Date(todayStr()).getTime() - new Date(date).getTime()) / 86400000);
  return Math.floor(days / 7) + 1;
}

export default function ProfileView({ onBack }: { onBack?: () => void }) {
  const [p, setP] = useState<Profile>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const phases = useLiveQuery(() => db.phases.orderBy("startDate").toArray(), []) ?? [];
  const current = phaseAt(phases, todayStr());
  const [picked, setPicked] = useState<Phase | null>(null);
  const newPhase: Phase = picked ?? current?.phase ?? "manter";
  const [newStart, setNewStart] = useState(todayStr());

  useEffect(() => {
    getProfile().then((stored) => {
      if (stored) setP(stored);
      setLoaded(true);
    });
  }, []);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setSaved(false);
    setP((prev) => ({ ...prev, [k]: v }));
  };

  async function save() {
    await saveProfile(p);
    if (phases.length === 0) await db.phases.add({ phase: newPhase, startDate: todayStr() });
    setSaved(true);
  }

  async function startPhase() {
    const same = phases.find((x) => x.startDate === newStart);
    if (same) await db.phases.update(same.id!, { phase: newPhase });
    else await db.phases.add({ phase: newPhase, startDate: newStart });
    setPicked(null);
  }

  if (!loaded) return null;
  const phaseNow = current?.phase ?? newPhase;
  const goal = targets(p, phaseNow);
  const changing = !current || newPhase !== current.phase;

  return (
    <div className="space-y-4">
      <ScreenTitle
        right={onBack && (
          <button onClick={onBack} aria-label="Voltar" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sheet">
            <IconClose width={18} height={18} />
          </button>
        )}
      >
        Perfil
      </ScreenTitle>

      {/* Fase */}
      <Sheet>
        <SectionTitle>Fase</SectionTitle>
        {current && (
          <div className="mb-4 flex items-center justify-between rounded-2xl bg-chalk p-4">
            <div>
              <p className="num text-[28px] leading-none">Semana {weeksSince(current.startDate)}</p>
              <p className="mt-1 text-sm text-muted">de {PHASE_LABEL[current.phase].toLowerCase()}, desde {fmtDate(current.startDate, { day: "numeric", month: "long" })}</p>
            </div>
            <PhaseBadge phase={current.phase} />
          </div>
        )}
        <Segmented value={newPhase} onChange={setPicked}
          options={(["bulk", "manter", "cut"] as Phase[]).map((v) => ({ value: v, label: PHASE_LABEL[v] }))} />
        <p className="mt-2.5 text-sm text-muted">{PHASE_HINT[newPhase]}</p>

        {changing && phases.length > 0 && (
          <div className="mt-4 space-y-3">
            <Field label="Começa em">
              <input type="date" className={inputCls} value={newStart} onChange={(e) => setNewStart(e.target.value)} />
            </Field>
            <button className={btnPrimary} onClick={startPhase}>Começar {PHASE_LABEL[newPhase].toLowerCase()}</button>
          </div>
        )}

        {phases.length > 1 && (
          <details className="group mt-4">
            <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-sm font-medium text-muted">
              Histórico de fases
              <IconChevron width={16} height={16} className="transition group-open:rotate-90" />
            </summary>
            <ul className="mt-2 divide-y divide-line">
              {[...phases].reverse().map((ph, i, arr) => {
                const end = i > 0 ? arr[i - 1].startDate : null;
                return (
                  <li key={ph.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <PhaseBadge phase={ph.phase} />
                    <span className="flex-1 text-muted">{fmtDate(ph.startDate)} até {end ? fmtDate(end) : "hoje"}</span>
                    <button className="grid h-8 w-8 place-items-center text-muted" onClick={() => db.phases.delete(ph.id!)} aria-label="Apagar fase">
                      <IconClose width={16} height={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </Sheet>

      {/* Metas */}
      <Sheet>
        <SectionTitle>Metas diárias</SectionTitle>
        <p className="num text-[44px] leading-none">{goal.kcal}<span className="ml-1.5 text-lg font-semibold text-muted">kcal</span></p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(["protein", "carbs", "fat"] as const).map((k) => (
            <div key={k} className="rounded-2xl bg-chalk p-3">
              <span className={`mb-2 block h-1.5 w-6 rounded-full ${MACRO[k].bar}`} />
              <p className="num text-2xl leading-none">{goal[k]}<span className="ml-0.5 text-sm font-medium text-muted">g</span></p>
              <p className="mt-1 text-xs text-muted">{MACRO[k].label}</p>
            </div>
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-muted">Gasto diário (TDEE)</dt><dd className="text-right font-medium">{r0(tdee(p))} kcal</dd>
          <dt className="text-muted">IMC</dt><dd className="text-right font-medium">{bmi(p).toFixed(1)}, {bmiLabel(bmi(p))}</dd>
        </dl>
      </Sheet>

      {/* Dados */}
      <Sheet className="space-y-4">
        <SectionTitle>Os teus dados</SectionTitle>
        <Segmented value={p.sex} onChange={(v) => set("sex", v)}
          options={[{ value: "m", label: "Masculino" }, { value: "f", label: "Feminino" }]} />
        <div className="grid grid-cols-3 gap-2.5">
          <Field label="Idade">
            <input type="number" inputMode="numeric" className={inputCls} value={p.age} onChange={(e) => set("age", Number(e.target.value))} />
          </Field>
          <Field label="Altura (cm)">
            <input type="number" inputMode="decimal" className={inputCls} value={p.heightCm} onChange={(e) => set("heightCm", Number(e.target.value))} />
          </Field>
          <Field label="Peso (kg)">
            <input type="number" inputMode="decimal" step="0.1" className={inputCls} value={p.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} />
          </Field>
        </div>
        <Field label="Atividade">
          <select className={inputCls} value={p.activity} onChange={(e) => set("activity", e.target.value as Activity)}>
            {Object.entries(ACTIVITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <button className={saved ? btnSecondary + " w-full" : btnPrimary} onClick={save}>
          {saved ? "Perfil guardado" : "Guardar perfil"}
        </button>
      </Sheet>
    </div>
  );
}
