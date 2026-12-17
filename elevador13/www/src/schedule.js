// Agenda global do hotel (bônus e eventos por horário/dia). Sem DOM e sem imports.
// Usado por missoes, extras, HUD e painel.

export function eventWindow(d = new Date()) {
  const wd = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
  const end = (hh) => { const e = new Date(d); e.setHours(hh, 0, 0, 0); if (e <= d) e.setDate(e.getDate() + 1); return e; };
  const weekend = wd === 5 || wd === 6 || wd === 0;
  if (weekend && h >= 20 && h < 23) {
    return { id: "blood_moon", n: "LUA DE SANGUE", desc: "+30% cupons • porteira +15% velocidade", bonus: 1.3, speed: 1.15, until: end(23) };
  }
  if (h >= 19 && h < 22) {
    return { id: "rush", n: "HORA DO RUSH", desc: "+50% cupons em missões e resgates", bonus: 1.5, speed: 1, until: end(22) };
  }
  if (h >= 0 && h < 6) {
    return { id: "madrugada", n: "MADRUGADA DO 13", desc: "+20% cupons • eventos mais frequentes", bonus: 1.2, speed: 1, freq: 0.72, until: end(6) };
  }
  return { id: "normal", n: "HOTEL ABERTO", desc: "sem bônus global agora", bonus: 1, speed: 1, until: nextWindow(d) };
}

function nextWindow(d) {
  const n = new Date(d);
  if (d.getHours() < 19) { n.setHours(19, 0, 0, 0); return n; }
  if (d.getHours() < 22) { n.setHours(22, 0, 0, 0); return n; }
  n.setDate(n.getDate() + 1); n.setHours(19, 0, 0, 0);
  return n;
}

export function activeGlobalEvent(d = new Date()) { return eventWindow(d); }
export function rewardMul(d = new Date()) { return eventWindow(d).bonus || 1; }

export function nextGlobalEvent(d = new Date()) {
  const cur = eventWindow(d);
  if (cur.id !== "normal") return { n: cur.n, at: cur.until, active: true };
  const n = new Date(cur.until);
  let next = { id: "rush", n: "HORA DO RUSH", desc: "+50% cupons" };
  if (n.getHours() === 22) {
    const day = n.getDay();
    if (day === 5 || day === 6 || day === 0) next = { id: "blood_moon", n: "LUA DE SANGUE", desc: "+30% cupons • porteira +15% velocidade" };
    else next = { id: "madrugada", n: "MADRUGADA DO 13", desc: "+20% cupons" };
  }
  return { ...next, at: n, active: false };
}

export function countdown(to, now = new Date()) {
  const ms = Math.max(0, to.getTime() - now.getTime());
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return (h > 0 ? h + "h " : "") + m + "min";
}
