"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, getProfile, itemsTotal, phaseAt, todayStr } from "@/lib/db";
import { type Macros, type Phase, PHASE_LABEL, PHASE_WEEKLY_RATE, sumMacros, targets } from "@/lib/nutrition";
import { IconChevron } from "./Icons";
import { cap, fmtDate, MACRO, PhaseBadge, r0, ScreenTitle, SectionTitle, Sheet } from "./ui";

const pad = (n: number) => String(n).padStart(2, "0");
const pct = (n: number, d = 1) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("pt-PT", { maximumFractionDigits: d })}%`;

function monthBounds(year: number, month: number) {
  const last = new Date(year, month + 1, 0).getDate();
  return { from: `${year}-${pad(month + 1)}-01`, to: `${year}-${pad(month + 1)}-${pad(last)}`, last };
}

type DayStatus = "ok" | "warn" | "bad";

/**
 * Avalia o dia conforme a fase.
 * - Cut: comer menos é bom (verde). Vermelho só se passar a meta. Défice exagerado ou proteína em falta = amarelo.
 * - Bulk: o inverso. Vermelho se ficar abaixo do excedente; excedente exagerado ou proteína em falta = amarelo.
 * - Manter: verde perto da manutenção, amarelo um pouco fora, vermelho muito fora.
 */
function judgeDay(t: Macros, g: Macros, phase: Phase): { status: DayStatus; ok: boolean; reasons: string[] } {
  const k = t.kcal / g.kcal;
  const diff = r0(Math.abs(t.kcal - g.kcal));
  const bad: string[] = [];
  const warn: string[] = [];
  if (phase === "cut") {
    if (k > 1.05) bad.push(`passaste ${diff} kcal da meta do cut`);
    else if (k < 0.6) warn.push(`ficaste ${diff} kcal abaixo, um défice tão grande pode custar músculo`);
  } else if (phase === "bulk") {
    if (k < 0.95) bad.push(`ficaste ${diff} kcal abaixo do excedente do bulk`);
    else if (k > 1.15) warn.push(`excedente de ${diff} kcal, mais do que o preciso para ganhar massa`);
  } else if (Math.abs(k - 1) > 0.15) {
    bad.push(`${diff} kcal ${k > 1 ? "acima" : "abaixo"} da manutenção`);
  } else if (Math.abs(k - 1) > 0.08) {
    warn.push(`${diff} kcal ${k > 1 ? "acima" : "abaixo"} da manutenção`);
  }
  if (t.protein < g.protein * 0.9) warn.push(`faltaram ${r0(g.protein - t.protein)} g de proteína`);
  const status: DayStatus = bad.length ? "bad" : warn.length ? "warn" : "ok";
  return { status, ok: status === "ok", reasons: [...bad, ...warn] };
}

const STATUS_STYLE: Record<DayStatus, { cell: string; badge: string; label: string }> = {
  ok: { cell: "bg-ok text-white", badge: "bg-ok text-white", label: "Meta cumprida" },
  warn: { cell: "bg-carbs text-ink", badge: "bg-carbs text-ink", label: "Quase" },
  bad: { cell: "bg-protein text-white", badge: "bg-protein text-white", label: "Fora da meta" },
};

function WeightChart({ points }: { points: { date: string; kg: number }[] }) {
  const w = 320, h = 140, padL = 34, padR = 8, padT = 10, padB = 22;
  const ys = points.map((p) => p.kg);
  const min = Math.floor(Math.min(...ys) - 0.3), max = Math.ceil(Math.max(...ys) + 0.3), span = max - min || 1;
  const t0 = new Date(points[0].date).getTime(), t1 = new Date(points.at(-1)!.date).getTime(), ts = t1 - t0 || 1;
  const X = (d: string) => padL + ((new Date(d).getTime() - t0) / ts) * (w - padL - padR);
  const Y = (kg: number) => padT + (1 - (kg - min) / span) * (h - padT - padB);
  const path = points.map((p, i) => `${i ? "L" : "M"}${X(p.date).toFixed(1)},${Y(p.kg).toFixed(1)}`).join(" ");
  const grid = [min, (min + max) / 2, max];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Evolução do peso">
      {grid.map((g) => (
        <g key={g}>
          <line x1={padL} x2={w - padR} y1={Y(g)} y2={Y(g)} stroke="#e3e5df" />
          <text x={padL - 6} y={Y(g) + 4} textAnchor="end" fontSize="10" fill="#6b716c">{g.toFixed(1)}</text>
        </g>
      ))}
      <path d={`${path} L${X(points.at(-1)!.date)},${h - padB} L${X(points[0].date)},${h - padB} Z`} fill="#1c1f1d" fillOpacity="0.05" />
      <path d={path} fill="none" stroke="#1c1f1d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p) => <circle key={p.date} cx={X(p.date)} cy={Y(p.kg)} r="3.5" fill="#fff" stroke="#1c1f1d" strokeWidth="2" />)}
      <text x={padL} y={h - 6} fontSize="10" fill="#6b716c">{fmtDate(points[0].date)}</text>
      <text x={w - padR} y={h - 6} fontSize="10" fill="#6b716c" textAnchor="end">{fmtDate(points.at(-1)!.date)}</text>
    </svg>
  );
}

function AvgRow({ label, value, goal, unit, bar }: { label: string; value: number; goal: number; unit: string; bar: string }) {
  const pct = goal > 0 ? (value / goal) * 100 : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[15px]">
        <span>{label}</span>
        <span className="text-sm text-muted"><span className="num text-base text-ink">{r0(value)}</span> / {r0(goal)} {unit} ({r0(pct)}%)</span>
      </div>
      <div className="relative mt-1.5 h-1.5 rounded-full bg-line">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

export default function Month() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const { from, to, last } = monthBounds(ym.y, ym.m);
  const today = todayStr();

  const profile = useLiveQuery(async () => (await getProfile()) ?? null, []);
  const phases = useLiveQuery(() => db.phases.toArray(), []) ?? [];
  const meals = useLiveQuery(() => db.meals.where("date").between(from, to, true, true).toArray(), [from, to]) ?? [];
  const allWeights = useLiveQuery(() => db.weights.orderBy("date").toArray(), []) ?? [];
  const weights = allWeights.filter((w) => w.date >= from && w.date <= to);
  const [selected, setSelected] = useState<string | null>(null);

  const shift = (d: number) => setYm(({ y, m }) => {
    const n = new Date(y, m + d, 1);
    return { y: n.getFullYear(), m: n.getMonth() };
  });
  const label = cap(new Date(ym.y, ym.m, 1).toLocaleDateString("pt-PT", { month: "long" }));

  if (profile === undefined) return null;
  if (profile === null) return <p className="pt-16 text-center text-muted">Cria o teu perfil no ecrã Hoje para veres o resumo do mês.</p>;

  const byDay = new Map<string, Macros[]>();
  for (const m of meals) byDay.set(m.date, [...(byDay.get(m.date) ?? []), itemsTotal(m.items)]);
  const days = [...byDay.keys()].sort().map((date) => {
    const phase = phaseAt(phases, date)?.phase ?? "manter";
    const total = sumMacros(byDay.get(date)!);
    // Usa o peso que tinhas nesse dia (último registo até essa data)
    const kg = [...allWeights].reverse().find((w) => w.date <= date)?.kg ?? profile.weightKg;
    const goal = targets({ ...profile, weightKg: kg }, phase);
    return { date, phase, total, goal, kg, ...judgeDay(total, goal, phase) };
  });
  const dayMap = new Map(days.map((d) => [d.date, d]));

  const n = days.length;
  const avg = (x: Macros) => ({ kcal: x.kcal / n, protein: x.protein / n, carbs: x.carbs / n, fat: x.fat / n });
  const a = n ? avg(sumMacros(days.map((d) => d.total))) : null;
  const ag = n ? avg(sumMacros(days.map((d) => d.goal))) : null;
  const okDays = days.filter((d) => d.ok).length;
  // Hoje só conta para o total quando já cumpriu a meta
  const judged = days.filter((d) => d.ok || d.date !== today).length;

  const refDate = to < today ? to : today;
  const monthPhase = phaseAt(phases, refDate)?.phase ?? "manter";
  const phaseStart = phaseAt(phases, refDate)?.startDate;

  // Ritmo do peso
  let weekly: number | null = null;
  let verdict: { text: string; tone: "ok" | "warn" } | null = null;
  if (weights.length >= 2) {
    const first = weights[0], lastW = weights[weights.length - 1];
    const span = (new Date(lastW.date).getTime() - new Date(first.date).getTime()) / 86400000;
    if (span >= 6) {
      weekly = ((lastW.kg - first.kg) / first.kg) * 100 / (span / 7);
      const [lo, hi] = PHASE_WEEKLY_RATE[monthPhase];
      const range = `em ${PHASE_LABEL[monthPhase].toLowerCase()} o ideal é entre ${pct(lo)} e ${pct(hi)} por semana`;
      if (weekly < lo) verdict = { tone: "warn", text: monthPhase === "cut" ? `Estás a perder depressa demais (${range}). Sobe um pouco as calorias para proteger o músculo.` : `Abaixo do ritmo esperado (${range}). Considera subir as calorias.` };
      else if (weekly > hi) verdict = { tone: "warn", text: monthPhase === "bulk" ? `Estás a subir depressa demais (${range}). Baixa um pouco as calorias para ganhar menos gordura.` : `Acima do ritmo esperado (${range}). Considera baixar as calorias.` };
      else verdict = { tone: "ok", text: `Dentro do ritmo: ${range}.` };
    }
  }

  // Grelha do calendário (semana começa à segunda)
  const firstDow = (new Date(ym.y, ym.m, 1).getDay() + 6) % 7;
  const cells: (string | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: last }, (_, i) => `${ym.y}-${pad(ym.m + 1)}-${pad(i + 1)}`)];

  return (
    <div className="space-y-4">
      <ScreenTitle
        kicker={ym.y}
        right={
          <div className="flex gap-1.5">
            <button onClick={() => shift(-1)} aria-label="Mês anterior" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sheet">
              <IconChevron dir="left" width={18} height={18} />
            </button>
            <button onClick={() => shift(1)} aria-label="Mês seguinte" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-sheet">
              <IconChevron width={18} height={18} />
            </button>
          </div>
        }
      >
        {label}
      </ScreenTitle>

      <Sheet>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PhaseBadge phase={monthPhase} />
            {phaseStart && <span className="text-sm text-muted">desde {fmtDate(phaseStart)}</span>}
          </div>
          {n > 0 && <span className="text-sm text-muted"><b className="text-ink">{okDays}</b> de {judged} dias na meta</span>}
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i} className="pb-1 text-xs text-muted">{d}</span>)}
          {cells.map((c, i) => {
            if (!c) return <span key={i} />;
            const d = dayMap.get(c);
            const isToday = c === today;
            // Hoje ainda está a decorrer: só fica verde quando já cumpriu
            const cls = d
              ? d.ok || !isToday ? STATUS_STYLE[d.status].cell : "bg-sheet text-ink border-2 border-dashed border-line"
              : c > today ? "text-muted/40" : "bg-chalk text-muted";
            const isSel = selected === c;
            return (
              <button key={c} disabled={!d} onClick={() => setSelected(isSel ? null : c)}
                aria-label={d ? `${fmtDate(c)}: ${d.ok || !isToday ? STATUS_STYLE[d.status].label.toLowerCase() : "em curso"}` : fmtDate(c)}
                className={`grid aspect-square place-items-center rounded-xl text-sm font-semibold transition ${cls} ${isToday || isSel ? "ring-2 ring-ink ring-offset-2 ring-offset-sheet" : ""}`}>
                {Number(c.slice(8))}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-ok" />Na meta</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-carbs" />Quase</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-protein" />Fora da meta</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-chalk ring-1 ring-line" />Sem registo</span>
        </div>
        {selected && dayMap.get(selected) && (() => {
          const d = dayMap.get(selected)!;
          return (
            <div className="sheet-up mt-4 rounded-2xl bg-chalk p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{cap(fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" }))}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${!d.ok && selected === today ? "bg-muted text-white" : STATUS_STYLE[d.status].badge}`}>
                  {!d.ok && selected === today ? "Em curso" : STATUS_STYLE[d.status].label}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="num text-2xl leading-none">{r0(d.total.kcal)}<span className="text-sm font-medium text-muted"> / {d.goal.kcal}</span></p>
                  <p className="mt-1 text-xs text-muted">kcal</p>
                </div>
                <div>
                  <p className="num text-2xl leading-none">{r0(d.total.protein)}<span className="text-sm font-medium text-muted"> / {d.goal.protein} g</span></p>
                  <p className="mt-1 text-xs text-muted">proteína</p>
                </div>
              </div>
              {d.reasons.length > 0 && <p className="mt-3 text-sm">{cap(d.reasons.join(" e "))}.</p>}
              <p className="mt-2 text-xs text-muted">Metas de {PHASE_LABEL[d.phase].toLowerCase()} calculadas com {d.kg} kg.</p>
            </div>
          );
        })()}
      </Sheet>

      {a && ag && (
        <Sheet>
          <SectionTitle>Média por dia registado</SectionTitle>
          <div className="space-y-4">
            <AvgRow label="Calorias" value={a.kcal} goal={ag.kcal} unit="kcal" bar="bg-ink" />
            <AvgRow label={MACRO.protein.label} value={a.protein} goal={ag.protein} unit="g" bar={MACRO.protein.bar} />
            <AvgRow label={MACRO.carbs.label} value={a.carbs} goal={ag.carbs} unit="g" bar={MACRO.carbs.bar} />
            <AvgRow label={MACRO.fat.label} value={a.fat} goal={ag.fat} unit="g" bar={MACRO.fat.bar} />
          </div>
        </Sheet>
      )}

      <Sheet>
        <SectionTitle action={weekly !== null && (
          <span className={`num text-lg ${verdict?.tone === "ok" ? "text-ok" : "text-protein"}`}>
            {pct(weekly, 2)}<span className="ml-1 text-xs font-medium text-muted">/semana</span>
          </span>
        )}>
          Peso
        </SectionTitle>
        {weights.length >= 2 ? <WeightChart points={weights} /> : (
          <p className="text-[15px] text-muted">
            {weights.length === 1 ? `Tens 1 registo (${weights[0].kg} kg). ` : ""}
            Regista o peso no ecrã Hoje durante pelo menos uma semana para veres a evolução.
          </p>
        )}
        {weights.length >= 2 && (
          <p className="mt-1 text-sm text-muted">
            {weights[0].kg} kg → <b className="text-ink">{weights.at(-1)!.kg} kg</b> ({(weights.at(-1)!.kg - weights[0].kg >= 0 ? "+" : "")}{(weights.at(-1)!.kg - weights[0].kg).toFixed(1)} kg)
          </p>
        )}
        {verdict && <p className="mt-3 rounded-2xl bg-chalk p-3.5 text-[15px] leading-snug">{verdict.text}</p>}
        {weights.length >= 2 && !verdict && <p className="mt-3 text-sm text-muted">Precisa de registos com pelo menos uma semana de distância para medir o ritmo.</p>}
      </Sheet>
    </div>
  );
}
