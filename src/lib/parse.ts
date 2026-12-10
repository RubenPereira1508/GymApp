// Lê uma descrição livre ("200 g frango, arroz, 2 ovos e uma banana") e converte em alimentos com gramas.
import { type Food, FOODS, gramsFor, type UnitKey } from "./foods";

export interface ParsedItem {
  food: Food;
  grams: number;
  text: string;
}

export interface ParseResult {
  items: ParsedItem[];
  unmatched: string[];
}

/** minúsculas, sem acentos, sem pontuação estranha */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[-_/]/g, " ")
    .replace(/[^a-z0-9.,%\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Plural → singular, aplicado igual ao texto e aos nomes da base de dados. */
function singularWord(w: string): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.endsWith("oes") || w.endsWith("aes")) return w.slice(0, -3) + "ao";
  if (w.endsWith("ns")) return w.slice(0, -2) + "m";
  if (/[aeo]is$/.test(w)) return w.slice(0, -2) + "l"; // imperiais → imperial
  if (/[rzl]es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

const singular = (s: string) => s.split(" ").map(singularWord).join(" ");

// Índice de nomes: alias normalizado e no singular → alimento
const INDEX: { key: string; food: Food }[] = FOODS.flatMap((food) =>
  [...food.aliases, food.name].map((a) => ({ key: singular(normalize(a)), food })),
).sort((a, b) => b.key.length - a.key.length);

const NUMBER_WORDS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  meio: 0.5, meia: 0.5, duzia: 12,
};

const UNIT_PATTERNS: [RegExp, UnitKey][] = [
  [/\bcolher(?:es)? de (?:cha|cafe|sobremesa)\b/, "cc"],
  [/\bcolher(?:es)?(?: de sopa)?\b/, "cs"],
  [/\bfatias?\b/, "fatia"],
  [/\blatas?\b/, "lata"],
  [/\b(?:copos?|chavenas?|canecas?)\b/, "copo"],
  [/\b(?:pratos?|tacas?|tigelas?|conchas?)\b/, "prato"],
  [/\bpunhados?\b/, "punhado"],
  [/\b(?:scoops?|doses?|medidas?)\b/, "dose"],
  [/\b(?:quadrados?|quadradinhos?)\b/, "quadrado"],
  [/\bbolas?\b/, "bola"],
  [/\b(?:pacotes?|saquetas?)\b/, "pacote"],
  [/\b(?:unidades?|un|pecas?|pedacos?)\b/, "un"],
];

const SPLIT = /\s*(?:,|;|\+|\n|\be\b|\bcom\b|\bmais\b)\s*/;

function findMatch(text: string) {
  const t = ` ${singular(text)} `;
  return INDEX.find(({ key }) => t.includes(` ${key} `));
}

function parseSegment(raw: string): ParsedItem | null | "unmatched" {
  let s = normalize(raw);
  if (!s) return null;

  // Gramas ou ml explícitos: "200g", "200 g de", "0,5 kg", "250ml"
  let grams: number | null = null;
  const mass = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|quilos?|g|gr|grs|gramas?|ml|cl|l|litros?)\b/);
  if (mass) {
    const v = parseFloat(mass[1].replace(",", "."));
    const u = mass[2];
    grams = u === "kg" || u.startsWith("quilo") || u === "l" || u.startsWith("litro") ? v * 1000 : u === "cl" ? v * 10 : v;
    s = s.replace(mass[0], " ");
  }

  // Quantidade: "2 ovos", "uma banana", "meio abacate", "x2"
  let count = 1;
  const num = s.match(/(?:^|\s)(\d+(?:[.,]\d+)?)(?=\s|$)|\bx\s?(\d+)\b/);
  if (num) {
    count = parseFloat((num[1] ?? num[2]).replace(",", "."));
    s = s.replace(num[0], " ");
  } else {
    const word = s.split(" ")[0];
    // "meia de leite" é um nome, não meia porção
    const partOfName = findMatch(s)?.key.startsWith(word + " ");
    if (word in NUMBER_WORDS && !partOfName) count = NUMBER_WORDS[word];
  }

  let unit: UnitKey = "un";
  for (const [re, key] of UNIT_PATTERNS) {
    if (re.test(s)) {
      unit = key;
      s = s.replace(re, " ");
      break;
    }
  }

  const food = findMatch(s.replace(/\s+/g, " ").trim())?.food;
  if (!food) return "unmatched";

  if (grams === null) grams = gramsFor(food, unit, count);
  return { food, grams: Math.round(grams), text: raw.trim() };
}

export function parseMeal(text: string): ParseResult {
  const items: ParsedItem[] = [];
  const unmatched: string[] = [];
  for (const seg of text.split(SPLIT)) {
    const r = parseSegment(seg);
    if (r === "unmatched") {
      if (seg.trim().length > 1) unmatched.push(seg.trim());
    } else if (r) items.push(r);
  }
  return { items, unmatched };
}

/** Pesquisa para juntar alimentos à mão. */
export function searchFoods(q: string, limit = 8): Food[] {
  const n = singular(normalize(q));
  if (n.length < 2) return [];
  const seen = new Set<string>();
  const out: Food[] = [];
  for (const { key, food } of [...INDEX].sort((a, b) => a.key.length - b.key.length)) {
    if (!seen.has(food.id) && key.split(" ").some((w) => w.startsWith(n) || key.startsWith(n))) {
      seen.add(food.id);
      out.push(food);
    }
    if (out.length >= limit) break;
  }
  return out;
}
