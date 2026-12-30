// --- Audio ---
let audioCtx = null;
function ensureAudio() {
  if (!state || !state.settings.sound) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}
function playTone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain(); gainVal*=state.settings.fx/100; if(gainVal<=0)return;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + delay + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + dur + 0.02);
}
const SFX = {
  click() { playTone(520, 0.055, 'triangle', 0.04); },
  whistle() {
    playTone(2650, 0.14, 'sine', 0.05, 0);
    playTone(2780, 0.18, 'sine', 0.05, 0.16);
  },
  goal() {
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.11);
    playTone(783.99, 0.16, 'triangle', 0.09, 0.22);
    playTone(1046.5, 0.35, 'triangle', 0.1, 0.34);
  },
  card() { playTone(220, 0.16, 'sawtooth', 0.04); },
  cash() {
    playTone(880, 0.08, 'sine', 0.06, 0);
    playTone(1318.5, 0.18, 'sine', 0.06, 0.07);
  },
};

// --- Utils ---
let idSeq = 1;
function uid(prefix = 'id') { return `${prefix}_${Date.now().toString(36)}_${(idSeq++).toString(36)}`; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function getLeague(leagueId) { return LEAGUES.find((l) => l.id === leagueId) || LEAGUES[0]; }
function currentLeague() { return state ? getLeague(state.activeLeagueId) : LEAGUES[0]; }

function formatMoney(num, leagueOverride = null) {
  const lg = leagueOverride || currentLeague();
  const converted = num * (lg.currencyRate || 1);
  const abs = Math.abs(converted);
  const sign = converted < 0 ? '-' : '';
  const sym = lg.currencySymbol || 'R$';
  if (abs >= 1e6) return `${sign}${sym} ${(abs / 1e6).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1e3) return `${sign}${sym} ${(abs / 1e3).toFixed(0)}k`;
  return `${sign}${sym} ${Math.round(abs)}`;
}
function shortName(name) {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? parts[parts.length - 1] : parts[0];
}
function roundDateStr(league, roundIdx, totalRounds) {
  const start = new Date(league.startDate + 'T12:00:00');
  const end = new Date(league.endDate + 'T12:00:00');
  const frac = totalRounds <= 1 ? 0 : roundIdx / (totalRounds - 1);
  const d = new Date(start.getTime() + (end.getTime() - start.getTime()) * frac);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear() + (state?.season||1)-1;
  return `${dd}/${mm}/${yy}`;
}
function showToast(msg, type = 'info') {
  const root = document.getElementById('toastRoot');
  const colors = {
    info: 'bg-emerald-950/95 border-emerald-400/40 text-emerald-100',
    success: 'bg-emerald-500/95 border-emerald-200/60 text-emerald-950 font-bold',
    warn: 'bg-amber-950/95 border-amber-400/50 text-amber-100',
    error: 'bg-rose-950/95 border-rose-400/50 text-rose-100',
  };
  const el = document.createElement('div');
  el.className = `toast px-4 py-2.5 rounded-xl border text-xs shadow-2xl text-center ${colors[type] || colors.info}`;
  el.textContent = msg;
  root.innerHTML = '';
  root.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 2700);
}

// Stylized geometric SVG club crest
function renderCrest(club, size = 36) {
  const p = club.primary || '#10b981';
  const s = club.secondary || '#ecfdf5';
  const initials = (club.short || 'FC').slice(0, 3);
  let pattern = '';
  if (club.style === 'stripes') {
    pattern = `<rect x="0" y="0" width="60" height="68" fill="${p}"/><rect x="13" y="0" width="8" height="68" fill="${s}" opacity="0.92"/><rect x="39" y="0" width="8" height="68" fill="${s}" opacity="0.92"/>`;
  } else if (club.style === 'hoops') {
    pattern = `<rect x="0" y="0" width="60" height="68" fill="${p}"/><rect x="0" y="15" width="60" height="10" fill="${s}" opacity="0.92"/><rect x="0" y="38" width="60" height="10" fill="${s}" opacity="0.92"/>`;
  } else if (club.style === 'sash') {
    pattern = `<rect x="0" y="0" width="60" height="68" fill="${p}"/><polygon points="0,48 60,12 60,26 0,62" fill="${s}" opacity="0.92"/>`;
  } else if (club.style === 'half') {
    pattern = `<rect x="0" y="0" width="30" height="68" fill="${p}"/><rect x="30" y="0" width="30" height="68" fill="${s}"/>`;
  } else {
    pattern = `<rect x="0" y="0" width="60" height="68" fill="${p}"/>`;
  }
  const shield=club.crest==='round'?'M30,5a29,29 0 1,1 0,58a29,29 0 1,1 0,-58':club.crest==='diamond'?'M30 2 58 33 30 66 2 33Z':'M30 2 L56 11 V34 C56 50 42 60 30 66 C18 60 4 50 4 34 V11 Z'
  const clipId = `c_${club.id}_${size}_${(idSeq++)}`;
  const textBg = (p === '#f8fafc' || p === '#eab308') ? 'rgba(15,23,42,0.92)' : 'rgba(4,12,9,0.78)';
  return `
    <svg width="${size}" height="${Math.round(size * 1.12)}" viewBox="0 0 60 68" class="shrink-0 drop-shadow">
      <defs><clipPath id="${clipId}"><path d="${shield}"/></clipPath></defs>
      <g clip-path="url(#${clipId})">${pattern}</g>
      <path d="${shield}" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="3"/>
      <rect x="10" y="24" width="40" height="17" rx="4" fill="${textBg}"/>
      <text x="30" y="36" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="900" font-family="Inter, sans-serif" letter-spacing="0.5">${initials}</text>
    </svg>
  `;
}

// --- State ---
let state = null;
let uiState = {
  setupLeagueId: null, // null = league selection screen, string = club selection screen
  tab: 'home',
  squadSub: 'list',
  squadFilter: 'ALL',
  selectedSwapId: null,
  leagueSub: 'table',
  statsSub: 'goals',
  calFilter: 'me',
  viewRound: 1,
  marketSub: 'buy',
  marketPos: 'ALL',
  marketLeague: 'ALL',
  marketSearch: '',
  marketExpiringOnly: false,
};
let liveMatch = null;
let pitchRaf = null;
let matchTimer = null;

function calcMarketValue(ovr, age, isYouth = false) {
  return Math.round(Math.pow(Math.max(1, ovr - 45), 2.38) * (isYouth ? 950 : 1280) * (age <= 24 ? 1.25 : age >= 32 ? 0.62 : 1));
}

function makePlayer(name, pos, ovr, age, isYouth = false) {
  const value = calcMarketValue(ovr, age, isYouth);
  return {
    id: uid('pl'),
    name,
    pos,
    age,
    ovr,
    potential: isYouth ? clamp(ovr + rand(11, 20), 74, 94) : clamp(ovr + Math.max(0, 27 - age) * 2, ovr, 94),
    stamina: rand(90, 100),
    morale: rand(75, 92),
    goals: 0,
    assists: 0,
    yellows: 0,
    reds: 0,
    cleanSheets: 0,
    matchesPlayed: 0,
    suspendedGames: 0,
    injury: null,
    value,
    salary: Math.round(Math.max(22000, value * 0.015)),
    contract: isYouth ? 3 : rand(1, 3),
    starter: false,
    isYouth,
  };
}

function autoPickStarters(club) {
  const fm = FORMATIONS[club.formation] || FORMATIONS['4-4-2'];
  club.players.forEach((p) => { p.starter = false; });
  const picked = new Set();
  ['GOL', 'ZAG', 'MEI', 'ATA'].forEach((pos) => {
    const need = fm[pos] || 0;
    const availPos = club.players.filter((p) => p.pos === pos && !p.injury && !(p.suspendedGames > 0));
    availPos
      .sort((a, b) => (b.ovr * (0.72 + 0.28 * (b.stamina / 100))) - (a.ovr * (0.72 + 0.28 * (a.stamina / 100))))
      .slice(0, need)
      .forEach((p) => { p.starter = true; picked.add(p.id); });
  });
  if (picked.size < 11) {
    club.players
      .filter((p) => canPlay(p) && !picked.has(p.id))
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 11 - picked.size)
      .forEach((p) => { p.starter = true; });
  }
}

function calcTeamOvr(club) {
  const starters = club.players.filter((p) => p.starter);
  const list = starters.length ? starters : club.players.slice(0, 11);
  if (!list.length) return 60;
  const sum = list.reduce((acc, p) => acc + p.ovr * (0.72 + 0.28 * (p.stamina / 100)), 0);
  return Math.round(sum / list.length);
}

function buildRoundRobin(clubIds) {
  const ids = [...clubIds];
  if (ids.length % 2 === 1) ids.push('BYE');
  const n = ids.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const h = ids[i];
      const a = ids[n - 1 - i];
      if (h !== 'BYE' && a !== 'BYE') {
        matches.push({ homeId: r % 2 === 0 ? h : a, awayId: r % 2 === 0 ? a : h, homeGoals: null, awayGoals: null, played: false, events: [] });
      }
    }
    rounds.push(matches);
    const fixed = ids[0];
    const rest = ids.slice(1);
    rest.unshift(rest.pop());
    ids.splice(0, ids.length, fixed, ...rest);
  }
  const secondHalf = rounds.map((rm) =>
    rm.map((m) => ({ homeId: m.awayId, awayId: m.homeId, homeGoals: null, awayGoals: null, played: false, events: [] }))
  );
  return [...rounds, ...secondHalf];
}

function buildCupBracket(clubIds) {
  const shuffled = [...clubIds].sort(() => Math.random() - 0.5);
  // Pick power of 2 <= shuffled.length (e.g., 8 for BR-14, 4 for 4-6 clubs)
  const size = shuffled.length >= 8 ? 8 : 4;
  const participants = shuffled.slice(0, size);
  const my=state?.userClubId; if(clubIds.includes(my)&&!participants.includes(my))participants[0]=my;
  const rounds = [];
  const names = size === 8 ? ['Quartas', 'Semifinal', 'Final'] : ['Semifinal', 'Final'];
  const r1 = [];
  for (let i = 0; i < size; i += 2) {
    r1.push({ homeId: participants[i], awayId: participants[i + 1], homeGoals: null, awayGoals: null, winnerId: null, played: false });
  }
  rounds.push({ name: names[0], matches: r1 });
  for (let r = 1; r < names.length; r++) {
    const count = size / Math.pow(2, r + 1);
    rounds.push({ name: names[r], matches: Array.from({ length: count }, () => ({ homeId: null, awayId: null, homeGoals: null, awayGoals: null, winnerId: null, played: false })) });
  }
  return { rounds, currentRound: 0, championId: null };
}

function generateFreeAgents(leagueId, count = 14) {
  const pool = [
    ['Sergio Ramos', 'ZAG', 79, 40], ['Keylor Navas', 'GOL', 79, 39], ['Memphis (Livre)', 'ATA', 81, 32],
    ['Ángel Di María', 'ATA', 82, 38], ['Ivan Perišić', 'MEI', 79, 37], ['Mats Hummels', 'ZAG', 80, 37],
    ['Christian Eriksen', 'MEI', 80, 34], ['Renato Sanches', 'MEI', 77, 29], ['Wilfried Zaha', 'ATA', 79, 34],
    ['Rafa Silva', 'ATA', 80, 33], ['Dele Alli', 'MEI', 76, 30], ['Marcelo Brozović', 'MEI', 81, 34],
    ['Yannick Carrasco', 'ATA', 80, 33], ['Rui Patrício', 'GOL', 77, 38],
  ];
  const out = [];
  const y = YOUTH_NAMES[leagueId] || YOUTH_NAMES.br;
  for (let i = 0; i < count; i++) {
    if (i < pool.length) {
      const [nm, pos, ovr, age] = pool[i];
      out.push(makePlayer(nm, pos, ovr, age, false));
    } else {
      out.push(makePlayer(`${pick(y.f)} ${pick(y.l)}`, pick(['GOL', 'ZAG', 'MEI', 'ATA']), rand(72, 82), rand(20, 29), false));
    }
  }
  return out;
}

function generateYouthPlayer(leagueId) {
  const y = YOUTH_NAMES[leagueId] || YOUTH_NAMES.br;
  return makePlayer(`${pick(y.f)} ${pick(y.l)}`, pick(['GOL', 'ZAG', 'MEI', 'ATA']), rand(64, 73), rand(17, 19), true);
}

function newSeasonState(leagueId, userClubId) {
  const lg = getLeague(leagueId);
  // Load all domestic clubs into world registry so cross-league transfers work!
  const clubs = REAL_CLUBS.map((tpl) => {
    const c = {
      ...tpl,
      formation: tpl.formation || '4-3-3',
      mentality: tpl.mentality || 'balanced',
      ticketPrice: getLeague(tpl.leagueId).defaultTicket,
      players: tpl.roster.map(([n, pos, ovr, age]) => makePlayer(n, pos, ovr, age, false)),
      stats: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    };
    autoPickStarters(c);
    return c;
  });

  const leagueClubIds = clubs.filter((c) => c.leagueId === leagueId).map((c) => c.id);
  const fixtures = buildRoundRobin(leagueClubIds);
  const cup = buildCupBracket(leagueClubIds); if(!cup.rounds[0].matches.some(m=>[m.homeId,m.awayId].includes(userClubId)))cup.rounds[0].matches[0].homeId=userClubId;

  return {
    version: GAME_VERSION,
    season: 1,
    activeLeagueId: leagueId,
    userClubId,
    round: 0,
    totalRounds: fixtures.length,
    clubs,
    fixtures,
    cup,
    continental: buildContinentalForLeague(leagueId),
    market: generateFreeAgents(leagueId, 14),
    incomingOffers: [],
    transferFeed: [],
    freeCoaches: generateFreeCoaches(),
    board: createBoardState(leagueId, userClubId, clubs),
    jobOffers: [],
    financeCenter: { sponsorTier: 'balanced', namingRightsSeasons: 0, debt: 0, debtInstallment: 0 },
    worldCups: { supercopa: null, intercontinental: null },
    youth: [generateYouthPlayer(leagueId), generateYouthPlayer(leagueId), generateYouthPlayer(leagueId)],
    trophies: [],
    news: [
      `Bem-vindo à ${lg.name} (${lg.seasonLabel})!`,
      `Calendário oficial: ${lg.calendarText} • Desempate: ${lg.tiebreakerLabel}.`,
    ],
    settings: { sound: true },
    finances: { lastGate: 0, lastSponsor: 0, lastWage: 0 },
  };
}

function getClub(id) { return state.clubs.find((c) => c.id === id); }
function leagueClubs() { return state.clubs.filter((c) => c.leagueId === state.activeLeagueId); }
function userClub() { return getClub(state.userClubId); }

function getStandings() {
  const lg = currentLeague();
  return [...leagueClubs()].sort((a, b) => {
    if (b.stats.pts !== a.stats.pts) return b.stats.pts - a.stats.pts;
    const gdA = a.stats.gf - a.stats.ga;
    const gdB = b.stats.gf - b.stats.ga;
    if (lg.tiebreaker === 'wins') {
      if (b.stats.w !== a.stats.w) return b.stats.w - a.stats.w;
      if (gdB !== gdA) return gdB - gdA;
      return b.stats.gf - a.stats.gf;
    }
    if (gdB !== gdA) return gdB - gdA;
    if (b.stats.gf !== a.stats.gf) return b.stats.gf - a.stats.gf;
    return b.stats.w - a.stats.w;
  });
}

function getTopScorers() {
  const all = [];
  leagueClubs().forEach((c) => {
    c.players.forEach((p) => { if (p.goals > 0) all.push({ player: p, club: c }); });
  });
  return all.sort((a, b) => b.player.goals - a.player.goals || b.player.ovr - a.player.ovr).slice(0, 12);
}

function addNews(msg) {
  state.news.unshift(msg);
  if (state.news.length > 10) state.news.pop();
}

// --- Match Engine ---
// --- V9 PRO SYSTEMS: ADVANCED TACTICS, TRAINING CENTER, PRESS CONFERENCES, RECENT FORM ---
const TACTIC_STYLES = {
  balanced: { id: 'balanced', label: 'Equilibrado', atk: 0, def: 0, stam: 0 },
  counter: { id: 'counter', label: 'Contra-Ataque', atk: 0.12, def: 0.18, stam: -1 },
  possession: { id: 'possession', label: 'Posse & Toque', atk: 0.15, def: 0.10, stam: 0 },
  gegenpress: { id: 'gegenpress', label: 'Pressing Alto', atk: 0.30, def: 0.10, stam: 2 },
};

const TRAINING_FOCUSES = {
  balanced: { id: 'balanced', label: 'Equilibrado', icon: '⚖️', desc: 'Ritmo normal e recuperação padrão.' },
  attack: { id: 'attack', label: 'Ataque', icon: '🎯', desc: 'Evolui MEI/ATA jovens mais rápido.' },
  defense: { id: 'defense', label: 'Defesa', icon: '🛡️', desc: 'Evolui GOL/ZAG jovens mais rápido.' },
  fitness: { id: 'fitness', label: 'Físico', icon: '💪', desc: 'Recupera +6% de fôlego por rodada.' },
  youth: { id: 'youth', label: 'Base', icon: '🌱', desc: 'Acelera evolução de atletas ≤ 23 anos.' },
};

const PRESS_POOL = [
  {
    q: 'A imprensa questionou o desempenho recente da equipe. Qual sua resposta?',
    opts: [
      { label: 'Elogiar o empenho do elenco', morale: 6, conf: -1, log: 'Vestiário apoiou o técnico após coletiva positiva.' },
      { label: 'Cobrar mais intensidade nos treinos', morale: -2, conf: 4, log: 'Diretoria gostou da firmeza na coletiva.' },
      { label: 'Pedir paciência à torcida', morale: 2, conf: 1, log: 'Coletiva equilibrada reduziu a pressão.' },
    ],
  },
  {
    q: 'Um repórter perguntou sobre as metas para o restante da temporada:',
    opts: [
      { label: 'Prometer brigar por título', morale: 4, conf: 3, log: 'Declaração ambiciosa inflamou a torcida!' },
      { label: 'Pensar jogo a jogo', morale: 3, conf: 2, log: 'Postura serena mantida na coletiva.' },
      { label: 'Focar em revelar jovens da base', morale: 2, conf: 2, log: 'Clube elogiou a visão de longo prazo.' },
    ],
  },
  {
    q: 'Como você avalia a arbitragem da última rodada?',
    opts: [
      { label: 'Criticar duramente o árbitro', morale: 4, conf: -3, log: 'Reclamação gerou polêmica na federação.' },
      { label: 'Focar apenas no nosso futebol', morale: 1, conf: 3, log: 'Postura profissional bem vista pela diretoria.' },
      { label: 'Ironizar os lances em coletiva', morale: 3, conf: -1, log: 'Fala viralizou nas redes entre a torcida.' },
    ],
  },
];

function ensureV9State(targetState = state) {
  if (!targetState) return;
  if (!targetState.trainingFocus) targetState.trainingFocus = 'balanced';
  if (targetState.pressQuestion === undefined) targetState.pressQuestion = null;
  if (Array.isArray(targetState.clubs)) {
    targetState.clubs.forEach((cl) => {
      if (!cl.tacticStyle) cl.tacticStyle = 'balanced';
    });
  }
}

function processTrainingAndPress() {
  if (!state) return;
  ensureV9State();
  const c = userClub();
  const focus = state.trainingFocus || 'balanced';
  // Training effects
  c.players.forEach((p) => {
    if (focus === 'fitness') p.stamina = clamp(p.stamina + 6, 60, 100);
    if (p.age <= 23 && p.ovr < (p.potential || 90)) {
      let chance = 0.04;
      if (focus === 'youth') chance = 0.14;
      else if (focus === 'attack' && (p.pos === 'ATA' || p.pos === 'MEI')) chance = 0.12;
      else if (focus === 'defense' && (p.pos === 'ZAG' || p.pos === 'GOL')) chance = 0.12;
      if (Math.random() < chance * state.rules.growth/100 * (1+(c.buildings.ct-1)*.2)) {
        p.ovr += 1;
        addNews(`📈 EVOLUÇÃO: ${p.name} subiu para OVR ${p.ovr} nos treinos!`);
        showToast(`📈 ${p.name} evoluiu para OVR ${p.ovr}!`, 'success');
      }
    }
  });
  // Generate occasional quick press conference on Home
  if (state.round >= 1 && !state.pressQuestion && Math.random() < 0.55) {
    state.pressQuestion = PRESS_POOL[Math.floor(Math.random() * PRESS_POOL.length)];
  }
}

function getRecentForm(clubId, count = 5) {
  if (!state || !Array.isArray(state.fixtures)) return [];
  const res = [];
  for (let r = state.fixtures.length - 1; r >= 0 && res.length < count; r--) {
    const m = (state.fixtures[r] || []).find((f) => f.played && (f.homeId === clubId || f.awayId === clubId));
    if (!m) continue;
    const isH = m.homeId === clubId;
    const gf = isH ? m.homeGoals : m.awayGoals;
    const ga = isH ? m.awayGoals : m.homeGoals;
    res.unshift(gf > ga ? 'V' : gf === ga ? 'E' : 'D');
  }
  return res;
}

// --- V8 COMPLETE SYSTEMS: MEDICAL (#2), BOARD & JOBS (#4), STATS (#6), WORLD CUPS (#7), FINANCE (#10) ---
const SPONSOR_TIERS = {
  safe: { id: 'safe', name: 'Conservador (Fixo Alto)', mult: 1.25, titleBonus: 0.5, desc: '+25% por rodada garantido, bônus menor por título.' },
  balanced: { id: 'balanced', name: 'Equilibrado (Padrão)', mult: 1.0, titleBonus: 1.0, desc: 'Fluxo de caixa estável e bônus padrão de conquista.' },
  aggressive: { id: 'aggressive', name: 'Agressivo (Performance)', mult: 0.78, titleBonus: 2.0, desc: '-22% por rodada, mas paga 2x no bônus de título!' },
};

const INJURY_TYPES = [
  { type: 'Estiramento muscular', minG: 2, maxG: 4 },
  { type: 'Entorse no tornozelo', minG: 1, maxG: 3 },
  { type: 'Lesão na coxa', minG: 2, maxG: 5 },
  { type: 'Pancada / Fadiga severa', minG: 1, maxG: 2 },
  { type: 'Lesão no joelho', minG: 4, maxG: 7 },
];

function createBoardState(leagueId, userClubId, clubsList) {
  const lgClubs = clubsList.filter((c) => c.leagueId === leagueId);
  const me = lgClubs.find((c) => c.id === userClubId) || lgClubs[0];
  const sorted = [...lgClubs].sort((a, b) => (b.prestige || 75) - (a.prestige || 75));
  const rank = Math.max(1, sorted.findIndex((x) => x.id === (me ? me.id : '')) + 1);
  let target = 'Meio de Tabela';
  let targetPos = Math.max(6, Math.round(lgClubs.length * 0.55));
  if (rank <= 3) { target = 'Brigar pelo Título'; targetPos = 3; }
  else if (rank <= 6) { target = 'Vaga Continental'; targetPos = 6; }
  else if (rank >= lgClubs.length - 4) { target = 'Escapar do Rebaixamento'; targetPos = Math.max(10, lgClubs.length - 4); }
  return { confidence: 68, target, targetPos, lowStreak: 0, lastMsg: 'Apoio inicial da diretoria para a temporada.' };
}

function ensureV8State(targetState = state) {
  if (!targetState) return;
  if (Array.isArray(targetState.clubs)) {
    targetState.clubs.forEach((cl) => {
      if (!cl.medicalLevel) cl.medicalLevel = Math.max(1, Math.min(4, Math.round(((cl.prestige || 72) - 60) / 10)));
      if (Array.isArray(cl.players)) {
        cl.players.forEach((p) => {
          if (typeof p.assists !== 'number') p.assists = 0;
          if (typeof p.reds !== 'number') p.reds = 0;
          if (typeof p.cleanSheets !== 'number') p.cleanSheets = 0;
          if (typeof p.matchesPlayed !== 'number') p.matchesPlayed = 0;
          if (typeof p.suspendedGames !== 'number') p.suspendedGames = 0;
          if (p.injury === undefined) p.injury = null;
        });
      }
    });
  }
  if (!targetState.board && targetState.clubs) {
    targetState.board = createBoardState(targetState.activeLeagueId, targetState.userClubId, targetState.clubs);
  }
  if (!Array.isArray(targetState.jobOffers)) targetState.jobOffers = [];
  if (!targetState.financeCenter) targetState.financeCenter = { sponsorTier: 'balanced', namingRightsSeasons: 0, debt: 0, debtInstallment: 0 };
  if (!targetState.worldCups) targetState.worldCups = { supercopa: null, intercontinental: null };
}

function getYellowSuspensionLimit(leagueId) {
  return leagueId === 'br' ? 3 : 5;
}

function processMedicalAndDiscipline() {
  if (!state) return;
  ensureV8State();
  const yellowLimit = getYellowSuspensionLimit(state.activeLeagueId);
  state.clubs.forEach((cl) => {
    const dmLvl = cl.medicalLevel || 1;
    const isUser = cl.id === state.userClubId;
    const injuryChance = Math.max(0.008, 0.032 - dmLvl * 0.0045);
    cl.players.forEach((p) => {
      // Decrement active suspensions & injuries
      if (p.suspendedGames > 0) p.suspendedGames--; if(p.redPending){p.redPending=false;p.suspendedGames=1}
      if (p.injury) {
        const rec = (dmLvl >= 4 && Math.random() < 0.35) ? 2 : 1;
        p.injury.gamesLeft -= rec;
        if (p.injury.gamesLeft <= 0) {
          if (isUser) addNews(`💚 DM: ${p.name} está recuperado e liberado!`);
          p.injury = null;
        }
      }
      // Only roll match wear/injury for players in user's league
      if (cl.leagueId !== state.activeLeagueId) return;
      if (p.starter && !p.injury) {
        // Random muscle/contact injury
        if (Math.random() < state.rules.injuries/100 * (p.stamina < 65 ? injuryChance * 1.9 : injuryChance)) {
          const tpl = INJURY_TYPES[Math.floor(Math.random() * INJURY_TYPES.length)];
          const g = Math.max(1, rand(tpl.minG, tpl.maxG) - (dmLvl >= 4 ? 1 : 0));
          p.injury = { type: tpl.type, gamesLeft: g };
          if (isUser) {
            addNews(`🏥 LESÃO: ${p.name} (${tpl.type}) — fora por ${g} jogo(s).`);
            showToast(`🏥 ${p.name} lesionado (${g}j)`, 'warn');
          }
        }
      }
      // Yellow card accumulation suspension
      if (p.yellows > 0 && p.yellows % yellowLimit === 0 && p._lastSuspY !== p.yellows) {
        p._lastSuspY = p.yellows;
        p.suspendedGames = Math.max(p.suspendedGames, 1);
        if (isUser) addNews(`🟨 SUSPENSÃO: ${p.name} acumulou ${p.yellows} amarelos e cumpre 1 jogo.`);
      }
    });
    if(!isUser||lineup(cl).length!==11)autoPickStarters(cl);
  });
}

function processBoardAndJobs() {
  if (!state || !state.board) return;
  ensureV8State();
  const st = getStandings();
  const pos = st.findIndex((c) => c.id === state.userClubId) + 1;
  if (!pos || state.round < 2) return;
  const diff = state.board.targetPos - pos; // positive = beating objective
  let delta = 0;
  if (diff >= 3) delta = 4;
  else if (diff >= 0) delta = 2;
  else if (diff >= -3) delta = -2;
  else delta = -5;
  state.board.confidence = clamp(state.board.confidence + delta, 5, 100);
  if (diff >= 2) state.board.lastMsg = `Excelente fase! Acima da meta (${pos}º lugar).`;
  else if (diff >= 0) state.board.lastMsg = `Dentro do esperado (${pos}º / meta ${state.board.targetPos}º).`;
  else if (diff >= -3) state.board.lastMsg = `Atenção da diretoria: abaixo da meta (${pos}º lugar).`;
  else state.board.lastMsg = `Pressão máxima! Risco real de demissão (${pos}º lugar).`;

  if (state.rules.sacking && state.board.confidence <= 20 && state.round >= 8) {
    state.board.lowStreak = (state.board.lowStreak || 0) + 1;
    if (state.board.lowStreak >= 2) {
      state.sacked=true;
      return;
    }
  } else {
    state.board.lowStreak = 0;
  }

  // Generate real cross-league job offers when overperforming!
  state.jobOffers = state.jobOffers.filter((o) => state.round <= o.expiresRound);
  if (state.round >= 5 && state.board.confidence >= 72 && state.jobOffers.length < 3 && Math.random() < 0.35) {
    const uClub = userClub();
    const candidates = state.clubs.filter((cl) =>
      cl.id !== uClub.id &&
      !state.jobOffers.some((o) => o.clubId === cl.id) &&
      (cl.prestige || 72) >= Math.max(66, (uClub.prestige || 72) - 4)
    );
    if (candidates.length) {
      const targetClub = candidates[Math.floor(Math.random() * candidates.length)];
      const tLg = getLeague(targetClub.leagueId);
      state.jobOffers.unshift({
        id: 'job_' + Math.random().toString(36).slice(2, 8),
        clubId: targetClub.id,
        leagueId: targetClub.leagueId,
        expiresRound: state.round + 3,
        salaryBoost: '+25%',
        note: `${tLg.flag} ${tLg.name} • Caixa ${formatMoney(targetClub.cash)}`,
      });
      addNews(`💼 PROPOSTA DE EMPREGO: ${targetClub.name} (${tLg.short}) quer você no comando!`);
      showToast(`💼 Proposta de emprego do ${targetClub.short}!`, 'info');
    }
  }
}

function switchUserClub(newClubId) {
  const next=getClub(newClubId)
  if(next&&next!==userClub())changeClub(next)
}

function openSackedModal() {
  const cur = userClub();
  const rescues = state.clubs
    .filter((cl) => cl.id !== cur.id && (cl.prestige || 72) <= Math.max(78, (cur.prestige || 75)))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="card w-full max-w-[420px] p-5 space-y-3 text-center">
        <div class="text-4xl">🚨</div>
        <h2 class="text-xl font-black text-rose-400">DEMITIDO!</h2>
        <p class="text-xs text-slate-300">A diretoria do <b>${cur.name}</b> perdeu a confiança após a sequência ruim. Escolha um clube para recomeçar na mesma carreira:</p>
        <div class="space-y-2 text-left">
          ${rescues.map((rc) => {
            const rl = getLeague(rc.leagueId);
            return `<button type="button" data-rescue="${rc.id}" class="card-soft w-full p-2.5 flex items-center gap-2.5 hover:border-sky-400">
              ${renderCrest(rc, 30)}
              <div class="flex-1 min-w-0">
                <div class="font-bold text-xs text-white truncate">${rc.name}</div>
                <div class="text-[10px] text-slate-400">${rl.flag} ${rl.short} • Caixa ${formatMoney(rc.cash)}</div>
              </div>
              <span class="text-[10px] font-black text-sky-300">Assumir</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
  root.querySelectorAll('[data-rescue]').forEach((b) => {
    b.addEventListener('click', () => {
      root.classList.add('hidden');
      root.innerHTML = '';
      switchUserClub(b.dataset.rescue);
    });
  });
}

function runEndOfSeasonWorldCups(leagueChamp) {
  const lg = currentLeague();
  const cupChamp = (state.cup && state.cup.championId) ? (getClub(state.cup.championId) || leagueChamp) : leagueChamp;
  // 1. Supercopa Nacional
  const scRes = simulateMatchInstant(leagueChamp, cupChamp.id === leagueChamp.id ? (getStandings()[1] || cupChamp) : cupChamp, true);
  const scWin = getClub(scRes.winnerId) || leagueChamp;
  const scPrize = Math.round(lg.prizeChamp * 0.25);
  scWin.cash += scPrize;
  if (scWin.id === state.userClubId) state.trophies.push({ season: state.season, name: `Supercopa ${lg.short}` });
  // 2. Copa Intercontinental / Mundial de Clubes (4-club knockout!)
  const euroTop = state.clubs.filter((c) => ['en', 'es', 'it', 'de', 'fr'].includes(c.leagueId)).sort((a, b) => (b.prestige || 75) - (a.prestige || 75));
  const saTop = state.clubs.filter((c) => c.leagueId === 'br').sort((a, b) => (b.prestige || 75) - (a.prestige || 75));
  const uclRep = euroTop[0] || leagueChamp;
  const libRep = saTop[0] || leagueChamp;
  const sulaRep = saTop[1] || cupChamp;
  const hostRep = leagueChamp.id !== uclRep.id && leagueChamp.id !== libRep.id ? leagueChamp : (euroTop[1] || cupChamp);
  const sf1 = simulateMatchInstant(uclRep, sulaRep, true);
  const sf2 = simulateMatchInstant(libRep, hostRep, true);
  const fA = getClub(sf1.winnerId) || uclRep;
  const fB = getClub(sf2.winnerId) || libRep;
  const fin = simulateMatchInstant(fA, fB, true);
  const worldChamp = getClub(fin.winnerId) || fA;
  if (worldChamp.id === state.userClubId) {
    worldChamp.cash += 15000000;
    state.trophies.push({ season: state.season, name: '🌍 Mundial de Clubes (Intercontinental)' });
  }
  state.worldCups = {
    supercopa: { a: leagueChamp.short, b: (cupChamp.id === leagueChamp.id ? (getStandings()[1] || cupChamp).short : cupChamp.short), hg: scRes.homeGoals, ag: scRes.awayGoals, winner: scWin.name },
    intercontinental: { fA: fA.short, fB: fB.short, hg: fin.homeGoals, ag: fin.awayGoals, winner: worldChamp.name },
  };
}

function applyLeagueResult(home, away, hg, ag) {
  home.stats.p++; away.stats.p++;
  home.stats.gf += hg; home.stats.ga += ag;
  away.stats.gf += ag; away.stats.ga += hg;
  if (hg > ag) { home.stats.w++; home.stats.pts += 3; away.stats.l++; }
  else if (ag > hg) { away.stats.w++; away.stats.pts += 3; home.stats.l++; }
  else { home.stats.d++; away.stats.d++; home.stats.pts += 1; away.stats.pts += 1; }
}

function processRoundFinances(isUserHome) {
  const c = userClub();
  const lg = currentLeague();
  const rate = lg.currencyRate || 1;
  const wageBill = Math.round(c.players.reduce((acc, p) => acc + p.salary, 0));
  ensureV8State();
  const tier = SPONSOR_TIERS[state.financeCenter.sponsorTier || 'balanced'] || SPONSOR_TIERS.balanced;
  const sponsor = Math.round(((c.prestige * 9000) / rate) * tier.mult);
  let gate = 0;
  if (isUserHome) {
    const occ = clamp(0.48 + (c.prestige - 72) * 0.018 - ((c.ticketPrice - lg.defaultTicket) / Math.max(20, lg.defaultTicket)) * 0.25, 0.28, 0.99);
    gate = Math.round((c.capacity * occ * c.ticketPrice) / rate);
  }
  let debtPay = 0;
  if (state.financeCenter.debt > 0) {
    debtPay = Math.min(state.financeCenter.debt, state.financeCenter.debtInstallment || Math.round(state.financeCenter.debt * 0.05));
    state.financeCenter.debt = Math.max(0, state.financeCenter.debt - debtPay);
  }
  c.cash += (gate + sponsor - wageBill - debtPay);
  state.finances = { lastGate: gate, lastSponsor: sponsor, lastWage: wageBill, lastDebt: debtPay };
}

function recoverStamina() {
  leagueClubs().forEach((c) => {
    c.players.forEach((p) => {
      if (p.starter) p.stamina = clamp(p.stamina - rand(2, 5) - c.plan.press - c.plan.pace + c.buildings.gym - TACTIC_STYLES[c.tacticStyle].stam, 50, 100);
      else p.stamina = clamp(p.stamina + rand(8, 14)+c.buildings.gym, 60, 100);
    });
  });
}

function advanceCupRound() {
  const cup = state.cup;
  if (!cup || cup.championId) return;
  const roundObj = cup.rounds[cup.currentRound];
  if (!roundObj) return;
  const lg = currentLeague();
  roundObj.matches.forEach((m) => {
    if (!m.played && m.homeId && m.awayId) {
      const res = simulateMatchInstant(getClub(m.homeId), getClub(m.awayId), true);
      m.homeGoals = res.homeGoals;
      m.awayGoals = res.awayGoals;
      m.winnerId = res.winnerId;
      m.played = true;
    }
  });
  const nextIdx = cup.currentRound + 1;
  if (nextIdx >= cup.rounds.length) {
    const champId = roundObj.matches[0].winnerId;
    cup.championId = champId;
    const champ = getClub(champId);
    if (champId === state.userClubId) {
      champ.cash += lg.prizeCup;
      state.trophies.push({ season: state.season, name: `${lg.cupName} (${lg.seasonLabel})` });
      addNews(`🏆 CAMPEÃO! ${champ.name} conquistou a ${lg.cupName}!`);
      showToast(`CAMPEÃO da ${lg.cupName}! +${formatMoney(lg.prizeCup)}`, 'success');
    } else {
      addNews(`${champ.name} venceu a ${lg.cupName}.`);
    }
  } else {
    const nextMatches = cup.rounds[nextIdx].matches;
    roundObj.matches.forEach((m, idx) => {
      const slot = Math.floor(idx / 2);
      if (idx % 2 === 0) nextMatches[slot].homeId = m.winnerId;
      else nextMatches[slot].awayId = m.winnerId;
    });
    cup.currentRound = nextIdx;
  }
}

function generateFreeCoaches() {
  return [
    { id: 'co_1', name: 'Zinedine Zidane', ovr: 92, formation: '4-3-3', mentality: 'balanced', fee: 12000000, style: 'Gestão de Estrelas' },
    { id: 'co_2', name: 'Jürgen Klopp', ovr: 93, formation: '4-3-3', mentality: 'offensive', fee: 14000000, style: 'Gegenpressing' },
    { id: 'co_3', name: 'Thomas Tuchel', ovr: 89, formation: '3-4-2-1', mentality: 'balanced', fee: 9500000, style: 'Tática Adaptativa' },
    { id: 'co_4', name: 'José Mourinho', ovr: 88, formation: '4-2-3-1', mentality: 'defensive', fee: 8500000, style: 'Transição & Defesa' },
    { id: 'co_5', name: 'Renato Gaúcho', ovr: 81, formation: '4-2-3-1', mentality: 'offensive', fee: 3200000, style: 'Copas & Ataque' },
    { id: 'co_6', name: 'Tite', ovr: 83, formation: '4-4-2', mentality: 'balanced', fee: 4500000, style: 'Solidez Tática' },
    { id: 'co_7', name: 'Xavi Hernández', ovr: 84, formation: '4-3-3', mentality: 'offensive', fee: 6500000, style: 'Jogo Posicional' },
    { id: 'co_8', name: 'Fernando Diniz', ovr: 79, formation: '4-2-3-1', mentality: 'offensive', fee: 2800000, style: 'Posse Aproximada' },
    { id: 'co_9', name: 'Thiago Motta', ovr: 82, formation: '4-2-3-1', mentality: 'balanced', fee: 5000000, style: 'Saída Curta' },
    { id: 'co_10', name: 'Mauricio Pochettino', ovr: 84, formation: '4-2-3-1', mentality: 'offensive', fee: 6800000, style: 'Intensidade Alta' },
  ];
}

function processCoachCarousel() {
  if (!state || state.round < 4 || !Array.isArray(state.freeCoaches) || !state.freeCoaches.length) return;
  if (Math.random() > 0.45) return; // Realistic occasional sacking/hiring
  const struggling = state.clubs.filter((cl) =>
    cl.id !== state.userClubId &&
    cl.stats && cl.stats.p >= 4 &&
    (cl.stats.pts / cl.stats.p) < 1.0 &&
    (cl.prestige || 75) >= 72
  );
  if (!struggling.length) return;
  const club = struggling[Math.floor(Math.random() * struggling.length)];
  const oldCoach = club.coach || 'Comissão Técnica';
  const hireIdx = Math.floor(Math.random() * state.freeCoaches.length);
  const hired = state.freeCoaches[hireIdx];
  if (!hired || hired.name === oldCoach) return;
  club.coach = hired.name;
  club.formation = FORMATIONS[hired.formation] ? hired.formation : club.formation;
  club.mentality = hired.mentality || club.mentality;
  state.freeCoaches.splice(hireIdx, 1);
  if (oldCoach && oldCoach !== 'Comissão Técnica') {
    state.freeCoaches.push({
      id: 'co_' + Math.random().toString(36).slice(2, 8),
      name: oldCoach,
      ovr: Math.max(72, Math.min(88, Math.round((club.prestige || 76) * 0.96))),
      formation: club.formation || '4-4-2',
      mentality: club.mentality || 'balanced',
      fee: Math.max(1500000, Math.round((club.prestige || 75) * 65000)),
      style: 'Mercado Livre',
    });
  }
  pushTransferFeed({
    type: 'coach',
    playerName: `👔 ${hired.name}`,
    pos: 'TEC',
    ovr: hired.ovr,
    fromId: 'free',
    fromShort: oldCoach.split(' ').slice(-1)[0],
    toId: club.id,
    toShort: club.short,
    fee: hired.fee,
  });
  addNews(`👔 DANÇA DAS CADEIRAS: ${club.name} demitiu ${oldCoach} e contratou ${hired.name}!`);
}

function ensureMarketState() {
  if (!state) return;
  if (!Array.isArray(state.incomingOffers)) state.incomingOffers = [];
  if (!Array.isArray(state.transferFeed)) state.transferFeed = [];
  if (!Array.isArray(state.freeCoaches)) state.freeCoaches = generateFreeCoaches();
}

function getTransferWindowInfo(roundIdx = state ? state.round : 0, totalRounds = state ? state.totalRounds : 38) {
  const openEnd = 5; // Rounds 1..6 (0-indexed 0..5)
  const midStart = Math.max(8, Math.floor(totalRounds / 2) - 2);
  const midEnd = midStart + 4;
  if (roundIdx === openEnd || roundIdx === midEnd) {
    return { open: true, deadline: true, label: 'DEADLINE DAY', badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40', desc: 'Última rodada da janela! Clubes aceleram ofertas.' };
  }
  if ((roundIdx >= 0 && roundIdx < openEnd) || (roundIdx >= midStart && roundIdx < midEnd)) {
    return { open: true, deadline: false, label: 'Janela Aberta', badge: 'bg-sky-500/15 text-sky-300 border-sky-400/35', desc: 'Mercado aquecido entre as 6 ligas.' };
  }
  return { open: false, deadline: false, label: 'Pré-Acordo / Fechada', badge: 'bg-slate-500/20 text-slate-300 border-slate-400/30', desc: 'Livres e base liberados; propostas de clubes seguem no radar.' };
}

function updateMarketBadge() {
  const el = document.getElementById('marketBadge');
  if (!el) return;
  const count = (state && Array.isArray(state.incomingOffers)) ? state.incomingOffers.length : 0;
  if (count > 0) {
    el.textContent = count > 9 ? '9+' : String(count);
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function pushTransferFeed(entry) {
  ensureMarketState();
  state.transferFeed.unshift({
    id: 'tf_' + Math.random().toString(36).slice(2, 9),
    round: (state.round || 0) + 1,
    season: state.season || 1,
    ...entry,
  });
  if (state.transferFeed.length > 40) state.transferFeed = state.transferFeed.slice(0, 40);
}

function weakestPositionOfClub(club) {
  const posList = ['GOL', 'ZAG', 'MEI', 'ATA'];
  let weakest = 'MEI';
  let lowestAvg = 999;
  for (const pos of posList) {
    const players = club.players.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
    const avg = players.length ? players.slice(0, pos === 'GOL' ? 1 : 2).reduce((s, x) => s + x.ovr, 0) / Math.min(players.length, pos === 'GOL' ? 1 : 2) : 0;
    if (avg < lowestAvg) { lowestAvg = avg; weakest = pos; }
  }
  return { pos: weakest, avg: lowestAvg };
}

function calcClubAskingMultiplier(seller, player) {
  let mult = 1.12;
  if (seller.players.length <= 15) mult += 0.14;
  if (player.age <= 22) mult += 0.12;
  else if (player.age >= 32) mult -= 0.10;
  if (player.ovr >= 86) mult += 0.16;
  if ((seller.prestige || 75) >= 88) mult += 0.10;
  return Math.max(0.95, Math.min(1.55, mult));
}

function processLivingMarket() {
  if (!state || !Array.isArray(state.clubs)) return;
  ensureMarketState();
  const win = getTransferWindowInfo(state.round, state.totalRounds);
  const uClub = userClub();

  // 1. Expire old incoming offers
  state.incomingOffers = state.incomingOffers.filter((o) => {
    if (state.round > o.expiresRound) {
      const b = getClub(o.buyerId);
      const p = uClub ? uClub.players.find((x) => x.id === o.playerId) : null;
      if (b && p) addNews(`⌛ Proposta de ${b.short} por ${p.name} expirou.`);
      return false;
    }
    // Drop if player already sold or buyer disappeared
    return uClub && uClub.players.some((x) => x.id === o.playerId) && !!getClub(o.buyerId);
  });

  // 2. AI ↔ AI Real Transfers across ALL 6 leagues (116 clubs)
  const targetRate = (win.deadline ? 4 : (win.open ? 2 : 1))*state.rules.market/100;
  const aiDealsTarget = Math.floor(targetRate + Math.random());
  const aiBuyers = state.clubs
    .filter((cl) => cl.id !== state.userClubId && cl.cash >= 12000000)
    .sort(() => Math.random() - 0.5)
    .slice(0, aiDealsTarget * 5);

  let dealsDone = 0;
  for (const buyer of aiBuyers) {
    if (dealsDone >= aiDealsTarget) break;
    const need = weakestPositionOfClub(buyer);
    const budget = buyer.cash * (win.deadline ? 0.65 : 0.45);
    const candidatePool = [];
    for (const seller of state.clubs) {
      if (seller.id === buyer.id || seller.id === state.userClubId || seller.players.length <= 14) continue;
      for (const p of seller.players) {
        if (p.loan || p.pos !== need.pos) continue;
        if (p.ovr < need.avg + 1 || p.ovr > need.avg + 9) continue;
        const fee = Math.round(p.value * (0.98 + Math.random() * 0.28));
        if (fee <= budget && fee >= 2000000) candidatePool.push({ seller, p, fee });
      }
    }
    if (!candidatePool.length) continue;
    const deal = candidatePool[Math.floor(Math.random() * Math.min(candidatePool.length, 6))];
    buyer.cash -= deal.fee;
    deal.seller.cash += deal.fee;
    deal.seller.players = deal.seller.players.filter((x) => x.id !== deal.p.id);
    deal.p.starter = false;
    deal.p.contract = 3;
    buyer.players.push(deal.p);
    autoPickStarters(deal.seller);
    autoPickStarters(buyer);
    pushTransferFeed({
      type: 'ai',
      playerName: deal.p.name,
      pos: deal.p.pos,
      ovr: deal.p.ovr,
      fromId: deal.seller.id,
      fromShort: deal.seller.short,
      toId: buyer.id,
      toShort: buyer.short,
      fee: deal.fee,
    });
    if (deal.p.ovr >= 82 || buyer.leagueId === state.activeLeagueId) {
      addNews(`🔄 ${buyer.short} contratou ${deal.p.name} (${deal.seller.short}) por ${formatMoney(deal.fee)}`);
    }
    dealsDone++;
  }

  // 3. AI → User Incoming Transfer Offers!
  const offerChance = win.deadline ? 0.85 : (win.open ? 0.62 : 0.28);
  if (uClub && uClub.players.length > 13 && state.incomingOffers.length < 4 && Math.random() < offerChance * state.rules.market/100) {
    const alreadyTargeted = new Set(state.incomingOffers.map((o) => o.playerId));
    const sellable = uClub.players
      .filter((p) => !p.loan && !alreadyTargeted.has(p.id))
      .sort((a, b) => (b.ovr + (b.age <= 24 ? 5 : 0)) - (a.ovr + (a.age <= 24 ? 5 : 0)));
    const pool = sellable.slice(0, Math.min(10, sellable.length));
    const target = pool[Math.floor(Math.random() * pool.length)];
    if (target) {
      const buyers = state.clubs.filter((cl) =>
        cl.id !== uClub.id &&
        cl.cash >= target.value * 0.90 &&
        (cl.prestige || 70) >= Math.max(60, (uClub.prestige || 75) - 18)
      );
      if (buyers.length) {
        const buyer = buyers[Math.floor(Math.random() * buyers.length)];
        const mult = target.age <= 23 ? (1.02 + Math.random() * 0.22) : (0.90 + Math.random() * 0.24);
        const offerFee = Math.round((target.value * mult) / 100000) * 100000;
        const reasons = [
          `Busca reforçar o setor de ${target.pos}`,
          target.age <= 23 ? 'Projeto de longo prazo (alto potencial)' : 'Experiência imediata para o elenco',
          target.ovr >= 82 ? 'Alvo prioritário da diretoria' : 'Monitorado por olheiros nas últimas rodadas',
        ];
        state.incomingOffers.unshift({
          id: 'off_' + Math.random().toString(36).slice(2, 9),
          buyerId: buyer.id,
          playerId: target.id,
          offerFee,
          baseValue: target.value,
          roundCreated: state.round,
          expiresRound: state.round + (win.deadline ? 1 : 3),
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          countered: false,
        });
        addNews(`📩 PROPOSTA: ${buyer.name} ofereceu ${formatMoney(offerFee)} por ${target.name}!`);
        showToast(`📩 Proposta de ${buyer.short} por ${target.name}!`, 'info');
      }
    }
  }
  processCoachCarousel();
  updateMarketBadge();
}

// --- MARKET TAB (Living Ecosystem: Offers + Free Agents + Cross-League Search + Sell + Youth + Feed) ---
