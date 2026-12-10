// Base de dados local de alimentos comuns em Portugal.
// Valores aproximados por 100 g (cozinhados quando é assim que se comem), baseados em tabelas tipo INSA/USDA.

export type UnitKey = "un" | "cs" | "cc" | "fatia" | "lata" | "copo" | "prato" | "punhado" | "dose" | "quadrado" | "bola" | "pacote";

export interface Food {
  id: string;
  name: string;
  aliases: string[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Porção típica em gramas quando não se indica quantidade. */
  portion: number;
  /** Gramas por unidade de medida (ex.: 1 ovo = 55 g). */
  units?: Partial<Record<UnitKey, number>>;
}

type Row = [id: string, name: string, aliases: string[], kcal: number, p: number, c: number, f: number, portion: number, units?: Food["units"]];

const ROWS: Row[] = [
  // Carne
  ["frango", "Peito de frango grelhado", ["frango", "peito de frango", "galinha", "frango grelhado", "bife de frango"], 165, 31, 0, 3.6, 150, { un: 130 }],
  ["coxa-frango", "Coxa de frango", ["coxa de frango", "coxas", "perna de frango", "asa de frango"], 210, 26, 0, 11, 150, { un: 110 }],
  ["frango-assado", "Frango assado / churrasco", ["frango assado", "frango no churrasco", "frango de churrasco", "frango piri piri", "frango no forno"], 215, 27, 0, 12, 300, { un: 600 }],
  ["peru", "Peito de peru", ["peru", "peito de peru", "bife de peru"], 135, 29, 0, 1.5, 150, { un: 150 }],
  ["vaca", "Bife de vaca", ["bife", "vaca", "novilho", "carne de vaca", "bife de vaca", "vitela"], 220, 27, 0, 12, 150, { un: 150 }],
  ["picada", "Carne picada", ["carne picada", "picada", "almondega"], 250, 26, 0, 16, 150, { un: 30 }],
  ["hamburguer", "Hambúrguer (carne)", ["hamburguer", "hamburger"], 250, 20, 3, 17, 120, { un: 120 }],
  ["porco", "Lombo de porco", ["porco", "lombo", "febra", "carne de porco", "bifana"], 200, 28, 0, 9, 150, { un: 120 }],
  ["costeleta", "Costeleta de porco", ["costeleta"], 240, 25, 0, 15, 150, { un: 150 }],
  ["entrecosto", "Entrecosto", ["entrecosto", "costela"], 290, 24, 0, 21, 200],
  ["bacon", "Bacon", ["bacon"], 540, 37, 1.4, 42, 20, { fatia: 10 }],
  ["fiambre", "Fiambre", ["fiambre"], 110, 18, 1.5, 3.5, 30, { fatia: 15 }],
  ["presunto", "Presunto", ["presunto"], 250, 30, 0, 14, 30, { fatia: 15 }],
  ["chourico", "Chouriço", ["chourico", "salpicao"], 450, 24, 2, 38, 30, { fatia: 5 }],
  ["salsicha", "Salsicha", ["salsicha"], 270, 12, 2, 24, 90, { un: 45 }],
  ["nuggets", "Nuggets de frango", ["nugget", "nuggets"], 290, 15, 17, 18, 120, { un: 18 }],
  // Peixe e marisco
  ["atum", "Atum ao natural", ["atum", "atum ao natural", "lata de atum"], 116, 26, 0, 1, 80, { lata: 80 }],
  ["atum-azeite", "Atum em azeite (escorrido)", ["atum em azeite", "atum em oleo"], 190, 26, 0, 9, 80, { lata: 80 }],
  ["salmao", "Salmão", ["salmao"], 208, 20, 0, 13, 150, { un: 150 }],
  ["bacalhau", "Bacalhau cozido", ["bacalhau"], 105, 23, 0, 1, 150, { un: 150 }],
  ["pescada", "Pescada", ["pescada", "peixe branco", "peixe"], 90, 19, 0, 1.3, 150, { un: 150 }],
  ["dourada", "Dourada", ["dourada", "robalo"], 120, 20, 0, 4.5, 150, { un: 150 }],
  ["sardinha", "Sardinha assada", ["sardinha"], 200, 24, 0, 11, 150, { un: 50 }],
  ["polvo", "Polvo", ["polvo"], 82, 15, 2, 1, 200],
  ["camarao", "Camarão", ["camarao", "gamba"], 99, 24, 0.2, 0.3, 120],
  ["lula", "Lulas", ["lula", "choco"], 92, 16, 3, 1.4, 150],
  ["sushi", "Sushi", ["sushi", "sashimi", "maki"], 150, 6, 28, 1.5, 240, { un: 30 }],
  // Ovos e proteína
  ["ovo", "Ovo", ["ovo", "ovo cozido", "ovo estrelado", "ovo mexido"], 143, 13, 0.7, 9.5, 55, { un: 55 }],
  ["clara", "Clara de ovo", ["clara", "clara de ovo"], 52, 11, 0.7, 0.2, 99, { un: 33 }],
  ["omelete", "Omelete", ["omelete", "omeleta"], 154, 11, 1, 12, 120, { un: 120 }],
  ["whey", "Whey (proteína em pó)", ["whey", "proteina em po", "proteina", "batido de proteina", "shake", "scoop"], 380, 78, 7, 5, 30, { dose: 30, un: 30, cs: 10 }],
  ["tofu", "Tofu", ["tofu"], 145, 15, 3, 9, 120],
  // Laticínios
  ["leite", "Leite meio-gordo", ["leite", "leite meio gordo"], 47, 3.3, 4.8, 1.6, 250, { copo: 250 }],
  ["leite-magro", "Leite magro", ["leite magro", "leite desnatado"], 35, 3.4, 5, 0.1, 250, { copo: 250 }],
  ["leite-gordo", "Leite gordo", ["leite gordo", "leite inteiro"], 64, 3.2, 4.7, 3.6, 250, { copo: 250 }],
  ["bebida-aveia", "Bebida de aveia", ["bebida de aveia", "leite de aveia"], 45, 1, 7, 1.5, 250, { copo: 250 }],
  ["iogurte", "Iogurte natural", ["iogurte", "iogurte natural"], 60, 4, 5, 3, 125, { un: 125 }],
  ["iogurte-grego", "Iogurte grego", ["iogurte grego"], 130, 4, 5, 10, 120, { un: 120 }],
  ["skyr", "Skyr / iogurte proteico", ["skyr", "iogurte proteico", "iogurte pro", "iogurte de proteina"], 63, 10, 4, 0.2, 150, { un: 150 }],
  ["queijo", "Queijo flamengo", ["queijo", "queijo flamengo", "queijo em fatia"], 350, 26, 0, 27, 20, { fatia: 20 }],
  ["queijo-fresco", "Queijo fresco", ["queijo fresco"], 160, 11, 3, 12, 60, { un: 60, fatia: 30 }],
  ["requeijao", "Requeijão", ["requeijao"], 150, 9, 3, 11, 80],
  ["cottage", "Queijo cottage", ["cottage", "queijo cottage"], 98, 11, 3.4, 4.3, 100, { cs: 30 }],
  ["mozzarella", "Mozzarella", ["mozzarella", "mozarela"], 280, 22, 2, 21, 60],
  ["parmesao", "Parmesão", ["parmesao", "queijo ralado"], 400, 35, 3, 28, 10, { cs: 5 }],
  ["manteiga", "Manteiga", ["manteiga", "margarina"], 740, 0.7, 0.6, 82, 10, { cc: 5, cs: 12 }],
  ["natas", "Natas", ["natas", "nata"], 300, 2, 3, 30, 50, { cs: 15 }],
  // Hidratos
  ["arroz", "Arroz branco cozido", ["arroz", "arroz branco", "arroz cozido"], 130, 2.7, 28, 0.3, 180, { prato: 250, cs: 25 }],
  ["arroz-integral", "Arroz integral cozido", ["arroz integral"], 112, 2.6, 23, 0.9, 180, { prato: 250, cs: 25 }],
  ["massa", "Massa cozida", ["massa", "esparguete", "macarrao", "penne", "fusilli", "tagliatelle"], 158, 5.8, 31, 0.9, 200, { prato: 280 }],
  ["massa-integral", "Massa integral cozida", ["massa integral"], 150, 6, 29, 1, 200, { prato: 280 }],
  ["batata", "Batata cozida", ["batata", "batata cozida", "batata assada", "batata a murro"], 87, 1.9, 20, 0.1, 200, { un: 150 }],
  ["batata-frita", "Batata frita", ["batata frita", "frita", "fritas"], 312, 3.4, 41, 15, 150, { pacote: 110 }],
  ["batata-doce", "Batata-doce", ["batata doce"], 90, 2, 21, 0.1, 200, { un: 200 }],
  ["pure", "Puré de batata", ["pure", "pure de batata"], 100, 2, 15, 4, 200],
  ["pao", "Pão (carcaça)", ["pao", "carcaca", "papo seco", "pao de trigo", "bola de pao"], 270, 9, 52, 3, 60, { un: 60, fatia: 30 }],
  ["pao-forma", "Pão de forma", ["pao de forma"], 260, 8, 48, 4, 60, { fatia: 30, un: 30 }],
  ["pao-integral", "Pão integral", ["pao integral", "pao escuro", "pao de centeio", "pao de mistura"], 250, 10, 43, 4, 70, { fatia: 35, un: 70 }],
  ["broa", "Broa de milho", ["broa"], 230, 5, 48, 2, 80, { fatia: 50 }],
  ["torrada", "Torrada", ["torrada", "tosta"], 290, 9, 54, 4, 40, { un: 40, fatia: 40 }],
  ["tosta-mista", "Tosta mista", ["tosta mista", "sande mista", "sanduiche mista"], 280, 14, 26, 13, 150, { un: 150 }],
  ["wrap", "Tortilha / wrap", ["wrap", "tortilha", "tortilla"], 300, 8, 50, 7, 60, { un: 60 }],
  ["aveia", "Flocos de aveia", ["aveia", "flocos de aveia", "papas de aveia"], 380, 13, 60, 7, 50, { cs: 10, prato: 50 }],
  ["cereais", "Cereais de pequeno-almoço", ["cereal", "cereais", "corn flakes", "chocapic"], 380, 7, 84, 2, 40, { prato: 40 }],
  ["granola", "Granola", ["granola", "muesli"], 450, 10, 64, 18, 45, { cs: 12 }],
  ["feijao", "Feijão cozido", ["feijao", "feijao preto", "feijao encarnado"], 120, 8, 21, 0.5, 150, { cs: 25, prato: 250 }],
  ["grao", "Grão-de-bico cozido", ["grao", "grao de bico", "hummus"], 165, 9, 27, 2.6, 150, { cs: 25 }],
  ["lentilhas", "Lentilhas cozidas", ["lentilha"], 116, 9, 20, 0.4, 150, { cs: 25 }],
  ["ervilhas", "Ervilhas", ["ervilha"], 81, 5, 14, 0.4, 100, { cs: 20 }],
  ["quinoa", "Quinoa cozida", ["quinoa"], 120, 4.4, 21, 1.9, 150],
  ["cuscuz", "Cuscuz cozido", ["cuscuz", "couscous"], 112, 3.8, 23, 0.2, 150],
  ["milho", "Milho doce", ["milho"], 96, 3.4, 21, 1.5, 80, { lata: 140, cs: 20 }],
  ["bolacha", "Bolachas", ["bolacha", "biscoito", "bolacha digestiva"], 450, 7, 70, 15, 30, { un: 8, pacote: 30 }],
  ["bolacha-maria", "Bolacha Maria", ["bolacha maria", "maria"], 430, 7, 77, 10, 30, { un: 6 }],
  ["tostas", "Tostas (pão torrado embalado)", ["tostas", "crackers", "bolacha de arroz"], 400, 11, 75, 6, 24, { un: 8 }],
  ["panquecas", "Panquecas", ["panqueca", "crepe"], 230, 6, 28, 10, 100, { un: 50 }],
  // Fruta
  ["banana", "Banana", ["banana"], 89, 1.1, 23, 0.3, 120, { un: 120 }],
  ["maca", "Maçã", ["maca"], 52, 0.3, 14, 0.2, 180, { un: 180 }],
  ["pera", "Pera", ["pera"], 57, 0.4, 15, 0.1, 170, { un: 170 }],
  ["laranja", "Laranja", ["laranja", "tangerina", "clementina"], 47, 0.9, 12, 0.1, 160, { un: 160 }],
  ["morango", "Morangos", ["morango"], 32, 0.7, 7.7, 0.3, 150, { un: 12, punhado: 80 }],
  ["uvas", "Uvas", ["uva"], 69, 0.7, 18, 0.2, 120, { punhado: 80 }],
  ["kiwi", "Kiwi", ["kiwi"], 61, 1.1, 15, 0.5, 75, { un: 75 }],
  ["ananas", "Ananás", ["ananas", "abacaxi"], 50, 0.5, 13, 0.1, 150, { fatia: 80 }],
  ["melancia", "Melancia", ["melancia"], 30, 0.6, 7.6, 0.2, 300, { fatia: 300 }],
  ["melao", "Melão", ["melao", "meloa"], 34, 0.8, 8, 0.2, 200, { fatia: 200 }],
  ["manga", "Manga", ["manga"], 60, 0.8, 15, 0.4, 200, { un: 200 }],
  ["mirtilos", "Mirtilos / frutos vermelhos", ["mirtilo", "frutos vermelhos", "framboesa", "amora"], 57, 0.7, 14, 0.3, 100, { punhado: 60 }],
  ["abacate", "Abacate", ["abacate"], 160, 2, 9, 15, 75, { un: 150 }],
  ["fruta", "Peça de fruta", ["fruta", "peca de fruta"], 55, 0.6, 14, 0.2, 150, { un: 150 }],
  // Legumes
  ["salada", "Salada (alface, tomate…)", ["salada", "alface", "rucula", "salada verde", "salada mista"], 17, 1.1, 3, 0.2, 100, { prato: 120 }],
  ["tomate", "Tomate", ["tomate"], 18, 0.9, 3.9, 0.2, 120, { un: 120 }],
  ["brocolos", "Brócolos", ["brocolo"], 35, 2.4, 7, 0.4, 100],
  ["cenoura", "Cenoura", ["cenoura"], 41, 0.9, 10, 0.2, 70, { un: 70 }],
  ["legumes", "Legumes cozidos", ["legume", "legumes cozidos", "legumes salteados", "vegetais", "jardineira"], 50, 2.5, 9, 0.4, 150, { prato: 200 }],
  ["espinafres", "Espinafres", ["espinafre", "grelos", "couve"], 25, 2.9, 3.6, 0.4, 100],
  ["cogumelos", "Cogumelos", ["cogumelo"], 22, 3.1, 3.3, 0.3, 100],
  ["sopa", "Sopa de legumes", ["sopa", "creme de legumes", "caldo verde"], 40, 1.5, 6, 1.2, 300, { prato: 300, copo: 250 }],
  ["feijao-verde", "Feijão-verde", ["feijao verde"], 31, 1.8, 7, 0.1, 100],
  ["courgette", "Curgete / pepino", ["courgette", "curgete", "pepino", "beringela"], 17, 1.2, 3.1, 0.3, 100],
  ["cebola", "Cebola", ["cebola"], 40, 1.1, 9, 0.1, 50, { un: 110 }],
  // Gorduras e frutos secos
  ["azeite", "Azeite", ["azeite", "oleo", "fio de azeite"], 884, 0, 0, 100, 10, { cs: 13, cc: 4.5 }],
  ["amendoim", "Amendoins", ["amendoim"], 567, 26, 16, 49, 30, { punhado: 30 }],
  ["manteiga-amendoim", "Manteiga de amendoim", ["manteiga de amendoim", "pasta de amendoim"], 590, 25, 20, 50, 16, { cs: 16, cc: 7 }],
  ["amendoas", "Amêndoas", ["amendoa"], 579, 21, 22, 50, 30, { punhado: 30, un: 1.2 }],
  ["nozes", "Nozes", ["noz", "nozes"], 654, 15, 14, 65, 30, { punhado: 30, un: 5 }],
  ["cajus", "Cajus", ["caju", "frutos secos", "mix de frutos secos"], 553, 18, 30, 44, 30, { punhado: 30 }],
  ["chocolate", "Chocolate de leite", ["chocolate", "chocolate de leite", "kitkat", "twix", "snickers"], 545, 5, 60, 31, 20, { quadrado: 6, un: 45 }],
  ["chocolate-negro", "Chocolate negro", ["chocolate negro", "chocolate preto"], 600, 8, 46, 43, 20, { quadrado: 6 }],
  // Bebidas e extras
  ["cafe", "Café", ["cafe", "expresso", "bica", "cimbalino"], 2, 0.1, 0, 0, 50, { un: 50, copo: 50 }],
  ["galao", "Galão / café com leite", ["galao", "meia de leite", "cafe com leite", "cappuccino", "latte"], 45, 3, 4.5, 1.5, 250, { un: 250, copo: 250 }],
  ["acucar", "Açúcar", ["acucar", "pacote de acucar"], 400, 0, 100, 0, 6, { cc: 5, cs: 12, pacote: 6 }],
  ["mel", "Mel", ["mel"], 304, 0.3, 82, 0, 20, { cs: 20, cc: 7 }],
  ["compota", "Compota", ["compota", "geleia", "doce de fruta"], 250, 0.4, 62, 0.1, 15, { cs: 15, cc: 7 }],
  ["sumo", "Sumo de laranja", ["sumo", "sumo de laranja", "sumo natural"], 45, 0.7, 10, 0.2, 250, { copo: 250 }],
  ["refrigerante", "Refrigerante", ["refrigerante", "coca cola", "cola", "ice tea", "fanta", "sumol", "7up"], 42, 0, 10.6, 0, 330, { lata: 330, copo: 250 }],
  ["refrigerante-zero", "Refrigerante zero", ["zero", "coca cola zero", "light", "diet"], 1, 0, 0, 0, 330, { lata: 330, copo: 250 }],
  ["cerveja", "Cerveja", ["cerveja", "imperial", "fino", "mini"], 43, 0.5, 3.6, 0, 330, { lata: 330, copo: 200, un: 330 }],
  ["vinho", "Vinho", ["vinho", "vinho tinto", "vinho branco"], 85, 0.1, 2.6, 0, 150, { copo: 150 }],
  ["maionese", "Maionese", ["maionese"], 680, 1, 1, 75, 15, { cs: 15, cc: 5, pacote: 12 }],
  ["ketchup", "Ketchup", ["ketchup"], 112, 1.2, 26, 0.1, 15, { cs: 15, pacote: 12 }],
  // Pratos e snacks
  ["bitoque", "Bitoque", ["bitoque"], 170, 10, 14, 8, 550, { un: 550, prato: 550 }],
  ["bolonhesa", "Esparguete à bolonhesa", ["bolonhesa", "esparguete a bolonhesa", "esparguete bolonhesa", "massa a bolonhesa", "massa bolonhesa"], 150, 8, 19, 5, 350, { prato: 350 }],
  ["lasanha", "Lasanha", ["lasanha"], 165, 9, 14, 8, 350, { prato: 350, fatia: 300 }],
  ["arroz-pato", "Arroz de pato", ["arroz de pato"], 190, 9, 22, 7, 350, { prato: 350 }],
  ["arroz-frango", "Arroz de frango", ["arroz de frango", "arroz de galinha", "canja"], 150, 9, 18, 4.5, 350, { prato: 350 }],
  ["arroz-doce", "Arroz doce", ["arroz doce"], 160, 3.5, 29, 3.5, 150, { prato: 150 }],
  ["bacalhau-bras", "Bacalhau à Brás", ["bacalhau a bras", "bacalhau bras"], 180, 10, 10, 11, 350, { prato: 350 }],
  ["bacalhau-natas", "Bacalhau com natas", ["bacalhau com natas"], 190, 10, 12, 11, 350, { prato: 350 }],
  ["cozido", "Cozido à portuguesa", ["cozido", "cozido a portuguesa"], 200, 14, 9, 12, 500, { prato: 500 }],
  ["feijoada", "Feijoada", ["feijoada"], 150, 9, 10, 8, 350, { prato: 350 }],
  ["caril", "Caril de frango", ["caril", "caril de frango", "curry"], 140, 10, 8, 8, 350, { prato: 350 }],
  ["empadao", "Empadão", ["empadao", "empadao de carne", "empadao de atum"], 160, 8, 14, 8, 350, { prato: 350 }],
  ["prego", "Prego no pão", ["prego", "prego no pao"], 250, 14, 24, 11, 180, { un: 180 }],
  ["sandes", "Sandes / sanduíche", ["sandes", "sanduiche", "sandwich", "sande"], 250, 12, 28, 9, 150, { un: 150 }],
  ["rissol", "Rissol / croquete", ["rissol", "croquete", "pastel de bacalhau", "bolinho de bacalhau", "chamuca"], 280, 9, 22, 17, 80, { un: 40 }],
  ["bola-berlim", "Bola de Berlim", ["bola de berlim", "donut"], 350, 6, 45, 16, 90, { un: 90 }],
  ["pizza", "Pizza", ["pizza"], 266, 11, 33, 10, 330, { fatia: 110 }],
  ["francesinha", "Francesinha", ["francesinha"], 230, 13, 15, 13, 600, { un: 600 }],
  ["bolo", "Bolo", ["bolo", "fatia de bolo", "queque", "muffin"], 380, 5, 52, 17, 80, { fatia: 80, un: 80 }],
  ["pastel-nata", "Pastel de nata", ["pastel de nata"], 365, 5, 40, 20, 60, { un: 60 }],
  ["croissant", "Croissant", ["croissant", "croissant misto"], 406, 8, 46, 21, 60, { un: 60 }],
  ["gelado", "Gelado", ["gelado"], 210, 3.5, 24, 11, 120, { bola: 60 }],
  ["chips", "Batatas fritas de pacote", ["chips", "batata frita de pacote", "pringles"], 536, 7, 53, 34, 45, { pacote: 45 }],
  ["barra-proteina", "Barra de proteína", ["barra de proteina", "barra proteica"], 360, 33, 35, 12, 60, { un: 60 }],
  ["barra-cereais", "Barra de cereais", ["barra de cereais", "barrita"], 400, 6, 70, 11, 25, { un: 25 }],
];

const UNIT_DEFAULTS: Record<UnitKey, number> = {
  un: 0, cs: 15, cc: 5, fatia: 30, lata: 330, copo: 250, prato: 300, punhado: 30, dose: 30, quadrado: 6, bola: 60, pacote: 40,
};

export const FOODS: Food[] = ROWS.map(([id, name, aliases, kcal, protein, carbs, fat, portion, units]) => ({
  id, name, aliases, kcal, protein, carbs, fat, portion, units,
}));

export function gramsFor(food: Food, unit: UnitKey, count: number): number {
  const per = food.units?.[unit] ?? (unit === "un" ? food.portion : UNIT_DEFAULTS[unit]);
  return per * count;
}

export function macrosFor(food: Food, grams: number) {
  const f = grams / 100;
  return { kcal: food.kcal * f, protein: food.protein * f, carbs: food.carbs * f, fat: food.fat * f };
}
