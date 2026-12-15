// Dados do jogo: hotéis, peças, níveis, pets, patrocínios.

export const SLOTS = [
  { id: "motor", name: "Motor", stat: "Torque", icon: "motor" },
  { id: "cable", name: "Cabo", stat: "Carga", icon: "cable" },
  { id: "cabin", name: "Cabine", stat: "Lugares", icon: "cabin" },
  { id: "counter", name: "Contrapeso", stat: "Alívio", icon: "counter" },
  { id: "brake", name: "Freio", stat: "Segurança", icon: "brake" },
  { id: "door", name: "Porta", stat: "Velocidade", icon: "door" },
];

export const PARTS = {
  motor: [
    { name: "Ferro-velho", price: 0, torque: 8, note: "Faz barulho, mas gira." },
    { name: "Bomba dupla", price: 42, torque: 14, note: "O padrão da oficina." },
    { name: "Turbo 13", price: 92, torque: 22, note: "Canta alto. Puxa tudo." },
  ],
  cable: [
    { name: "Fio de varal", price: 0, strength: 10, note: "Já segurou roupa. Quase." },
    { name: "Trançado", price: 38, strength: 18, note: "Aprovado pelo síndico." },
    { name: "Aço naval", price: 84, strength: 28, note: "Nunca viu um naufrágio." },
  ],
  cabin: [
    { name: "Lata 1.0", price: 0, cap: 3, weight: 70, note: "Aperta, mas leva." },
    { name: "Conforto", price: 32, cap: 6, weight: 95, note: "Espelho e tudo." },
    { name: "Panorâmica", price: 76, cap: 10, weight: 125, note: "Vista pro mar." },
  ],
  counter: [
    { name: "Tijolo", price: 0, relief: 15, note: "Peso é peso." },
    { name: "Concreto", price: 26, relief: 45, note: "Equilibra o serviço." },
    { name: "Calibrado", price: 62, relief: 80, note: "Fino no grama." },
  ],
  brake: [
    { name: "Corda", price: 0, safety: 6, note: "Puxa com fé." },
    { name: "Tambor", price: 32, safety: 13, note: "Para sem drama." },
    { name: "ABS 13", price: 70, safety: 22, note: "Parada de manteiga." },
  ],
  door: [
    { name: "Manual", price: 0, speed: 4, note: "Empurra com o ombro." },
    { name: "Automática", price: 28, speed: 9, note: "Abre sozinha, educada." },
    { name: "Rápida", price: 60, speed: 15, note: "Nem viu, já abriu." },
  ],
};

export const PETS = [
  { id: "parafuso", name: "Parafuso", kind: "dog", desc: "Avisa peça fraca. +8% de torque.", unlock: 0, power: "torque" },
  { id: "voltinha", name: "Voltinha", kind: "cat", desc: "Um rewind grátis por fase.", unlock: 10, power: "rewind" },
  { id: "graxa", name: "Graxa", kind: "rat", desc: "Peças 8% mais baratas.", unlock: 25, power: "discount" },
  { id: "bit", name: "Bit", kind: "drone", desc: "Mostra o peso exato da carga.", unlock: 45, power: "weight" },
  { id: "tonninha", name: "Tonninha", kind: "fish", desc: "+1 lugar na cabine.", unlock: 70, power: "seat" },
];

export const HOTELS = [
  {
    id: "aurora", name: "Hotel Aurora", tag: "Praia, madeira clara e hóspede apressado.",
    pal: 0, manager: "Dona Célia", line: "O hóspede não pode esperar nem um minuto.",
    sponsor: { brand: "Cabo Forte™", slot: "cable", variant: 1, note: "Cabo patrocinado: sai de graça." },
    pet: "voltinha", floors: 5,
    levels: ["Primeiro Turno", "Hóspede Apressado", "Café da Manhã", "Andar dos Fundos", "Suíte Presidencial"],
  },
  {
    id: "mirante", name: "Hotel Mirante", tag: "Montanha, lareira e elevador panorâmico.",
    pal: 1, manager: "Seu Nivaldo", line: "Aqui o elevador gela. A culpa não é minha.",
    sponsor: { brand: "VidroSeg", slot: "cabin", variant: 1, note: "Cabine patrocinada: vidro reforçado." },
    pet: "graxa", floors: 6,
    levels: ["Ar Fino", "Lareira Acesa", "Nevasca", "Esquiador", "Cume"],
  },
  {
    id: "relicario", name: "Hotel Relicário", tag: "Mansão antiga, gaiola e poeira.",
    pal: 2, manager: "Baronesa Válvula", line: "Esse elevador tem noventa anos. Respeite.",
    sponsor: { brand: "TurboFreio", slot: "brake", variant: 1, note: "Freio patrocinado: para no capricho." },
    pet: "bit", floors: 7,
    levels: ["Relíquia", "Porão", "Retrato Antigo", "Baile", "Cofre"],
  },
  {
    id: "neon", name: "Hotel Neon", tag: "Cidade, luz roxa e elevador expresso.",
    pal: 3, manager: "Zig", line: "Sobe rápido, desce mais rápido ainda.",
    sponsor: { brand: "ElevaLub", slot: "motor", variant: 1, note: "Motor patrocinado: não esquenta." },
    pet: "tonninha", floors: 8,
    levels: ["Check-in", "Festa no 12", "Cobertura", "Madrugada", "Cassino"],
  },
  {
    id: "jardim", name: "Hotel Jardim", tag: "Estufa, cipó e elevador de carga.",
    pal: 4, manager: "Íris", line: "Cuidado com as plantas. Elas moram aqui.",
    sponsor: { brand: "Caixa Pesada S.A.", slot: "counter", variant: 1, note: "Contrapeso patrocinado: pesado e honesto." },
    pet: "parafuso", floors: 9,
    levels: ["Estufa", "Regador", "Cipó", "Orquídea", "Cúpula"],
  },
  {
    id: "ceu", name: "Hotel Céu", tag: "Arranha-céu, vento e o Elevador 13.",
    pal: 2, manager: "Dr. Aço", line: "Bem-vindo ao último andar. Ele range.",
    sponsor: { brand: "PortaJá", slot: "door", variant: 1, note: "Porta patrocinada: abre na hora." },
    pet: "voltinha", floors: 12,
    levels: ["Andar 13", "Vento", "Torre", "Último Andar", "Elevador 13"],
  },
];

