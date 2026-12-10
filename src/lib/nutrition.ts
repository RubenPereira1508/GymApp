// Cálculos de metas nutricionais. Sem IA: fórmulas conhecidas e determinísticas.

export type Sex = "m" | "f";
export type Activity = "sedentario" | "leve" | "moderado" | "ativo" | "muito_ativo";
export type Phase = "bulk" | "manter" | "cut";

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
}

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const ACTIVITY_LABEL: Record<Activity, string> = {
  sedentario: "Sedentário (pouco ou nenhum treino)",
  leve: "Leve (1–3 treinos/semana)",
  moderado: "Moderado (3–5 treinos/semana)",
  ativo: "Ativo (6–7 treinos/semana)",
  muito_ativo: "Muito ativo (treino 2x/dia ou trabalho físico)",
};

const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentario: 1.2,
  leve: 1.375,
  moderado: 1.55,
  ativo: 1.725,
  muito_ativo: 1.9,
};

export const PHASE_LABEL: Record<Phase, string> = {
  bulk: "Bulk",
  manter: "Manter",
  cut: "Cut",
};

/** Ajuste calórico e proteína por fase. */
const PHASE_RULES: Record<Phase, { kcalFactor: number; proteinPerKg: number; fatPct: number }> = {
  bulk: { kcalFactor: 1.1, proteinPerKg: 1.8, fatPct: 0.25 },
  manter: { kcalFactor: 1.0, proteinPerKg: 1.8, fatPct: 0.28 },
  cut: { kcalFactor: 0.8, proteinPerKg: 2.2, fatPct: 0.25 },
};

/** Ritmo de variação de peso esperado por semana, em % do peso corporal. */
export const PHASE_WEEKLY_RATE: Record<Phase, [number, number]> = {
  bulk: [0.25, 0.5],
  manter: [-0.2, 0.2],
  cut: [-1.0, -0.5],
};

/** Metabolismo basal (Mifflin-St Jeor). */
export function bmr(p: Profile): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === "m" ? base + 5 : base - 161;
}

/** Gasto energético diário total. */
export function tdee(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTOR[p.activity];
}

export function bmi(p: Profile): number {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

export function bmiLabel(v: number): string {
  if (v < 18.5) return "abaixo do peso";
  if (v < 25) return "normal";
  if (v < 30) return "excesso de peso";
  return "obesidade";
}

export function targets(p: Profile, phase: Phase): Macros {
  const rules = PHASE_RULES[phase];
  const kcal = Math.round(tdee(p) * rules.kcalFactor);
  const protein = Math.round(p.weightKg * rules.proteinPerKg);
  const fat = Math.round(Math.max((kcal * rules.fatPct) / 9, p.weightKg * 0.6));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      protein: a.protein + b.protein,
      carbs: a.carbs + b.carbs,
      fat: a.fat + b.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** Frases curtas que comparam o total do dia com as metas da fase. */
export function analyzeDay(total: Macros, goal: Macros, phase: Phase): string[] {
  const out: string[] = [];
  const kcalPct = total.kcal / goal.kcal;
  const protPct = total.protein / goal.protein;

  if (total.kcal === 0) return ["Ainda não registaste refeições hoje."];

  if (phase === "cut") {
    if (kcalPct > 1.05) out.push(`Passaste ${Math.round(total.kcal - goal.kcal)} kcal da meta do cut.`);
    else if (kcalPct >= 0.85) out.push("Calorias dentro do défice planeado. Bom trabalho.");
    else out.push(`Faltam ${Math.round(goal.kcal - total.kcal)} kcal para a meta do dia.`);
  } else if (phase === "bulk") {
    if (kcalPct < 0.95) out.push(`Faltam ${Math.round(goal.kcal - total.kcal)} kcal para o excedente do bulk.`);
    else if (kcalPct <= 1.1) out.push("Excedente calórico no ponto certo.");
    else out.push(`Excedente acima do planeado (+${Math.round(total.kcal - goal.kcal)} kcal): mais risco de ganhar gordura.`);
  } else {
    if (Math.abs(kcalPct - 1) <= 0.07) out.push("Calorias em manutenção.");
    else if (kcalPct < 1) out.push(`Faltam ${Math.round(goal.kcal - total.kcal)} kcal para manutenção.`);
    else out.push(`Acima da manutenção em ${Math.round(total.kcal - goal.kcal)} kcal.`);
  }

  if (protPct < 0.9) out.push(`Proteína baixa: faltam ${Math.round(goal.protein - total.protein)} g.`);
  else out.push("Proteína em dia.");

  if (total.fat > goal.fat * 1.3) out.push("Gordura bem acima da meta.");
  return out;
}
