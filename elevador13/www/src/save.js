import { LEVELS, HOTELS, PETS, solveLevel } from "./data.js";

const KEY = "elevador13.save.v2";

export function defaultSave() {
  return {
    v: 2,
    coins: 150,
    stars: {},
    cleared: {},
    best: {},
    pets: ["parafuso"],
    petXp: {},
    activePet: null,
    upgrades: { budget: 0, discount: 0 },
    skins: [],
    cabinSkin: "default",
    nickname: "",
    seen: { intro: false },
    settings: { sfx: true, music: true },
    sponsorSeen: {},
    chatSeen: false,
  };
}

export const save = {
  data: defaultSave(),
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = Object.assign(defaultSave(), JSON.parse(raw));
    } catch (e) {}
    if (!this.data.nickname) this.data.nickname = `Engenheiro_${1000 + Math.floor(Math.random() * 9000)}`;
    return this.data;
  },
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {}
  },
  get stars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0); },
  get coins() { return this.data.coins; },
  addCoins(n) { this.data.coins = Math.max(0, this.data.coins + n); this.write(); },
  spend(n) { if (this.data.coins < n) return false; this.data.coins -= n; this.write(); return true; },

  hotelUnlocked(hi) { return hi === 0 || this.stars >= hi * 5; },
  levelUnlocked(li, idx) {
    if (!this.hotelUnlocked(li)) return false;
    if (idx === 0) return true;
    return !!this.data.cleared[`${li}-${idx - 1}`];
  },
  levelStars(key) { return this.data.stars[key] || 0; },
  complete(key, stars, cost) {
    this.data.cleared[key] = true;
    if ((this.data.stars[key] || 0) < stars) this.data.stars[key] = stars;
    if (!this.data.best[key] || cost < this.data.best[key]) this.data.best[key] = cost;
    this.write();
  },

  hasPet(id) { return this.data.pets.includes(id); },
  petUnlockedByStars(id) {
    const p = PETS.find((x) => x.id === id);
    return p ? this.stars >= p.unlock : false;
  },
  syncPets() {
    for (const p of PETS) {
      if (this.stars >= p.unlock && !this.data.pets.includes(p.id)) this.data.pets.push(p.id);
    }
    this.write();
  },
  setPet(id) { this.data.activePet = this.data.activePet === id ? null : id; this.write(); },
  activePetDef() { return PETS.find((p) => p.id === this.data.activePet) || null; },

  mods() {
    const pet = this.activePetDef();
    return {
      torque: pet && pet.power === "torque" ? 0.08 : 0,
      rewind: pet && pet.power === "rewind" ? 1 : 0,
      discount: (this.data.upgrades.discount || 0) + (pet && pet.power === "discount" ? 2 : 0),
      weight: !!(pet && pet.power === "weight"),
      seat: pet && pet.power === "seat" ? 1 : 0,
      budgetBonus: (this.data.upgrades.budget || 0) * 12,
    };
  },
  levelBudget(level) { return level.budget + this.mods().budgetBonus; },

  grantUpgrade(id, max, cost) {
    const cur = this.data.upgrades[id] || 0;
    if (cur >= max) return false;
    if (!this.spend(cost)) return false;
    this.data.upgrades[id] = cur + 1;
    this.write();
    return true;
  },
  feedPet(id) {
    this.data.petXp[id] = (this.data.petXp[id] || 0) + 1;
    this.write();
  },
};

export function prepareLevels() {
  // orçamentos calculados sem upgrades; bônus entram na hora de jogar
  for (const l of LEVELS) {
    if (l.budget == null) solveLevel(l, HOTELS[l.hotel], {});
  }
}