export const UPGRADES = [
  { id: "budget", name: "Kit de orçamento", desc: "+12 de verba em todas as fases.", max: 3, cost: [180, 340, 620], icon: "coin" },
  { id: "discount", name: "Ferramentas finas", desc: "-5% no preço das peças.", max: 2, cost: [240, 480], icon: "gear" },
  { id: "food", name: "Petisco caseiro", desc: "Alimenta o pet e dá +1 XP.", max: 99, cost: [40], icon: "paw" },
  { id: "skin_mint", name: "Cabine menta", desc: "Pinta a cabine de verde-menta.", max: 1, cost: [120], icon: "cabin" },
  { id: "skin_coral", name: "Cabine coral", desc: "Pinta a cabine de coral.", max: 1, cost: [150], icon: "cabin" },
];

// custo/estatística efetiva
export function partStat(slot, v, mods = {}) {
  if (slot === "motor") return v.torque;
  if (slot === "cable") return v.strength;
  if (slot === "cabin") return v.cap;
  if (slot === "counter") return v.relief;
  if (slot === "brake") return v.safety;
  return v.speed;
}

export function buildLevels() {
  const out = [];
  HOTELS.forEach((h, hi) => {
    h.levels.forEach((name, li) => {
      const floors = h.floors + li;
      const people = Math.min(10, 2 + hi + li * 2);
      const req = {
        floors,
        people,
        motor: people * 45 + 120,
        cable: people * 45 + 140,
        brake: floors * 1.1,
        door: 4 + people * 0.5,
      };
      out.push({
        key: `${hi}-${li}`, hotel: hi, idx: li, name, ...req,
        sponsor: h.sponsor,
      });
    });
  });
  return out;
}

export const LEVELS = buildLevels();

// custo de uma configuração, com patrocínio e desconto
export function configCost(cfg, hotel, mods = {}) {
  let total = 0;
  for (const s of SLOTS) {
    const v = cfg[s.id];
    let p = PARTS[s.id][v].price;
    if (hotel && hotel.sponsor.slot === s.id && hotel.sponsor.variant === v) p = 0;
    total += p;
  }
  total = Math.round(total * (1 - (mods.discount || 0) * 0.05));
  return total;
}

export function evalConfig(level, cfg, hotel, mods = {}) {
  const p = (s) => PARTS[s][cfg[s]];
  const motor = p("motor"), cable = p("cable"), cabin = p("cabin"),
        counter = p("counter"), brake = p("brake"), door = p("door");
  const seatBonus = mods.seat || 0;
  const cap = cabin.cap + seatBonus;
  const load = Math.max(0, level.people * 45 + cabin.weight - counter.relief);
  const torqueBonus = 1 + (mods.torque || 0);
  const checks = [
    { slot: "motor", ok: motor.torque * torqueBonus * 30 >= load, need: Math.ceil(load / 30 / torqueBonus), have: motor.torque, text: "O motor não aguenta o peso. Esquenta, cheira a queimado e trava no meio do caminho." },
    { slot: "cable", ok: cable.strength * 26 >= load, need: Math.ceil(load / 26), have: cable.strength, text: "O cabo estica além da conta. Um estalo, e a cabine desce sem pedir licença." },
    { slot: "cabin", ok: cap >= level.people, need: level.people, have: cap, text: "Não cabe todo mundo. O hóspede fica com meio corpo pra fora e a porta não fecha." },
    { slot: "brake", ok: brake.safety >= level.brake, need: Math.ceil(level.brake), have: brake.safety, text: "O freio não segura na descida. A cabine passa do térreo e visita o porão." },
    { slot: "door", ok: door.speed >= level.door, need: Math.ceil(level.door), have: door.speed, text: "A porta abre devagar demais. O hóspede desiste e volta a pé." },
  ];
  const cost = configCost(cfg, hotel, mods);
  const budget = level.budget;
  const fail = checks.find((c) => !c.ok);
  return { checks, fail, cost, load, cap, budget, overBudget: cost > budget };
}

// resolve nível: orçamento e par de estrelas
export function solveLevel(level, hotel, mods = {}) {
  const slotIds = SLOTS.map((s) => s.id);
  let best = null;
  for (let m = 0; m < 729; m++) {
    const cfg = {};
    let n = m;
    for (const s of slotIds) { cfg[s] = n % 3; n = Math.floor(n / 3); }
    const ev = evalConfig({ ...level, budget: Infinity }, cfg, hotel, mods);
    if (ev.fail) continue;
    if (!best || ev.cost < best.cost) best = { cfg, cost: ev.cost };
  }
  const minCost = best ? best.cost : 0;
  level.solution = best ? best.cfg : null;
  level.budget = Math.ceil((minCost * 1.5) / 10) * 10;
  level.par = Math.ceil((minCost * 1.15) / 10) * 10;
  level.minCost = minCost;
  return level;
}
