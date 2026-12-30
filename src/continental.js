function mkContTeam(t) {
  return { ...t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

function simContMatch(tA, tB, knockout = false) {
  const cA = state && state.clubs ? state.clubs.find((x) => x.id === tA.id) : null;
  const cB = state && state.clubs ? state.clubs.find((x) => x.id === tB.id) : null;
  const oA = cA ? calcTeamOvr(cA) : tA.ovr;
  const oB = cB ? calcTeamOvr(cB) : tB.ovr;
  const diff = (oA - oB + 2) / 8;
  const poiss = (lam) => { let L = Math.exp(-lam), pr = 1, k = 0; do { k++; pr *= Math.random(); } while (pr > L && k < 7); return k - 1; };
  let gA = poiss(clamp(1.35 + diff * 0.65, 0.35, 3.6));
  let gB = poiss(clamp(1.1 - diff * 0.55, 0.25, 3.2));
  let winnerId = gA > gB ? tA.id : gB > gA ? tB.id : null;
  if (knockout && gA === gB) winnerId = Math.random() < (0.5 + diff * 0.1) ? tA.id : tB.id;
  return { gA, gB, winnerId };
}

function buildGroupTournament(id, name, icon, teamsList, prize) {
  const pool = [...teamsList].sort(() => Math.random() - 0.5);
  const groups = [];
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (let g = 0; g < 8; g++) {
    const ts = pool.slice(g * 4, g * 4 + 4).map(mkContTeam);
    // 6 matchdays for 4 teams
    const md = [
      [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]],
      [[1, 0], [3, 2]], [[2, 0], [3, 1]], [[3, 0], [2, 1]],
    ];
    groups.push({ name: letters[g], teams: ts, schedule: md, results: [] });
  }
  return {
    id, name, icon, format: 'groups', prize,
    groups, groupRound: 0,
    koRounds: [], koIdx: 0, championId: null, championName: null,
  };
}

function buildUclTournament() {
  const teams = UCL_2026_27_TEAMS.map(mkContTeam);
  // Generate 8 matchdays of 18 pairings each (36 teams)
  const schedule = [];
  const idxs = teams.map((_, i) => i);
  for (let r = 0; r < 8; r++) {
    const rot = [idxs[0], ...idxs.slice(1).map((_, k) => idxs[1 + ((k + r * 4) % 35)])];
    const pairs = [];
    for (let i = 0; i < 18; i++) pairs.push([rot[i], rot[35 - i]]);
    schedule.push(pairs);
  }
  return {
    id: 'ucl', name: 'Champions League 26/27', icon: '🌟', format: 'swiss', prize: 120000000,
    teams, schedule, results: [], groupRound: 0,
    koRounds: [], koIdx: 0, championId: null, championName: null,
  };
}

function buildContinentalForLeague(leagueId) {
  if (leagueId === 'br') {
    return [
      buildGroupTournament('lib', 'Libertadores 2027', '🏆', LIBERTADORES_2027_TEAMS, 110000000),
      buildGroupTournament('sula', 'Sul-Americana 2027', '🥈', SUDAMERICANA_2027_TEAMS, 45000000),
    ];
  }
  return [buildUclTournament()];
}

function sortContTable(arr) {
  return [...arr].sort((a, b) => (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) || (b.w - a.w));
}

function findContTeam(t, id) {
  if (t.format === 'swiss') return t.teams.find((x) => x.id === id);
  for (const g of t.groups) {
    const f = g.teams.find((x) => x.id === id);
    if (f) return f;
  }
  return null;
}

function advanceContinentalRound(domesticRound) {
  if (!state || !state.continental) return;
  const tot = state.totalRounds;
  state.continental.forEach((t) => {
    if (t.championId) return;
    if (t.format === 'groups') {
      const groupSteps = [2, 5, 8, 11, 14, 17];
      const koSteps = [20, 23, 26, 29];
      if (groupSteps.includes(domesticRound) && t.groupRound < 6) {
        const r = t.groupRound;
        t.groups.forEach((g) => {
          const rdRes = [];
          g.schedule[r].forEach(([i, j]) => {
            const A = g.teams[i], B = g.teams[j];
            const { gA, gB } = simContMatch(A, B, false);
            A.p++; B.p++; A.gf += gA; A.ga += gB; B.gf += gB; B.ga += gA;
            if (gA > gB) { A.w++; A.pts += 3; B.l++; }
            else if (gB > gA) { B.w++; B.pts += 3; A.l++; }
            else { A.d++; B.d++; A.pts++; B.pts++; }
            rdRes.push({ a: A.short, b: B.short, gA, gB });
            if (A.id === state.userClubId || B.id === state.userClubId) {
              addNews(`${t.icon} ${t.name}: ${A.short} ${gA} x ${gB} ${B.short}`);
            }
          });
          g.results.push(rdRes);
        });
        t.groupRound++;
        if (t.groupRound === 6) {
          const top = [], sec = [];
          t.groups.forEach((g) => {
            const s = sortContTable(g.teams);
            top.push(s[0]); sec.push(s[1]);
          });
          const r16 = [];
          for (let k = 0; k < 8; k++) r16.push({ a: top[k], b: sec[7 - k], gA: null, gB: null, winner: null, played: false });
          t.koRounds = [
            { name: 'Oitavas', matches: r16 },
            { name: 'Quartas', matches: Array.from({ length: 4 }, () => ({ a: null, b: null, gA: null, gB: null, winner: null, played: false })) },
            { name: 'Semifinal', matches: Array.from({ length: 2 }, () => ({ a: null, b: null, gA: null, gB: null, winner: null, played: false })) },
            { name: 'Final', matches: [{ a: null, b: null, gA: null, gB: null, winner: null, played: false }] },
          ];
        }
      } else if (koSteps.includes(domesticRound) && t.koRounds.length && t.koIdx < t.koRounds.length) {
        runContKoRound(t);
      }
    } else if (t.format === 'swiss') {
      // Scale smoothly to league totalRounds (PL=22, LaLiga=16, SerieA=18, Bund=14)
      const phaseEnd = Math.max(8, Math.floor(tot * 0.58));
      const phaseSpacing = Math.max(1, Math.floor(phaseEnd / 8));
      if (t.groupRound < 8 && (domesticRound % phaseSpacing === 0 || domesticRound >= phaseEnd - (8 - t.groupRound))) {
        const r = t.groupRound;
        const rdRes = [];
        t.schedule[r].forEach(([i, j]) => {
          const A = t.teams[i], B = t.teams[j];
          const { gA, gB } = simContMatch(A, B, false);
          A.p++; B.p++; A.gf += gA; A.ga += gB; B.gf += gB; B.ga += gA;
          if (gA > gB) { A.w++; A.pts += 3; B.l++; }
          else if (gB > gA) { B.w++; B.pts += 3; A.l++; }
          else { A.d++; B.d++; A.pts++; B.pts++; }
          if (A.id === state.userClubId || B.id === state.userClubId) {
            addNews(`🌟 Champions: ${A.short} ${gA} x ${gB} ${B.short}`);
          }
          rdRes.push({ a: A.short, b: B.short, gA, gB });
        });
        t.results.push(rdRes);
        t.groupRound++;
        if (t.groupRound === 8) {
          const ranked = sortContTable(t.teams);
          const po = [];
          for (let k = 0; k < 8; k++) po.push({ a: ranked[8 + k], b: ranked[23 - k], gA: null, gB: null, winner: null, played: false });
          t.koRounds = [
            { name: 'Playoffs (9º–24º)', matches: po },
            { name: 'Oitavas', matches: Array.from({ length: 8 }, () => ({ a: null, b: null, gA: null, gB: null, winner: null, played: false })) },
            { name: 'Quartas', matches: Array.from({ length: 4 }, () => ({ a: null, b: null, gA: null, gB: null, winner: null, played: false })) },
            { name: 'Semifinal', matches: Array.from({ length: 2 }, () => ({ a: null, b: null, gA: null, gB: null, winner: null, played: false })) },
            { name: 'Final', matches: [{ a: null, b: null, gA: null, gB: null, winner: null, played: false }] },
          ];
          t.top8Ids = ranked.slice(0, 8).map((x) => x.id);
        }
      } else if (t.groupRound === 8 && t.koRounds.length && t.koIdx < t.koRounds.length) {
        runContKoRound(t);
      }
    }
  });
}

function runContKoRound(t) {
  const rd = t.koRounds[t.koIdx];
  const winners = [];
  rd.matches.forEach((m) => {
    if (!m.a || !m.b) return;
    const res = simContMatch(m.a, m.b, true);
    m.gA = res.gA; m.gB = res.gB; m.played = true;
    m.winner = res.winnerId === m.a.id ? m.a : m.b;
    winners.push(m.winner);
    if (m.a.id === state.userClubId || m.b.id === state.userClubId) {
      addNews(`${t.icon} ${t.name} (${rd.name}): ${m.a.short} ${m.gA} x ${m.gB} ${m.b.short}`);
    }
  });
  const next = t.koRounds[t.koIdx + 1];
  if (next) {
    if (t.format === 'swiss' && rd.name === 'Playoffs (9º–24º)') {
      const top8 = t.top8Ids.map((id) => findContTeam(t, id));
      for (let k = 0; k < 8; k++) { next.matches[k].a = top8[k]; next.matches[k].b = winners[7 - k]; }
    } else {
      for (let k = 0; k < winners.length; k += 2) {
        if (next.matches[k / 2]) { next.matches[k / 2].a = winners[k]; next.matches[k / 2].b = winners[k + 1]; }
      }
    }
    t.koIdx++;
  } else if (winners.length === 1) {
    t.championId = winners[0].id;
    t.championName = winners[0].name;
    addNews(`${t.icon} CAMPEÃO da ${t.name}: ${t.championName}!`);
    if (t.championId === state.userClubId) {
      userClub().cash += t.prize;
      state.trophies.push({ season: state.season, name: t.name });
      showToast(`CAMPEÃO da ${t.name}!`, 'success');
    }
  }
}


// Compact squad builder for full real 2026/27 European leagues (116 clubs total)
