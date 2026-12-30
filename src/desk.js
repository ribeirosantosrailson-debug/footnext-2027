// --- SQUAD TAB ---
function renderSquad() {
  const main = document.getElementById('mainContent');
  const c = userClub();
  const filtered = c.players
    .filter((p) => uiState.squadFilter === 'ALL' || p.pos === uiState.squadFilter)
    .sort((a, b) => (b.starter - a.starter) || (POS_ORDER[a.pos] - POS_ORDER[b.pos]) || (b.ovr - a.ovr));

  let body = '';
  if (uiState.squadSub === 'pitch') {
    const coords = FORMATION_COORDS[c.formation] || FORMATION_COORDS['4-4-2'];
    const starters = c.players.filter((p) => p.starter);
    const dots = [];
    ['GOL', 'ZAG', 'MEI', 'ATA'].forEach((pos) => {
      const list = starters.filter((p) => p.pos === pos);
      (coords[pos] || []).forEach(([x, y], idx) => {
        const p = list[idx];
        if (p) {
          dots.push(`
            <div style="left:${x}%;top:${y}%;" class="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <div class="w-9 h-9 rounded-full flex items-center justify-center font-black text-xs border-2 border-white/80 shadow-lg" style="background:${c.primary};color:${c.primary === '#f8fafc' || c.primary === '#eab308' ? '#0f172a' : '#fff'}">${p.ovr}</div>
              <div class="mt-0.5 px-1.5 py-0.2 rounded bg-black/75 text-[9px] font-bold text-white whitespace-nowrap">${shortName(p.name)}</div>
            </div>
          `);
        }
      });
    });
    body = `
      <div class="tactic-pitch shadow-xl">
        <div class="absolute inset-3 border border-white/40 rounded-md pointer-events-none"></div>
        <div class="absolute left-3 right-3 top-1/2 border-t border-white/40 pointer-events-none"></div>
        <div class="absolute left-1/2 top-1/2 w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 pointer-events-none"></div>
        ${dots.join('')}
      </div>
    `;
  } else {
    body = `
      <div class="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
        ${['ALL', 'GOL', 'ZAG', 'MEI', 'ATA'].map((f) => `<button type="button" data-pos-filter="${f}" class="px-3 py-1 rounded-full text-[11px] font-bold ${uiState.squadFilter === f ? 'bg-emerald-500 text-emerald-950' : 'bg-white/10 text-emerald-100/75'}">${f === 'ALL' ? 'Todos' : f}</button>`).join('')}
      </div>
      <div class="space-y-2">
        ${filtered.map((p) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5 ${p.starter ? 'border-emerald-400/35 bg-emerald-900/20' : ''}">
            <span class="badge-pos pos-${p.pos}">${p.pos}</span>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1 flex-wrap">
                <span class="font-bold text-xs text-white truncate">${p.name}</span>
                ${p.starter ? '<span class="text-[9px] px-1 rounded bg-sky-500/25 text-sky-300 font-bold">TIT</span>' : ''}
                ${p.injury ? `<span class="text-[9px] px-1 rounded bg-rose-500/25 text-rose-300 font-bold">🩹 ${p.injury.gamesLeft}j</span>` : ''}
                ${p.suspendedGames > 0 ? `<span class="text-[9px] px-1 rounded bg-amber-500/25 text-amber-300 font-bold">🟨 ${p.suspendedGames}j</span>` : ''}
                ${p.loan ? `<span class="text-[9px] px-1 rounded bg-indigo-500/25 text-indigo-200 font-bold">🔁 EMP</span>` : ''}
                ${p.stamina < 65 ? `<span class="text-[9px] px-1 rounded bg-orange-500/25 text-orange-300 font-bold">⚡</span>` : ''}
              </div>
              <button class="rosterDetail" data-fn="talk" data-arg="${p.id}"><b>OVR ${p.ovr}</b> · ${p.age} anos · ${p.stamina}%<br>${p.goals||0} G · ${p.assists||0} A · ${p.contract} temp.</button>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${p.contract <= 1 ? `<button type="button" data-fn="talk" data-arg="${p.id}" class="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">Renovar</button>` : ''}
              <button type="button" data-swap="${p.id}" class="px-2 py-1 rounded-lg ${uiState.selectedSwapId === p.id ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10 text-white'} text-[10px] font-bold">${uiState.selectedSwapId === p.id ? 'OK' : (p.starter ? 'Banco' : 'Escalar')}</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  main.innerHTML = `${toolsForTab()}
    <div class="space-y-3">
      <div class="card p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <select id="formationSel" class="bg-[#091812] border border-emerald-500/30 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white">
            ${Object.keys(FORMATIONS).map((f) => `<option value="${f}" ${c.formation === f ? 'selected' : ''}>${f}</option>`).join('')}
          </select>
          <select id="mentalitySel" class="bg-[#091812] border border-emerald-500/30 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white">
            <option value="defensive" ${c.mentality === 'defensive' ? 'selected' : ''}>Defensivo</option>
            <option value="balanced" ${c.mentality === 'balanced' ? 'selected' : ''}>Equilibrado</option>
            <option value="offensive" ${c.mentality === 'offensive' ? 'selected' : ''}>Ofensivo</option>
          </select>
          <button id="autoPickBtn" type="button" class="btn-secondary px-2.5 py-1.5 text-[11px]">⚡ Auto</button>
        </div>
        <div class="flex gap-1 overflow-x-auto scrollbar-none pb-0.5">
          ${Object.values(TACTIC_STYLES).map((ts) => `<button type="button" data-tac-style="${ts.id}" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 border ${(c.tacticStyle || 'balanced') === ts.id ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-white/5 border-white/10 text-slate-400'}">${ts.label}</button>`).join('')}
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-sq-sub="list" class="py-1.5 rounded-xl text-xs font-bold ${uiState.squadSub === 'list' ? 'bg-emerald-500 text-white' : 'bg-white/5 text-slate-300'}">Lista (${c.players.length})</button>
          <button type="button" data-sq-sub="pitch" class="py-1.5 rounded-xl text-xs font-bold ${uiState.squadSub === 'pitch' ? 'bg-emerald-500 text-white' : 'bg-white/5 text-slate-300'}">Campo Tático</button>
        </div>
      </div>
      ${body}
    </div>
  `;

  document.getElementById('formationSel').addEventListener('change', (e) => {
    c.formation = e.target.value; autoPickStarters(c); saveGame(); renderSquad();
  });
  document.getElementById('mentalitySel').addEventListener('change', (e) => {
    c.mentality = e.target.value; saveGame(); showToast(`Postura: ${MENTALITY_LABELS[c.mentality]}`, 'info');
  });
  document.getElementById('autoPickBtn').addEventListener('click', () => {
    autoPickStarters(c); saveGame(); showToast('Titulares escalados automaticamente!', 'success'); renderSquad();
  });
  main.querySelectorAll('[data-sq-sub]').forEach((b) => b.addEventListener('click', () => { uiState.squadSub = b.dataset.sqSub; renderSquad(); }));
  main.querySelectorAll('[data-tac-style]').forEach((b) => b.addEventListener('click', () => { c.tacticStyle = b.dataset.tacStyle; saveGame(); showToast(`Estilo: ${TACTIC_STYLES[b.dataset.tacStyle].label}`, 'info'); renderSquad(); }));
  main.querySelectorAll('[data-pos-filter]').forEach((b) => b.addEventListener('click', () => { uiState.squadFilter = b.dataset.posFilter; renderSquad(); }));
  main.querySelectorAll('[data-swap]').forEach((b) => {
    b.addEventListener('click', () => {
      const pid = b.dataset.swap;
      if (!uiState.selectedSwapId) {
        uiState.selectedSwapId = pid; renderSquad(); return;
      }
      if (uiState.selectedSwapId === pid) {
        uiState.selectedSwapId = null; renderSquad(); return;
      }
      const p1 = c.players.find((x) => x.id === uiState.selectedSwapId);
      const p2 = c.players.find((x) => x.id === pid);
      if(p1&&p2&&(!canPlay(p1)||!canPlay(p2))){uiState.selectedSwapId=null;warn('Jogador indisponível.');return}
      if (p1 && p2) {
        const tmp = p1.starter; p1.starter = p2.starter; p2.starter = tmp;
        SFX.click();
      }
      uiState.selectedSwapId = null; saveGame(); renderSquad();
    });
  });
}

// --- LEAGUE TAB ---
function renderLeague() {
  const main = document.getElementById('mainContent');
  const lg = currentLeague();
  let body = '';

  if (uiState.leagueSub === 'table') {
    const rows = getStandings();
    body = `
      <div class="text-[10px] text-emerald-200/70 px-1">Desempate oficial: <b>${lg.tiebreakerLabel}</b></div>
      <div class="card overflow-hidden">
        <table class="w-full text-[11px]">
          <thead class="bg-emerald-950/80 text-emerald-300/85">
            <tr><th class="py-2 px-2 text-left">#</th><th class="py-2 text-left">Clube</th><th class="py-2">PTS</th><th class="py-2">J</th><th class="py-2">V</th><th class="py-2">SG</th></tr>
          </thead>
          <tbody class="divide-y divide-white/5">
            ${rows.map((c, idx) => {
              const gd = c.stats.gf - c.stats.ga;
              const zone = idx < 2 ? 'zone-top' : idx >= rows.length - 2 ? 'zone-rel' : '';
              return `
                <tr class="${c.id === state.userClubId ? 'row-highlight' : zone}">
                  <td class="py-2 px-2 font-bold">${idx + 1}</td>
                  <td class="py-2 font-semibold text-white flex items-center gap-1.5">${renderCrest(c, 18)}<span class="truncate max-w-[115px]">${c.name}</span></td>
                  <td class="py-2 text-center font-black text-emerald-300">${c.stats.pts}</td>
                  <td class="py-2 text-center">${c.stats.p}</td>
                  <td class="py-2 text-center">${c.stats.w}</td>
                  <td class="py-2 text-center ${gd >= 0 ? 'text-emerald-200' : 'text-rose-300'}">${gd > 0 ? '+' : ''}${gd}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (uiState.leagueSub === 'scorers') {
    ensureV8State();
    const allPl = [];
    leagueClubs().forEach((cl) => cl.players.forEach((p) => allPl.push({ player: p, club: cl })));
    const sSub = uiState.statsSub || 'goals';
    let content = '';
    if (sSub === 'goals') {
      const list = allPl.filter((x) => x.player.goals > 0).sort((a, b) => b.player.goals - a.player.goals).slice(0, 15);
      content = list.length ? list.map((it, i) => `
        <div class="card-soft p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2.5">${renderCrest(it.club, 24)}<div><div class="text-xs font-bold text-white">${i + 1}. ${it.player.name}</div><div class="text-[10px] text-slate-400">${it.club.short} • ${it.player.pos}</div></div></div>
          <div class="text-sm font-black text-amber-300">⚽ ${it.player.goals}</div>
        </div>`).join('') : `<div class="card-soft p-6 text-center text-xs text-slate-400">Nenhum gol marcado ainda.</div>`;
    } else if (sSub === 'assists') {
      const list = allPl.filter((x) => (x.player.assists || 0) > 0).sort((a, b) => b.player.assists - a.player.assists).slice(0, 15);
      content = list.length ? list.map((it, i) => `
        <div class="card-soft p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2.5">${renderCrest(it.club, 24)}<div><div class="text-xs font-bold text-white">${i + 1}. ${it.player.name}</div><div class="text-[10px] text-slate-400">${it.club.short} • ${it.player.pos}</div></div></div>
          <div class="text-sm font-black text-sky-300">🎯 ${it.player.assists}</div>
        </div>`).join('') : `<div class="card-soft p-6 text-center text-xs text-slate-400">Nenhuma assistência registrada ainda.</div>`;
    } else if (sSub === 'gk') {
      const list = allPl.filter((x) => x.player.pos === 'GOL' && (x.player.cleanSheets || 0) > 0).sort((a, b) => b.player.cleanSheets - a.player.cleanSheets).slice(0, 10);
      content = list.length ? list.map((it, i) => `
        <div class="card-soft p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2.5">${renderCrest(it.club, 24)}<div><div class="text-xs font-bold text-white">${i + 1}. ${it.player.name}</div><div class="text-[10px] text-slate-400">${it.club.short} • ${it.player.matchesPlayed || 0}j</div></div></div>
          <div class="text-sm font-black text-sky-300">🧤 ${it.player.cleanSheets} SG</div>
        </div>`).join('') : `<div class="card-soft p-6 text-center text-xs text-slate-400">Nenhum clean sheet ainda.</div>`;
    } else if (sSub === 'cards') {
      const list = allPl.filter((x) => (x.player.yellows || 0) + (x.player.reds || 0) > 0).sort((a, b) => ((b.player.reds || 0) * 3 + (b.player.yellows || 0)) - ((a.player.reds || 0) * 3 + (a.player.yellows || 0))).slice(0, 12);
      content = list.length ? list.map((it) => `
        <div class="card-soft p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2.5">${renderCrest(it.club, 24)}<div><div class="text-xs font-bold text-white">${it.player.name}</div><div class="text-[10px] text-slate-400">${it.club.short} • ${it.player.pos}</div></div></div>
          <div class="text-xs font-black"><span class="text-amber-300">🟨 ${it.player.yellows || 0}</span> <span class="text-rose-400 ml-1">🟥 ${it.player.reds || 0}</span></div>
        </div>`).join('') : `<div class="card-soft p-6 text-center text-xs text-slate-400">Nenhum cartão registrado ainda.</div>`;
    } else {
      const scoreOf = (p) => p.ovr * 0.6 + (p.goals || 0) * 5 + (p.assists || 0) * 4 + (p.cleanSheets || 0) * 6;
      const pickBest = (pos, n) => allPl.filter((x) => x.player.pos === pos).sort((a, b) => scoreOf(b.player) - scoreOf(a.player)).slice(0, n);
      const xi = [...pickBest('GOL', 1), ...pickBest('ZAG', 4), ...pickBest('MEI', 4), ...pickBest('ATA', 2)];
      content = `<div class="text-[10px] font-bold text-sky-300 uppercase tracking-wider px-1">⭐ Seleção da Temporada (4-4-2)</div>` + xi.map((it) => `
        <div class="card-soft p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2.5"><span class="badge-pos pos-${it.player.pos}">${it.player.pos}</span><div><div class="text-xs font-bold text-white">${it.player.name}</div><div class="text-[10px] text-slate-400">${it.club.short} • OVR ${it.player.ovr}</div></div></div>
          <div class="text-[10px] font-bold text-slate-300">${it.player.pos === 'GOL' ? `🧤 ${it.player.cleanSheets || 0}` : `⚽ ${it.player.goals || 0} • 🎯 ${it.player.assists || 0}`}</div>
        </div>`).join('');
    }
    body = `
      <div class="space-y-2.5">
        <div class="flex gap-1 overflow-x-auto scrollbar-none pb-0.5">
          ${[['goals','⚽ Gols'],['assists','🎯 Assists'],['gk','🧤 Goleiros'],['cards','🟨 Cartões'],['xi','⭐ Seleção XI']].map(([k,l]) => `<button type="button" data-st-sub="${k}" class="px-2.5 py-1.5 rounded-full text-[10px] font-bold shrink-0 ${sSub === k ? 'bg-emerald-500 text-white' : 'bg-white/5 text-slate-300'}">${l}</button>`).join('')}
        </div>
        <div class="space-y-1.5">${content}</div>
      </div>
    `;
  } else if (uiState.leagueSub === 'fixtures') {
    const cf = uiState.calFilter || 'me';
    const contList = state.continental || [];
    const uc = userClub();
    const filterBar = `
      <div class="flex gap-1 overflow-x-auto scrollbar-none pb-0.5">
        ${[
          ['me', `📅 ${uc.short} (Próximos)`],
          ['league', `🏟️ ${lg.short}`],
          ['cup', `🏆 ${lg.cupName}`],
          ...contList.map((ct) => [`cont:${ct.id}`, `${ct.icon} ${ct.name.split(' ')[0]}`]),
        ].map(([k, lbl]) => `<button type="button" data-cal-f="${k}" class="px-2.5 py-1.5 rounded-full text-[10px] font-bold shrink-0 ${cf === k ? 'bg-emerald-500 text-white' : 'bg-white/5 text-slate-300'}">${lbl}</button>`).join('')}
      </div>
    `;

    let calBody = '';
    if (cf === 'me') {
      const upcoming = [];
      for (let r = state.round; r < state.totalRounds; r++) {
        const fx = (state.fixtures[r] || []).find((m) => m.homeId === state.userClubId || m.awayId === state.userClubId);
        if (fx) {
          const isHome = fx.homeId === state.userClubId;
          const opp = getClub(isHome ? fx.awayId : fx.homeId);
          upcoming.push({
            round: r + 1,
            date: roundDateStr(lg, r, state.totalRounds),
            comp: `${lg.flag} ${lg.short}`,
            badge: 'bg-sky-500/15 text-sky-300',
            label: `${isHome ? 'CASA' : 'FORA'} vs ${opp.name}`,
            sub: opp.stadium,
            opp,
            isNext: r === state.round,
          });
        }
        // Flag Copa Nacional matchdays (odd rounds)
        if (r > 0 && r % 2 === 1 && state.cup && !state.cup.championId) {
          const cupRd = state.cup.rounds[state.cup.currentRound];
          if (cupRd && r === state.round + (state.round % 2 === 0 ? 1 : 0)) {
            upcoming.push({
              round: r + 1,
              date: roundDateStr(lg, r, state.totalRounds),
              comp: `🏆 ${lg.cupName}`,
              badge: 'bg-amber-400/15 text-amber-300',
              label: `${cupRd.name} (Mata-mata)`,
              sub: 'Rodada da Copa Nacional',
              opp: null,
              isNext: false,
            });
          }
        }
        // Flag Continental matchdays
        contList.forEach((ct) => {
          if (ct.championName) return;
          const maxGrp = ct.format === 'swiss' ? 8 : 6;
          if (ct.groupRound < maxGrp && r >= state.round && r < state.round + 6 && (r % 2 === 0)) {
            const estRd = Math.min(maxGrp, ct.groupRound + Math.floor((r - state.round) / 2) + 1);
            if (estRd > ct.groupRound) {
              upcoming.push({
                round: r + 1,
                date: roundDateStr(lg, r, state.totalRounds),
                comp: `${ct.icon} ${ct.name.split(' ')[0]}`,
                badge: 'bg-indigo-500/20 text-indigo-200',
                label: `${ct.format === 'swiss' ? 'Fase de Liga' : 'Fase de Grupos'} — Rodada ${estRd}/${maxGrp}`,
                sub: 'Data continental oficial',
                opp: null,
                isNext: false,
              });
            }
          }
        });
      }
      calBody = upcoming.length ? `
        <div class="space-y-1.5">
          ${upcoming.slice(0, 14).map((u) => `
            <div class="card-soft p-2.5 flex items-center gap-2.5 ${u.isNext ? 'border-sky-400/50 bg-sky-500/10' : ''}">
              ${u.opp ? renderCrest(u.opp, 26) : `<div class="w-[26px] h-[26px] rounded-lg bg-slate-800 flex items-center justify-center text-xs shrink-0">${u.comp.split(' ')[0]}</div>`}
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="text-[9px] font-black px-1.5 py-0.5 rounded ${u.badge}">${u.comp}</span>
                  <span class="text-[10px] text-slate-400">R${u.round} • ${u.date}</span>
                </div>
                <div class="text-xs font-bold text-white truncate mt-0.5">${u.label}</div>
              </div>
              ${u.isNext ? `<span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500 text-white shrink-0">PRÓX</span>` : ''}
            </div>
          `).join('')}
        </div>
      ` : `<div class="card-soft p-6 text-center text-xs text-slate-400">Todos os jogos da temporada já foram disputados!</div>`;
    } else if (cf === 'league') {
      const rIdx = clamp(uiState.viewRound - 1, 0, state.totalRounds - 1);
      const matches = state.fixtures[rIdx] || [];
      calBody = `
        <div class="flex items-center justify-between card-soft p-2.5 gap-2">
          <button id="prevRdBtn" type="button" class="btn-secondary px-3 py-1 text-xs">←</button>
          <div class="text-center flex-1">
            <div class="text-xs font-extrabold text-white">Rodada ${rIdx + 1}/${state.totalRounds} ${rIdx === state.round ? '<span class="text-[9px] text-sky-300 font-black ml-1">(ATUAL)</span>' : ''}</div>
            <div class="text-[10px] text-sky-300">📅 ${roundDateStr(lg, rIdx, state.totalRounds)}</div>
          </div>
          <button id="nextRdBtn" type="button" class="btn-secondary px-3 py-1 text-xs">→</button>
        </div>
        ${rIdx !== state.round && state.round < state.totalRounds ? `<button id="jumpCurRdBtn" type="button" class="w-full py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[10px] font-bold">Ir para Próxima Rodada (R${state.round + 1})</button>` : ''}
        <div class="space-y-1.5">
          ${matches.map((m) => {
            const h = getClub(m.homeId), a = getClub(m.awayId);
            const isMe = m.homeId === state.userClubId || m.awayId === state.userClubId;
            return `
              <div class="card-soft p-2.5 flex items-center justify-between text-xs ${isMe ? 'border-sky-400/50 bg-sky-500/10' : ''}">
                <div class="flex items-center gap-1.5 w-[40%] truncate font-bold">${renderCrest(h, 20)}<span>${h.short}</span></div>
                <div class="font-black text-sky-300">${m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}</div>
                <div class="flex items-center justify-end gap-1.5 w-[40%] truncate font-bold"><span>${a.short}</span>${renderCrest(a, 20)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (cf === 'cup') {
      calBody = `
        <div class="space-y-2.5">
          ${state.cup.rounds.map((r, idx) => `
            <div class="card p-3 space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold text-amber-300">🏆 ${lg.cupName} — ${r.name}</span>
                <span class="text-[9px] font-bold text-slate-400">${idx === state.cup.currentRound && !state.cup.championId ? 'PRÓXIMA FASE' : idx < state.cup.currentRound ? 'ENCERRADA' : 'FUTURA'}</span>
              </div>
              ${r.matches.map((m) => {
                const h = m.homeId ? getClub(m.homeId) : null;
                const a = m.awayId ? getClub(m.awayId) : null;
                return `<div class="card-soft px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span>${h ? h.name : 'A definir'}</span><span class="font-black text-sky-300">${m.played ? `${m.homeGoals} × ${m.awayGoals}` : 'vs'}</span><span>${a ? a.name : 'A definir'}</span></div>`;
              }).join('')}
            </div>
          `).join('')}
        </div>
      `;
    } else if (cf.startsWith('cont:')) {
      const cid = cf.slice(5);
      const t = contList.find((x) => x.id === cid) || contList[0];
      if (t) {
        const maxGrp = t.format === 'swiss' ? 8 : 6;
        const remGrp = Math.max(0, maxGrp - t.groupRound);
        const koList = t.koRounds || [];
        calBody = `
          <div class="card p-3 space-y-2">
            <div class="font-extrabold text-sm text-amber-300">${t.icon} ${t.name}</div>
            <div class="text-[11px] text-slate-300">${t.format === 'swiss' ? 'Fase de Liga (36 clubes)' : 'Fase de Grupos (8×4)'} • Rodada <b>${t.groupRound}/${maxGrp}</b> • ${remGrp ? `${remGrp} rodada(s) restante(s)` : 'Fase inicial concluída'}</div>
            ${t.championName ? `<div class="text-xs font-black text-sky-300">🏆 Campeão: ${t.championName}</div>` : ''}
          </div>
          ${remGrp > 0 ? `<div class="space-y-1.5">${Array.from({ length: remGrp }).map((_, i) => {
            const rn = t.groupRound + i + 1;
            const estDom = Math.min(state.totalRounds - 1, state.round + i * 2);
            return `<div class="card-soft p-2.5 flex items-center justify-between text-xs"><span class="font-bold text-white">${t.format === 'swiss' ? 'Fase de Liga' : 'Grupos'} — Rodada ${rn}</span><span class="text-[10px] text-sky-300">📅 ~${roundDateStr(lg, estDom, state.totalRounds)}</span></div>`;
          }).join('')}</div>` : ''}
          ${koList.length ? koList.map((rd) => `
            <div class="card p-3 space-y-1.5">
              <div class="text-xs font-extrabold text-amber-300">${rd.name}</div>
              ${rd.matches.map((m) => `<div class="card-soft px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span>${m.a ? m.a.name : 'A definir'}</span><span class="font-black text-sky-300">${m.played ? `${m.gA} × ${m.gB}` : 'vs'}</span><span>${m.b ? m.b.name : 'A definir'}</span></div>`).join('')}
            </div>
          `).join('') : `<div class="card-soft p-3 text-[11px] text-slate-400">O mata-mata será sorteado automaticamente ao fim da ${t.format === 'swiss' ? 'Fase de Liga' : 'Fase de Grupos'}.</div>`}
        `;
      }
    }

    body = `<div class="space-y-2.5">${filterBar}${calBody}</div>`;
  } else {
    body = `
      <div class="space-y-3">
        ${state.cup.rounds.map((r) => `
          <div class="card p-3 space-y-2">
            <div class="text-xs font-extrabold text-amber-300">🏆 ${lg.cupName} — ${r.name}</div>
            ${r.matches.map((m) => {
              const h = m.homeId ? getClub(m.homeId) : null;
              const a = m.awayId ? getClub(m.awayId) : null;
              return `<div class="card-soft p-2 flex items-center justify-between text-xs"><span>${h ? h.name : 'A definir'}</span><span class="font-black text-emerald-300">${m.played ? `${m.homeGoals} x ${m.awayGoals}` : 'vs'}</span><span>${a ? a.name : 'A definir'}</span></div>`;
            }).join('')}
          </div>
        `).join('')}
      </div>
    `;
  }

  const conts = state.continental || [];
  if (uiState.leagueSub.startsWith('cont:')) {
    const cid = uiState.leagueSub.slice(5);
    const t = conts.find((x) => x.id === cid) || conts[0];
    if (t) {
      if (t.format === 'groups') {
        const gIdx = clamp(uiState.contGroupIdx || 0, 0, t.groups.length - 1);
        const g = t.groups[gIdx];
        const sorted = sortContTable(g.teams);
        body = `
          <div class="card-soft p-3 flex items-center justify-between text-xs">
            <div><b class="text-amber-300">${t.icon} ${t.name}</b><div class="text-[10px] text-emerald-200/75">8 grupos • Rodada ${t.groupRound}/6 • ${t.championName ? `Campeão: ${t.championName}` : 'Em andamento'}</div></div>
          </div>
          <div class="grid grid-cols-8 gap-1">
            ${t.groups.map((gr, idx) => `<button type="button" data-cg="${idx}" class="py-1.5 rounded-lg text-[11px] font-black ${idx === gIdx ? 'bg-amber-400 text-emerald-950' : 'bg-white/5 text-emerald-200'}">${gr.name}</button>`).join('')}
          </div>
          <div class="card overflow-hidden">
            <table class="w-full text-[11px]">
              <thead class="bg-emerald-950/80 text-emerald-300/85">
                <tr><th class="py-2 px-2 text-left">#</th><th class="py-2 text-left">Grupo ${g.name}</th><th class="py-2">PTS</th><th class="py-2">J</th><th class="py-2">V</th><th class="py-2">SG</th></tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                ${sorted.map((tm, idx) => {
                  const gd = tm.gf - tm.ga;
                  const isMe = tm.id === state.userClubId;
                  return `<tr class="${isMe ? 'row-highlight' : (idx < 2 ? 'zone-top' : '')}">
                    <td class="py-2 px-2 font-bold">${idx + 1}</td>
                    <td class="py-2 font-semibold text-white truncate max-w-[130px]">${tm.name} <span class="text-[9px] text-emerald-300/60">${tm.c}</span></td>
                    <td class="py-2 text-center font-black text-emerald-300">${tm.pts}</td>
                    <td class="py-2 text-center">${tm.p}</td>
                    <td class="py-2 text-center">${tm.w}</td>
                    <td class="py-2 text-center">${gd > 0 ? '+' : ''}${gd}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${t.koRounds.length ? t.koRounds.map((rd) => `
            <div class="card p-3 space-y-1.5">
              <div class="text-xs font-extrabold text-amber-300">${rd.name}</div>
              ${rd.matches.map((m) => `<div class="card-soft px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span>${m.a ? m.a.name : 'A definir'}</span><span class="font-black text-emerald-300">${m.played ? `${m.gA} x ${m.gB}` : 'vs'}</span><span>${m.b ? m.b.name : 'A definir'}</span></div>`).join('')}
            </div>
          `).join('') : ''}
        `;
      } else if (t.format === 'swiss') {
        const sorted = sortContTable(t.teams);
        body = `
          <div class="card-soft p-3 flex items-center justify-between text-xs">
            <div><b class="text-amber-300">${t.icon} ${t.name}</b><div class="text-[10px] text-emerald-200/75">Fase de Liga (36 clubes) • Rodada ${t.groupRound}/8 • ${t.championName ? `Campeão: ${t.championName}` : '1º–8º Oitavas • 9º–24º Playoffs'}</div></div>
          </div>
          <div class="card overflow-hidden">
            <table class="w-full text-[11px]">
              <thead class="bg-emerald-950/80 text-emerald-300/85">
                <tr><th class="py-2 px-2 text-left">#</th><th class="py-2 text-left">Clube</th><th class="py-2">PTS</th><th class="py-2">J</th><th class="py-2">V</th><th class="py-2">SG</th></tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                ${sorted.map((tm, idx) => {
                  const gd = tm.gf - tm.ga;
                  const isMe = tm.id === state.userClubId;
                  const z = idx < 8 ? 'zone-top' : idx < 24 ? 'bg-amber-500/5' : 'opacity-65';
                  return `<tr class="${isMe ? 'row-highlight' : z}">
                    <td class="py-1.5 px-2 font-bold">${idx + 1}</td>
                    <td class="py-1.5 font-semibold text-white truncate max-w-[130px]">${tm.name} <span class="text-[9px] text-emerald-300/60">${tm.c}</span></td>
                    <td class="py-1.5 text-center font-black text-emerald-300">${tm.pts}</td>
                    <td class="py-1.5 text-center">${tm.p}</td>
                    <td class="py-1.5 text-center">${tm.w}</td>
                    <td class="py-1.5 text-center">${gd > 0 ? '+' : ''}${gd}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${t.koRounds.length ? t.koRounds.map((rd) => `
            <div class="card p-3 space-y-1.5">
              <div class="text-xs font-extrabold text-amber-300">${rd.name}</div>
              ${rd.matches.map((m) => `<div class="card-soft px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span>${m.a ? m.a.name : 'A definir'}</span><span class="font-black text-emerald-300">${m.played ? `${m.gA} x ${m.gB}` : 'vs'}</span><span>${m.b ? m.b.name : 'A definir'}</span></div>`).join('')}
            </div>
          `).join('') : ''}
        `;
      }
    }
  }

  const subTabs = [
    ['table', 'Tabela'],
    ['scorers', 'Artilh.'],
    ['fixtures', 'Calendário'],
    ['cup', 'Copa'],
    ...conts.map((t) => [`cont:${t.id}`, t.id === 'lib' ? 'Libertadores' : t.id === 'sula' ? 'Sula' : 'Champions']),
  ];

  main.innerHTML = `${toolsForTab()}
    <div class="space-y-3">
      <div class="flex gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        ${subTabs.map(([k, lbl]) => `
          <button type="button" data-lg-sub="${k}" class="px-3 py-2 rounded-xl text-[11px] font-bold shrink-0 ${uiState.leagueSub === k ? 'bg-emerald-500 text-emerald-950' : 'bg-white/5 text-emerald-200'}">${lbl}</button>
        `).join('')}
      </div>
      ${body}
    </div>
  `;

  main.querySelectorAll('[data-lg-sub]').forEach((b) => b.addEventListener('click', () => { uiState.leagueSub = b.dataset.lgSub; renderLeague(); }));
  main.querySelectorAll('[data-st-sub]').forEach((b) => b.addEventListener('click', () => { uiState.statsSub = b.dataset.stSub; renderLeague(); }));
  main.querySelectorAll('[data-cal-f]').forEach((b) => b.addEventListener('click', () => { uiState.calFilter = b.dataset.calF; renderLeague(); }));
  const jrBtn = document.getElementById('jumpCurRdBtn');
  if (jrBtn) jrBtn.addEventListener('click', () => { uiState.viewRound = Math.min(state.round + 1, state.totalRounds); renderLeague(); });
  main.querySelectorAll('[data-cg]').forEach((b) => b.addEventListener('click', () => { uiState.contGroupIdx = Number(b.dataset.cg); renderLeague(); }));
  if (document.getElementById('prevRdBtn')) document.getElementById('prevRdBtn').addEventListener('click', () => { uiState.viewRound = Math.max(1, uiState.viewRound - 1); renderLeague(); });
  if (document.getElementById('nextRdBtn')) document.getElementById('nextRdBtn').addEventListener('click', () => { uiState.viewRound = Math.min(state.totalRounds, uiState.viewRound + 1); renderLeague(); });
}

// --- LIVING INTELLIGENT TRANSFER MARKET ENGINE ---
function renderMarket() {
  ensureMarketState();
  const main = document.getElementById('mainContent');
  const c = userClub();
  const win = getTransferWindowInfo(state.round, state.totalRounds);
  const pendingCount = state.incomingOffers.length;
  let body = '';

  if (uiState.marketSub === 'offers') {
    if (!pendingCount) {
      body = `
        <div class="card-soft p-6 text-center space-y-2">
          <div class="text-2xl">📭</div>
          <div class="font-bold text-sm text-white">Nenhuma proposta pendente</div>
          <div class="text-[11px] text-slate-400">Avance rodadas para receber ofertas reais de outros clubes da América do Sul e da Europa pelos seus atletas.</div>
        </div>
      `;
    } else {
      body = `<div class="space-y-2.5">${state.incomingOffers.map((o) => {
        const buyer = getClub(o.buyerId);
        const p = c.players.find((x) => x.id === o.playerId);
        if(p?.loan||buyer?.cash<off.offerFee)return warn('Oferta indisponível.'); if (!buyer || !p) return '';
        const pct = Math.round((o.offerFee / Math.max(1, o.baseValue)) * 100);
        const counterFee = Math.round((o.offerFee * 1.18) / 100000) * 100000;
        const left = Math.max(0, o.expiresRound - state.round);
        return `
          <div class="card p-3 space-y-2.5 border-sky-400/30">
            <div class="flex items-start gap-2.5">
              ${renderCrest(buyer, 34)}
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-xs text-white truncate">${buyer.name}</span>
                  <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">${left === 0 ? 'Expira agora' : `Expira em ${left}r`}</span>
                </div>
                <div class="text-[11px] text-sky-300 font-semibold mt-0.5">Quer ${p.name} <span class="text-slate-400 font-normal">(${p.pos} • OVR ${p.ovr} • ${p.age}a)</span></div>
                <div class="text-[10px] text-slate-400 mt-0.5">“${o.reason}”</div>
              </div>
            </div>
            <div class="flex items-center justify-between bg-slate-900/70 border border-slate-700/60 rounded-xl px-3 py-2">
              <div>
                <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Oferta Atual</div>
                <div class="text-sm font-black text-white">${formatMoney(o.offerFee)}</div>
              </div>
              <div class="text-right">
                <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Valor de Mercado</div>
                <div class="text-[11px] font-bold ${pct >= 100 ? 'text-sky-300' : 'text-amber-300'}">${formatMoney(o.baseValue)} (${pct}%)</div>
              </div>
            </div>
            <div class="grid ${o.countered ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5">
              <button type="button" data-off-acc="${o.id}" class="btn-primary py-2 text-[11px]">Aceitar</button>
              ${o.countered ? '' : `<button type="button" data-off-cnt="${o.id}" class="btn-gold py-2 text-[10px]">Pedir ${formatMoney(counterFee)}</button>`}
              <button type="button" data-off-rej="${o.id}" class="py-2 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] font-bold">Recusar</button>
            </div>
          </div>
        `;
      }).join('')}</div>`;
    }
  } else if (uiState.marketSub === 'buy') {
    const list = state.market.filter((p) => uiState.marketPos === 'ALL' || p.pos === uiState.marketPos);
    body = `
      <div class="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
        ${['ALL', 'GOL', 'ZAG', 'MEI', 'ATA'].map((f) => `<button type="button" data-mk-pos="${f}" class="px-3 py-1 rounded-full text-[11px] font-bold ${uiState.marketPos === f ? 'bg-emerald-500 text-emerald-950' : 'bg-white/10 text-emerald-100/75'}">${f === 'ALL' ? 'Todos' : f}</button>`).join('')}
      </div>
      <div class="space-y-2">
        ${list.map((p) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5">
            <span class="badge-pos pos-${p.pos}">${p.pos}</span>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-xs text-white truncate">${p.name}</div>
              <div class="text-[10px] text-slate-400">OVR <b class="text-slate-200">${p.ovr}</b> • ${p.age}a • ${formatMoney(p.value)}</div>
            </div>
            <button type="button" data-buy-free="${p.id}" class="btn-primary px-3 py-1.5 text-[11px]">Contratar</button>
          </div>
        `).join('')}
      </div>
    `;
  } else if (uiState.marketSub === 'clubs') {
    const q = (uiState.marketSearch || '').trim().toLowerCase();
    const otherPlayers = [];
    state.clubs.filter((cl) => cl.id !== c.id && (uiState.marketLeague === 'ALL' || cl.leagueId === uiState.marketLeague)).forEach((cl) => {
      cl.players.forEach((p) => {
        if(p.loan)return; if (uiState.marketPos !== 'ALL' && p.pos !== uiState.marketPos) return;
        if (uiState.marketExpiringOnly && (p.contract || 2) > 1) return;
        if (q && !p.name.toLowerCase().includes(q) && !cl.name.toLowerCase().includes(q) && !cl.short.toLowerCase().includes(q)) return;
        otherPlayers.push({ p, cl });
      });
    });
    otherPlayers.sort((a, b) => b.p.ovr - a.p.ovr);
    body = `
      <input id="marketSearchInput" type="search" value="${(uiState.marketSearch || '').replace(/"/g, '&quot;')}" placeholder="Buscar jogador ou clube (ex: Mbappé, Betis, Haaland)..." class="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400" />
      <div class="flex gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        <button type="button" data-mk-lg="ALL" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${uiState.marketLeague === 'ALL' ? 'bg-amber-400 text-amber-950' : 'bg-white/10 text-slate-300'}">🌍 Todas</button>
        ${LEAGUES.map((l) => `<button type="button" data-mk-lg="${l.id}" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${uiState.marketLeague === l.id ? 'bg-amber-400 text-amber-950' : 'bg-white/10 text-slate-300'}">${l.flag} ${l.short}</button>`).join('')}
      </div>
      <div class="flex gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        ${['ALL', 'GOL', 'ZAG', 'MEI', 'ATA'].map((f) => `<button type="button" data-mk-pos="${f}" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${uiState.marketPos === f ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-300'}">${f === 'ALL' ? 'Todos' : f}</button>`).join('')}
        <button type="button" id="mkExpiringBtn" class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 border ${uiState.marketExpiringOnly ? 'bg-amber-400/25 border-amber-400 text-amber-200' : 'bg-white/5 border-white/10 text-slate-300'}">⏳ Fim de Contrato (-35%)</button>
      </div>
      <div class="space-y-2">
        ${otherPlayers.slice(0, 35).map(({ p, cl }) => {
          const isExp = (p.contract || 2) <= 1;
          const mult = calcClubAskingMultiplier(cl, p) * (isExp ? 0.65 : 1);
          const ask = Math.round((p.value * mult) / 100000) * 100000;
          const loanFee = Math.max(250000, Math.round((p.value * 0.12) / 50000) * 50000);
          return `
            <div class="card-soft p-2.5 flex items-center gap-2">
              ${renderCrest(cl, 26)}
              <div class="flex-1 min-w-0">
                <div class="font-bold text-xs text-white truncate">${p.name} ${isExp ? '<span class="text-[9px] px-1 rounded bg-amber-400/20 text-amber-300 font-black">FIM</span>' : ''}</div>
                <div class="text-[10px] text-slate-400">[${p.pos}] OVR <b class="text-slate-200">${p.ovr}</b> • ${p.age}a • ${cl.short} • <span class="text-sky-300 font-semibold">${formatMoney(ask)}</span></div>
              </div>
              <div class="flex flex-col gap-1 shrink-0">
                <button type="button" data-fn="deal" data-arg="${cl.id}|${p.id}" class="btn-gold px-2 py-1 text-[10px]">Negociar</button>
                <button type="button" data-loan-in="${cl.id}|${p.id}|${loanFee}" class="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[9px] font-bold">Empréstimo ${formatMoney(loanFee)}</button>
              </div>
            </div>
          `;
        }).join('') || `<div class="card-soft p-4 text-center text-xs text-slate-400">Nenhum jogador encontrado para “${clean(uiState.marketSearch)}”.</div>`}
      </div>
    `;
  } else if (uiState.marketSub === 'sell') {
    body = `
      <div class="space-y-2">
        ${[...c.players].sort((a, b) => a.ovr - b.ovr).map((p) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5">
            <span class="badge-pos pos-${p.pos}">${p.pos}</span>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-xs text-white truncate">${p.name}</div>
              <div class="text-[10px] text-slate-400">OVR <b class="text-slate-200">${p.ovr}</b> • ${p.age}a • ${formatMoney(Math.round(p.value * 0.9))}</div>
            </div>
            <div class="flex gap-1 shrink-0">
              ${p.loan ? `<span class="px-2 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 text-[9px] font-bold">Emprestado</span>` : `<button type="button" data-loan-out="${p.id}" class="px-2 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[10px] font-bold">Emprestar</button>`}
              <button type="button" data-sell="${p.id}" class="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold">Vender</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (uiState.marketSub === 'youth') {
    body = `
      <div class="text-[11px] text-slate-400 px-1">Promova jovens promessas da base com baixo salário e alto potencial.</div>
      <div class="space-y-2">
        ${state.youth.map((p) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5">
            <span class="badge-pos pos-${p.pos}">${p.pos}</span>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-xs text-white truncate">${p.name}</div>
              <div class="text-[10px] text-slate-400">OVR <b class="text-slate-200">${p.ovr}</b> • POT <b class="text-amber-300">${p.potential}</b> • ${p.age}a</div>
            </div>
            <button type="button" data-promote="${p.id}" class="btn-primary px-3 py-1.5 text-[11px]">Promover</button>
          </div>
        `).join('')}
      </div>
    `;
  } else if (uiState.marketSub === 'coaches') {
    const freeList = state.freeCoaches || [];
    const clubCoaches = state.clubs
      .filter((cl) => cl.id !== c.id && cl.coach && cl.coach !== 'Comissão Técnica')
      .sort((a, b) => (b.prestige || 70) - (a.prestige || 70))
      .slice(0, 18);
    body = `
      <div class="card-soft p-3 flex items-center justify-between gap-2">
        <div>
          <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Técnico Atual (${c.short})</div>
          <div class="font-bold text-sm text-white">👔 ${c.coach || 'Comissão Técnica'}</div>
          <div class="text-[10px] text-sky-300">Esquema ${c.formation} • ${MENTALITY_LABELS[c.mentality] || 'Equilibrado'}</div>
        </div>
        <span class="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-800 text-slate-300">No comando</span>
      </div>
      <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 pt-1">Técnicos Livres no Mercado</div>
      <div class="space-y-2">
        ${freeList.map((co) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-base shrink-0">👔</div>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-xs text-white truncate">${co.name}</div>
              <div class="text-[10px] text-slate-400">OVR <b class="text-slate-200">${co.ovr}</b> • ${co.formation} • ${co.style}</div>
            </div>
            <button type="button" data-hire-coach="free|${co.id}" class="btn-primary px-2.5 py-1.5 text-[10px] shrink-0">${formatMoney(co.fee)}</button>
          </div>
        `).join('')}
      </div>
      <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 pt-2">Comandando Outros Clubes (Multa)</div>
      <div class="space-y-2">
        ${clubCoaches.map((cl) => {
          const fee = Math.round((cl.prestige || 75) * 140000);
          return `
            <div class="card-soft p-2.5 flex items-center gap-2.5">
              ${renderCrest(cl, 28)}
              <div class="flex-1 min-w-0">
                <div class="font-bold text-xs text-white truncate">${cl.coach}</div>
                <div class="text-[10px] text-slate-400">${cl.short} • ${cl.formation} • Multa <span class="text-amber-300 font-semibold">${formatMoney(fee)}</span></div>
              </div>
              <button type="button" data-hire-coach="club|${cl.id}|${fee}" class="btn-gold px-2.5 py-1.5 text-[10px] shrink-0">Contratar</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    // LIVE TRANSFER FEED
    body = state.transferFeed.length ? `
      <div class="space-y-2">
        ${state.transferFeed.map((t) => `
          <div class="card-soft p-2.5 flex items-center gap-2.5">
            <span class="text-[9px] font-black px-1.5 py-0.5 rounded ${t.type === 'user' ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35' : 'bg-slate-800 text-slate-400'}">R${t.round}</span>
            <div class="flex-1 min-w-0">
              <div class="text-xs font-bold text-white truncate">${t.playerName} <span class="text-[10px] text-slate-400 font-normal">(${t.pos} ${t.ovr})</span></div>
              <div class="text-[10px] text-slate-400">${t.fromShort} → <b class="text-slate-200">${t.toShort}</b></div>
            </div>
            <div class="text-[11px] font-black text-sky-300 shrink-0">${formatMoney(t.fee)}</div>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="card-soft p-6 text-center space-y-2">
        <div class="text-2xl">📡</div>
        <div class="font-bold text-sm text-white">Feed ao vivo silencioso</div>
        <div class="text-[11px] text-slate-400">Assim que as rodadas avançarem, todas as compras e vendas entre os 116 clubes aparecerão aqui.</div>
      </div>
    `;
  }

  main.innerHTML = `${toolsForTab()}
    <div class="space-y-3">
      <div class="card-soft px-3 py-2 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Janela de Transferências</div>
          <div class="text-[11px] text-slate-300 truncate">${win.desc}</div>
        </div>
        <span class="text-[10px] font-black px-2 py-1 rounded-full border shrink-0 ${win.badge}">${win.label}</span>
      </div>

      <div class="flex gap-1 overflow-x-auto scrollbar-none pb-0.5">
        ${[
          ['offers', `Propostas${pendingCount ? ` (${pendingCount})` : ''}`],
          ['buy', 'Livres'],
          ['clubs', 'Clubes'],
          ['sell', 'Vender'],
          ['youth', 'Base'],
          ['coaches', 'Técnicos'],
          ['feed', 'Feed'],
        ].map(([k, lbl]) => `
          <button type="button" data-mk-sub="${k}" class="px-3 py-2 rounded-xl text-[11px] font-bold shrink-0 ${uiState.marketSub === k ? 'bg-emerald-500 text-white' : (k === 'offers' && pendingCount ? 'bg-rose-500/20 border border-rose-400/40 text-rose-200' : 'bg-white/5 text-slate-300')}">${lbl}</button>
        `).join('')}
      </div>
      ${body}
    </div>
  `;

  main.querySelectorAll('[data-mk-sub]').forEach((b) => b.addEventListener('click', () => { uiState.marketSub = b.dataset.mkSub; renderMarket(); }));
  main.querySelectorAll('[data-mk-pos]').forEach((b) => b.addEventListener('click', () => { uiState.marketPos = b.dataset.mkPos; renderMarket(); }));
  main.querySelectorAll('[data-mk-lg]').forEach((b) => b.addEventListener('click', () => { uiState.marketLeague = b.dataset.mkLg; renderMarket(); }));

  const searchEl = document.getElementById('marketSearchInput');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      uiState.marketSearch = e.target.value.replace(/[<>"&]/g,'').slice(0,60);
      const pos = e.target.selectionStart;
      renderMarket();
      const ref = document.getElementById('marketSearchInput');
      if (ref) { ref.focus(); ref.setSelectionRange(pos, pos); }
    });
  }

  // Incoming offer actions
  main.querySelectorAll('[data-off-acc]').forEach((b) => {
    b.addEventListener('click', () => {
      const off = state.incomingOffers.find((x) => x.id === b.dataset.offAcc);
      if (!off) return;
      if (c.players.length <= 13) { showToast('Mínimo de 13 jogadores no elenco!', 'warn'); return; }
      const buyer = getClub(off.buyerId);
      const p = c.players.find((x) => x.id === off.playerId);
      if(p?.loan||buyer?.cash<off.offerFee)return warn('Oferta indisponível.'); if (!buyer || !p) { state.incomingOffers = state.incomingOffers.filter((x) => x.id !== off.id); renderApp(); return; }
      c.cash += off.offerFee;
      buyer.cash = Math.max(0, buyer.cash - off.offerFee);
      c.players = c.players.filter((x) => x.id !== p.id);
      p.starter = false; p.contract = 3;
      buyer.players.push(p);
      autoPickStarters(c);
      autoPickStarters(buyer);
      state.incomingOffers = state.incomingOffers.filter((x) => x.id !== off.id);
      pushTransferFeed({ type: 'user', playerName: p.name, pos: p.pos, ovr: p.ovr, fromId: c.id, fromShort: c.short, toId: buyer.id, toShort: buyer.short, fee: off.offerFee });
      addNews(`💸 ${c.short} vendeu ${p.name} para ${buyer.name} por ${formatMoney(off.offerFee)}!`);
      SFX.cash(); saveGame(); showToast(`${p.name} vendido por ${formatMoney(off.offerFee)}!`, 'success'); renderApp();
    });
  });
  main.querySelectorAll('[data-off-cnt]').forEach((b) => {
    b.addEventListener('click', () => {
      const off = state.incomingOffers.find((x) => x.id === b.dataset.offCnt);
      if (!off) return;
      const buyer = getClub(off.buyerId);
      const p = c.players.find((x) => x.id === off.playerId);
      if(p?.loan||buyer?.cash<off.offerFee)return warn('Oferta indisponível.'); if (!buyer || !p) return;
      const asked = Math.round((off.offerFee * 1.18) / 100000) * 100000;
      off.countered = true;
      const roll = Math.random();
      if (buyer.cash >= asked && (p.ovr >= 80 ? roll < 0.55 : roll < 0.42)) {
        off.offerFee = asked;
        showToast(`${buyer.short} ACEITOU sua contraproposta de ${formatMoney(asked)}!`, 'success');
        addNews(`🤝 ${buyer.short} aceitou pagar ${formatMoney(asked)} por ${p.name}.`);
      } else if (buyer.cash >= Math.round((off.offerFee + asked) / 2) && roll < 0.82) {
        const mid = Math.round(((off.offerFee + asked) / 2) / 100000) * 100000;
        off.offerFee = mid;
        showToast(`${buyer.short} subiu a oferta final para ${formatMoney(mid)}!`, 'info');
      } else {
        state.incomingOffers = state.incomingOffers.filter((x) => x.id !== off.id);
        showToast(`${buyer.short} recusou a contraproposta e retirou a oferta.`, 'warn');
        addNews(`❌ ${buyer.short} desistiu de contratar ${p.name}.`);
      }
      saveGame(); renderApp();
    });
  });
  main.querySelectorAll('[data-off-rej]').forEach((b) => {
    b.addEventListener('click', () => {
      const off = state.incomingOffers.find((x) => x.id === b.dataset.offRej);
      state.incomingOffers = state.incomingOffers.filter((x) => x.id !== b.dataset.offRej);
      if (off) {
        const buyer = getClub(off.buyerId);
        if (buyer) addNews(`🛡️ ${c.short} recusou proposta de ${buyer.short}.`);
      }
      saveGame(); showToast('Proposta recusada.', 'info'); renderApp();
    });
  });

  const expBtn = document.getElementById('mkExpiringBtn');
  if (expBtn) expBtn.addEventListener('click', () => { uiState.marketExpiringOnly = !uiState.marketExpiringOnly; renderMarket(); });

  main.querySelectorAll('[data-loan-in]').forEach((b) => {
    b.addEventListener('click', () => {
      const [clId, pId, feeStr] = b.dataset.loanIn.split('|');
      const lender = getClub(clId);
      const p = lender ? lender.players.find((x) => x.id === pId) : null;
      if (!p || lender.players.length <= 14) { showToast('Clube não liberou empréstimo (elenco curto).', 'warn'); return; }
      const fee = parseInt(feeStr, 10) || 500000;
      if (c.cash < fee) { showToast(`Saldo insuficiente (${formatMoney(fee)})`, 'error'); return; }
      if (!canSpend(c,fee,p.salary)||p.loan)return warn('Confira orçamento e folha.')
      c.cash -= fee; lender.cash += fee;
      lender.players = lender.players.filter((x) => x.id !== pId);
      p.starter = false;
      p.loan = { fromClubId: lender.id, option:Math.round(p.value*1.15), fromShort: lender.short, seasonsLeft: 1 };
      c.players.push(p);
      autoPickStarters(lender);
      pushTransferFeed({ type: 'user', playerName: `${p.name} (EMP)`, pos: p.pos, ovr: p.ovr, fromId: lender.id, fromShort: lender.short, toId: c.id, toShort: c.short, fee });
      addNews(`🔁 ${c.short} fechou empréstimo de ${p.name} (${lender.short}) por 1 temporada!`);
      SFX.cash(); saveGame(); showToast(`${p.name} chegou por empréstimo!`, 'success'); renderApp();
    });
  });

  main.querySelectorAll('[data-loan-out]').forEach((b) => {
    b.addEventListener('click', () => {
      if (c.players.length <= 13) { showToast('Mínimo de 13 jogadores no elenco!', 'warn'); return; }
      const p = c.players.find((x) => x.id === b.dataset.loanOut);
      if (!p || p.loan) return;
      const takers = state.clubs.filter((cl) => cl.id !== c.id && cl.cash >= 1000000);
      if (!takers.length) { showToast('Nenhum clube interessado no momento.', 'warn'); return; }
      const taker = takers[Math.floor(Math.random() * takers.length)];
      const fee = Math.max(250000, Math.round((p.value * 0.14) / 50000) * 50000);
      c.cash += fee; taker.cash = Math.max(0, taker.cash - fee);
      c.players = c.players.filter((x) => x.id !== p.id);
      p.starter = false;
      p.loan = { fromClubId: c.id, fromShort: c.short, seasonsLeft: 1 };
      taker.players.push(p);
      autoPickStarters(c); autoPickStarters(taker);
      pushTransferFeed({ type: 'user', playerName: `${p.name} (EMP)`, pos: p.pos, ovr: p.ovr, fromId: c.id, fromShort: c.short, toId: taker.id, toShort: taker.short, fee });
      addNews(`🔁 ${c.short} emprestou ${p.name} para ${taker.short} por ${formatMoney(fee)}.`);
      SFX.cash(); saveGame(); showToast(`${p.name} emprestado ao ${taker.short}!`, 'success'); renderApp();
    });
  });

  main.querySelectorAll('[data-hire-coach]').forEach((b) => {
    b.addEventListener('click', () => {
      const parts = b.dataset.hireCoach.split('|');
      const oldCoach = c.coach || 'Comissão Técnica';
      if (parts[0] === 'free') {
        const co = (state.freeCoaches || []).find((x) => x.id === parts[1]);
        if (!co) return;
        if (c.cash < co.fee) { showToast(`Saldo insuficiente (${formatMoney(co.fee)})`, 'error'); return; }
        c.cash -= co.fee;
        c.coach = co.name;
        if (FORMATIONS[co.formation]) c.formation = co.formation;
        c.mentality = co.mentality || c.mentality;
        state.freeCoaches = state.freeCoaches.filter((x) => x.id !== co.id);
        if (oldCoach && oldCoach !== 'Comissão Técnica') {
          state.freeCoaches.push({ id: 'co_' + Math.random().toString(36).slice(2, 8), name: oldCoach, ovr: 79, formation: c.formation, mentality: c.mentality, fee: 3500000, style: 'Mercado Livre' });
        }
        autoPickStarters(c);
        pushTransferFeed({ type: 'coach', playerName: `👔 ${co.name}`, pos: 'TEC', ovr: co.ovr, fromId: 'free', fromShort: 'LIVRE', toId: c.id, toShort: c.short, fee: co.fee });
        addNews(`👔 ${c.name} anunciou ${co.name} como novo técnico!`);
        SFX.cash(); saveGame(); showToast(`${co.name} é o novo técnico!`, 'success'); renderApp();
      } else {
        const other = getClub(parts[1]);
        const fee = parseInt(parts[2], 10) || 5000000;
        if (!other || !other.coach) return;
        if (c.cash < fee) { showToast(`Saldo insuficiente (${formatMoney(fee)})`, 'error'); return; }
        const poached = other.coach;
        c.cash -= fee; other.cash += fee;
        c.coach = poached;
        other.coach = oldCoach !== 'Comissão Técnica' ? oldCoach : 'Comissão Técnica';
        if (FORMATIONS[other.formation]) c.formation = other.formation;
        autoPickStarters(c);
        pushTransferFeed({ type: 'coach', playerName: `👔 ${poached}`, pos: 'TEC', ovr: Math.round((other.prestige || 78) * 0.98), fromId: other.id, fromShort: other.short, toId: c.id, toShort: c.short, fee });
        addNews(`👔 ${c.name} tirou ${poached} do ${other.name} pagando multa de ${formatMoney(fee)}!`);
        SFX.cash(); saveGame(); showToast(`${poached} assumiu o comando!`, 'success'); renderApp();
      }
    });
  });

  main.querySelectorAll('[data-buy-free]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = state.market.find((x) => x.id === b.dataset.buyFree);
      if (!p) return;
      if (!canSpend(c,p.value,p.salary)) { showToast('Saldo insuficiente!', 'error'); return; }
      c.cash -= p.value; c.players.push(p);
      state.market = state.market.filter((x) => x.id !== p.id);
      pushTransferFeed({ type: 'user', playerName: p.name, pos: p.pos, ovr: p.ovr, fromId: 'free', fromShort: 'LIVRE', toId: c.id, toShort: c.short, fee: p.value });
      SFX.cash(); saveGame(); showToast(`${p.name} contratado!`, 'success'); renderApp();
    });
  });
  main.querySelectorAll('[data-sell]').forEach((b) => {
    b.addEventListener('click', () => {
      if (c.players.length <= 13) { showToast('Mínimo de 13 jogadores no elenco!', 'warn'); return; }
      const p = c.players.find((x) => x.id === b.dataset.sell);
      const val = Math.round(p.value * 0.9);
      c.cash += val; c.players = c.players.filter((x) => x.id !== p.id);
      pushTransferFeed({ type: 'user', playerName: p.name, pos: p.pos, ovr: p.ovr, fromId: c.id, fromShort: c.short, toId: 'mkt', toShort: 'MERCADO', fee: val });
      autoPickStarters(c); SFX.cash(); saveGame(); showToast(`${p.name} vendido por ${formatMoney(val)}!`, 'success'); renderApp();
    });
  });
  main.querySelectorAll('[data-promote]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = state.youth.find((x) => x.id === b.dataset.promote);
      c.players.push(p); state.youth = state.youth.filter((x) => x.id !== p.id);
      state.youth.push(academy(c));
      SFX.cash(); saveGame(); showToast(`${p.name} promovido da base!`, 'success'); renderApp();
    });
  });
}

// --- CLUB TAB ---
function renderClub() {
  const main = document.getElementById('mainContent');
  const c = userClub();
  const lg = currentLeague();
  ensureV8State();
  const expCost = Math.round(6000000 / (lg.currencyRate || 1) * (lg.currencyRate === 1 ? 1 : 0.35));
  const dmLvl = c.medicalLevel || 1;
  const dmCost = Math.round(2500000 * dmLvl);
  const injuredList = c.players.filter((p) => p.injury);
  const suspList = c.players.filter((p) => p.suspendedGames > 0);
  const namingValue = Math.round((c.prestige || 75) * 280000);
  const fc = state.financeCenter;
  const bd = state.board;

  main.innerHTML = `${toolsForTab()}
    <div class="space-y-3">
      <div class="card p-4 flex items-center gap-3">
        ${renderCrest(c, 50)}
        <div class="min-w-0 flex-1">
          <div class="font-black text-base text-white truncate">${c.name}</div>
          <div class="text-xs text-emerald-300">${lg.flag} ${lg.name} • ${c.coach}</div>
          <div class="text-[10px] text-sky-200 mt-0.5">🎭 ${getClubMeta(c.id).p} • 👥 ${getClubMeta(c.id).f}</div>
          <div class="text-[11px] text-amber-300 font-bold mt-0.5">Caixa: ${formatMoney(c.cash)}</div>
        </div>
      </div>
      <div class="card p-3.5 space-y-2.5">
        <div class="text-xs font-extrabold text-emerald-200">🏟️ Estádio & Bilheteria</div>
        <div class="text-xs text-white flex justify-between"><span>${c.stadium}</span><b class="text-emerald-300">${c.capacity.toLocaleString('pt-BR')} lug.</b></div>
        <button id="expandStadiumBtn" type="button" class="btn-secondary w-full py-2 text-xs">Ampliar +5.000 lugares (${formatMoney(expCost)})</button>
        <div class="pt-1 flex items-center justify-between text-xs">
          <span>Ingresso médio: <b class="text-amber-300">${lg.currencySymbol} ${c.ticketPrice}</b></span>
          <div class="flex gap-1.5">
            <button id="tkDown" type="button" class="btn-secondary px-3 py-1 text-xs">-</button>
            <button id="tkUp" type="button" class="btn-secondary px-3 py-1 text-xs">+</button>
          </div>
        </div>
      </div>
      <div class="card p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <div class="font-extrabold text-white">👔 Diretoria & Confiança</div>
          <span class="font-black ${bd.confidence >= 65 ? 'text-sky-300' : bd.confidence >= 40 ? 'text-amber-300' : 'text-rose-400'}">${bd.confidence}%</span>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full transition-all ${bd.confidence >= 65 ? 'bg-sky-400' : bd.confidence >= 40 ? 'bg-amber-400' : 'bg-rose-500'}" style="width:${bd.confidence}%"></div></div>
        <div class="text-[11px] text-slate-300">Meta: <b>${bd.target}</b> • ${bd.lastMsg}</div>
        ${state.jobOffers.length ? `<div class="pt-1 space-y-1.5"><div class="text-[10px] font-black text-amber-300 uppercase">💼 Propostas de Emprego (${state.jobOffers.length})</div>${state.jobOffers.map((jo) => {
          const jc = getClub(jo.clubId); if (!jc) return '';
          return `<div class="card-soft p-2 flex items-center justify-between gap-2"><div class="flex items-center gap-2 min-w-0">${renderCrest(jc, 24)}<div class="min-w-0"><div class="font-bold text-[11px] text-white truncate">${jc.name}</div><div class="text-[9px] text-slate-400 truncate">${jo.note}</div></div></div><button type="button" data-accept-job="${jc.id}" class="btn-gold px-2 py-1 text-[10px] shrink-0">Assumir</button></div>`;
        }).join('')}</div>` : ''}
      </div>
      <div class="card p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <div class="font-extrabold text-white">🏥 Departamento Médico (Nv. ${dmLvl}/5)</div>
          ${dmLvl < 5 ? `<button id="upgradeDmBtn" type="button" class="btn-secondary px-2 py-1 text-[10px]">Evoluir (${formatMoney(dmCost)})</button>` : `<span class="text-[10px] font-bold text-sky-300">MÁXIMO</span>`}
        </div>
        <div class="text-[10px] text-slate-400">Reduz lesões e acelera recuperação. ${injuredList.length} lesionado(s) • ${suspList.length} suspenso(s).</div>
        ${injuredList.map((p) => `<div class="card-soft p-2 flex items-center justify-between"><div><div class="font-bold text-[11px] text-rose-300">🩹 ${p.name}</div><div class="text-[9px] text-slate-400">${p.injury.type} • ${p.injury.gamesLeft}j</div></div><button type="button" data-heal="${p.id}" class="px-2 py-1 rounded bg-sky-500/20 text-sky-200 text-[9px] font-bold">Tratar (${formatMoney(1200000)})</button></div>`).join('')}
        ${suspList.map((p) => `<div class="card-soft p-2 flex items-center justify-between"><div class="font-bold text-[11px] text-amber-300">🟨 ${p.name} (Suspenso)</div><span class="text-[10px] text-slate-400">${p.suspendedGames}j</span></div>`).join('')}
      </div>
      <div class="card p-3.5 space-y-2 text-xs">
        <div class="font-extrabold text-white">💵 Central de Finanças & Patrocínio</div>
        <div class="flex justify-between"><span>Bilheteria</span><b class="text-sky-300">+${formatMoney(state.finances.lastGate)}</b></div>
        <div class="flex justify-between"><span>Patrocinador (${SPONSOR_TIERS[fc.sponsorTier || 'balanced'].name.split(' ')[0]})</span><b class="text-sky-300">+${formatMoney(state.finances.lastSponsor)}</b></div>
        <div class="flex justify-between"><span>Folha Salarial</span><b class="text-rose-300">-${formatMoney(state.finances.lastWage)}</b></div>
        ${fc.debt > 0 ? `<div class="flex justify-between"><span>Dívida Bancária</span><b class="text-amber-300">${formatMoney(fc.debt)}</b></div>` : ''}
        <div class="grid grid-cols-3 gap-1 pt-1">
          ${Object.values(SPONSOR_TIERS).map((t) => `<button type="button" data-sp-tier="${t.id}" class="py-1.5 rounded-lg text-[9px] font-bold border ${fc.sponsorTier === t.id ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-white/5 border-white/10 text-slate-400'}">${t.name.split(' ')[0]}</button>`).join('')}
        </div>
        <div class="grid grid-cols-2 gap-1.5 pt-1">
          ${fc.namingRightsSeasons > 0 ? `<div class="card-soft py-1.5 text-center text-[10px] text-sky-300 font-bold">Naming Rights (${fc.namingRightsSeasons}t)</div>` : `<button id="sellNamingBtn" type="button" class="btn-gold py-1.5 text-[10px]">Naming Rights +${formatMoney(namingValue)}</button>`}
          ${fc.debt > 0 ? `<button id="payDebtBtn" type="button" class="btn-secondary py-1.5 text-[10px]">Quitar Dívida</button>` : `<button id="takeLoanBtn" type="button" class="btn-secondary py-1.5 text-[10px]">Empréstimo +${formatMoney(20000000)}</button>`}
        </div>
      </div>
      <div class="card p-3.5 space-y-2 text-xs">
        <div class="font-extrabold text-white">🏋️ Centro de Treinamento Semanal</div>
        <div class="text-[10px] text-slate-400">${(TRAINING_FOCUSES[state.trainingFocus || 'balanced'] || TRAINING_FOCUSES.balanced).desc}</div>
        <div class="flex gap-1 overflow-x-auto scrollbar-none pb-0.5">
          ${Object.values(TRAINING_FOCUSES).map((tf) => `<button type="button" data-tr-focus="${tf.id}" class="px-2.5 py-1.5 rounded-xl text-[10px] font-bold shrink-0 border ${(state.trainingFocus || 'balanced') === tf.id ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-white/5 border-white/10 text-slate-400'}">${tf.icon} ${tf.label}</button>`).join('')}
        </div>
      </div>
      <div class="card p-3.5 space-y-2">
        <div class="text-xs font-extrabold text-amber-300">🏆 Sala de Troféus (${state.trophies.length})</div>
        ${state.trophies.length ? state.trophies.map((t) => `<div class="text-xs text-white">🥇 ${t.name} — Temporada ${t.season}</div>`).join('') : '<div class="text-[11px] text-emerald-200/60">Conquiste a liga ou a copa nacional!</div>'}
      </div>
      <div class="card p-3.5 space-y-2.5">
        <div class="flex items-center justify-between">
          <div class="text-xs font-extrabold text-emerald-200">💾 Salvamento & Auto-Save</div>
          <span class="text-[10px] font-bold ${getSaveStore().autoSaveEnabled ? 'text-emerald-300' : 'text-amber-300'}">${getSaveStore().autoSaveEnabled ? (getSaveStore().lastAutoSavedAt ? `Auto ✓ ${getSaveStore().lastAutoSavedAt}` : 'Auto Ligado') : 'Auto Desligado'}</span>
        </div>
        <button id="openSavesClubBtn" type="button" class="btn-primary w-full py-2.5 text-xs">Abrir Slots (Manual & Auto-Save)</button>
        <div class="grid grid-cols-2 gap-2">
          <button id="exportBtn" type="button" class="btn-secondary py-2 text-xs">📤 Exportar .json</button>
          <button id="importBtn" type="button" class="btn-secondary py-2 text-xs">📥 Importar .json</button>
        </div>
      </div>
      <button id="switchLeagueBtn" type="button" class="w-full py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold">🔄 Menu Inicial / Trocar Liga</button>
    </div>
  `;

  const dmBtn = document.getElementById('upgradeDmBtn');
  if (dmBtn) dmBtn.addEventListener('click', () => {
    if (c.cash < dmCost) { showToast('Saldo insuficiente!', 'error'); return; }
    c.cash -= dmCost; c.medicalLevel = (c.medicalLevel || 1) + 1;
    SFX.cash(); saveGame(); showToast(`DM evoluído para Nível ${c.medicalLevel}!`, 'success'); renderClub();
  });
  main.querySelectorAll('[data-heal]').forEach((b) => b.addEventListener('click', () => {
    if (c.cash < 1200000) { showToast('Saldo insuficiente!', 'error'); return; }
    const pl = c.players.find((x) => x.id === b.dataset.heal);
    if (!pl) return;
    c.cash -= 1200000; pl.injury = null; autoPickStarters(c);
    SFX.cash(); saveGame(); showToast(`${pl.name} recuperado!`, 'success'); renderClub();
  }));
  main.querySelectorAll('[data-sp-tier]').forEach((b) => b.addEventListener('click', () => {
    state.financeCenter.sponsorTier = b.dataset.spTier;
    saveGame(); showToast(`Patrocínio alterado para ${SPONSOR_TIERS[b.dataset.spTier].name}!`, 'info'); renderClub();
  }));
  const nmBtn = document.getElementById('sellNamingBtn');
  if (nmBtn) nmBtn.addEventListener('click', () => {
    c.cash += namingValue; state.financeCenter.namingRightsSeasons = 2;
    SFX.cash(); saveGame(); showToast(`Naming Rights vendidos por ${formatMoney(namingValue)}!`, 'success'); renderClub();
  });
  const tlBtn = document.getElementById('takeLoanBtn');
  if (tlBtn) tlBtn.addEventListener('click', () => {
    c.cash += 20000000; state.financeCenter.debt = 24000000; state.financeCenter.debtInstallment = 1200000;
    SFX.cash(); saveGame(); showToast('Empréstimo de R$ 20M creditado!', 'info'); renderClub();
  });
  const pdBtn = document.getElementById('payDebtBtn');
  if (pdBtn) pdBtn.addEventListener('click', () => {
    if (c.cash < state.financeCenter.debt) { showToast('Saldo insuficiente para quitar!', 'error'); return; }
    c.cash -= state.financeCenter.debt; state.financeCenter.debt = 0; state.financeCenter.debtInstallment = 0;
    SFX.cash(); saveGame(); showToast('Dívida quitada!', 'success'); renderClub();
  });
  main.querySelectorAll('[data-tr-focus]').forEach((b) => b.addEventListener('click', () => { state.trainingFocus = b.dataset.trFocus; saveGame(); showToast(`Treino: ${TRAINING_FOCUSES[b.dataset.trFocus].label}`, 'info'); renderClub(); }));
  main.querySelectorAll('[data-accept-job]').forEach((b) => b.addEventListener('click', () => switchUserClub(b.dataset.acceptJob)));
  document.getElementById('expandStadiumBtn').addEventListener('click', () => {
    if (c.cash < expCost) { showToast('Saldo insuficiente!', 'error'); return; }
    c.cash -= expCost; c.capacity += 5000; SFX.cash(); saveGame(); showToast('Estádio ampliado em +5.000 lugares!', 'success'); renderApp();
  });
  const tkStep = Math.max(5, Math.round(lg.defaultTicket * 0.1));
  document.getElementById('tkDown').addEventListener('click', () => { c.ticketPrice = Math.max(10, c.ticketPrice - tkStep); saveGame(); renderClub(); });
  document.getElementById('tkUp').addEventListener('click', () => { c.ticketPrice = Math.min(lg.defaultTicket * 3, c.ticketPrice + tkStep); saveGame(); renderClub(); });
  document.getElementById('exportBtn').addEventListener('click', () => {
    exportJSON(state);
  });
  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFileInput').click());
  document.getElementById('openSavesClubBtn').addEventListener('click', () => openSavesModal());
  document.getElementById('switchLeagueBtn').addEventListener('click', () => {
    saveGame();
    state = null; uiState.setupLeagueId = null; renderApp();
  });
}

// --- SEASON END MODAL ---
