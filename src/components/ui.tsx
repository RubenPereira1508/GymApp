import type { ReactNode } from "react";
import type { Macros, Phase } from "@/lib/nutrition";

export const r0 = (n: number) => Math.round(n);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function fmtDate(d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-PT", opts);
}

/* ---------- Superfícies ---------- */

export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[22px] bg-sheet p-5 shadow-[0_1px_0_#e3e5df] ${className}`}>{children}</section>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="text-[17px] font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function ScreenTitle({ kicker, children, right }: { kicker?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        {kicker && <p className="text-sm text-muted">{kicker}</p>}
        <h1 className="text-[34px] leading-none font-extrabold tracking-tight" style={{ fontStretch: "88%" }}>{children}</h1>
      </div>
      {right}
    </header>
  );
}

/* ---------- Macros com as cores dos discos ---------- */

export const MACRO = {
  protein: { label: "Proteína", short: "P", bar: "bg-protein", text: "text-protein" },
  carbs: { label: "Hidratos", short: "H", bar: "bg-carbs", text: "text-[#a87900]" },
  fat: { label: "Gordura", short: "G", bar: "bg-fat", text: "text-fat" },
} as const;

type MacroKey = keyof typeof MACRO;

/** Linha de progresso: disco colorido + valor + barra. */
export function MacroRow({ k, value, goal }: { k: MacroKey; value: number; goal: number }) {
  const m = MACRO[k];
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  const left = goal - value;
  return (
    <div className="flex items-center gap-3">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${m.bar} text-xs font-bold text-white`}>
        <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between">
          <span className="text-[15px] font-medium">{m.label}</span>
          <span className="text-sm text-muted">
            <span className="num text-base text-ink">{r0(value)}</span> / {r0(goal)} g
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
          <div className={`h-full rounded-full ${m.bar} transition-[width] duration-700`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted">{left >= 0 ? `Faltam ${r0(left)} g` : `${r0(-left)} g acima`}</p>
      </div>
    </div>
  );
}

/** Etiquetas compactas de macros para listas. */
export function MacroTags({ m, className = "" }: { m: Macros; className?: string }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] ${className}`}>
      <span className="font-semibold text-ink">{r0(m.kcal)} kcal</span>
      <span className={MACRO.protein.text}>P {r0(m.protein)}</span>
      <span className={MACRO.carbs.text}>H {r0(m.carbs)}</span>
      <span className={MACRO.fat.text}>G {r0(m.fat)}</span>
    </span>
  );
}

/* ---------- Disco de calorias (peça principal) ---------- */

export function CaloriePlate({ eaten, goal, label }: { eaten: number; goal: number; label?: string }) {
  const size = 248, stroke = 26, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, eaten / goal) : 0;
  const over = eaten > goal;
  const left = goal - eaten;
  const ticks = Array.from({ length: 60 });
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        {/* face do disco */}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1c1f1d" strokeWidth={stroke} />
        {/* progresso */}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={over ? "#d8323c" : "#2e9a5b"} strokeWidth={stroke - 8} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }} />
        {/* marcas gravadas */}
        {ticks.map((_, i) => {
          const a = (i / ticks.length) * 2 * Math.PI;
          const r1 = r + stroke / 2 - 3, r2 = r1 - (i % 5 === 0 ? 5 : 2.5);
          return (
            <line key={i} x1={size / 2 + r1 * Math.cos(a)} y1={size / 2 + r1 * Math.sin(a)}
              x2={size / 2 + r2 * Math.cos(a)} y2={size / 2 + r2 * Math.sin(a)}
              stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1} />
          );
        })}
        {/* aro interior (o "hub") */}
        <circle cx={size / 2} cy={size / 2} r={r - stroke / 2 - 10} fill="none" stroke="#e3e5df" strokeWidth={1.5} />
      </svg>
      {label ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="num text-[44px] leading-none text-ink">{label}</span>
        </div>
      ) : (
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`num text-[64px] leading-none ${over ? "text-protein" : "text-ink"}`}>{r0(Math.abs(left))}</span>
        <span className="mt-1 text-sm text-muted">{over ? "kcal acima" : "kcal por comer"}</span>
        <span className="mt-2 rounded-full bg-chalk px-2.5 py-0.5 text-xs text-muted">
          {r0(eaten)} de {goal}
        </span>
      </div>
      )}
    </div>
  );
}

/* ---------- Controlos ---------- */

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-1 rounded-2xl bg-chalk p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`rounded-xl py-2.5 text-[15px] font-semibold transition-colors ${value === o.value ? "bg-ink text-white" : "text-muted"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full rounded-[14px] border border-line bg-sheet px-3.5 py-3 text-[16px] text-ink outline-none transition focus:border-ink";

export const btnPrimary =
  "flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-4 text-[16px] font-semibold text-white active:scale-[.98] transition disabled:opacity-40";

export const btnSecondary =
  "flex items-center justify-center gap-2 rounded-2xl border border-line bg-sheet px-4 py-3 text-[15px] font-semibold text-ink active:scale-[.98] transition";

export const PHASE_STYLE: Record<Phase, { label: string; dot: string }> = {
  bulk: { label: "Bulk", dot: "bg-fat" },
  manter: { label: "Manter", dot: "bg-muted" },
  cut: { label: "Cut", dot: "bg-protein" },
};

export function PhaseBadge({ phase, className = "" }: { phase: Phase; className?: string }) {
  const s = PHASE_STYLE[phase];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-3 py-1.5 text-[13px] font-semibold ${className}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
