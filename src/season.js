function openSeasonEndModal() {
  const lg = currentLeague();
  const st = getStandings();
  const champ = st[0];
  const isUserChamp = champ.id === state.userClubId;
  syncSchedule()
  if(state.round<state.totalRounds||careerFixture()){renderApp();return}
  const story=state.history[0]?.season===state.season?state.history[0]:seasonStory();
  saveGame();
  const wc = state.worldCups;
  if(isUserChamp && typeof celebrate==='function' && state.history.length===state.season)celebrate()
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="card w-full max-w-[420px] p-5 text-center space-y-3">
        <div class="text-4xl">${isUserChamp ? '🏆' : '🏁'}</div>
        <h2 class="text-xl font-black text-white">${isUserChamp ? 'CAMPEÃO!' : 'Fim de Temporada'}</h2>
        <p class="text-xs text-slate-300">Campeão da ${lg.name}: <b class="text-amber-300">${champ.name}</b> (${champ.stats.pts} pts)</p>
        ${wc.supercopa ? `<div class="card-soft p-2.5 text-[11px] text-left"><div>🏅 <b>Supercopa ${lg.short}:</b> ${wc.supercopa.a} ${scoreText({homeGoals:wc.supercopa.hg,awayGoals:wc.supercopa.ag,pens:wc.supercopa.pens})} ${wc.supercopa.b} → <b class="text-sky-300">${wc.supercopa.winner}</b></div></div>` : ''}
        ${wc.intercontinental ? `<div class="card-soft p-2.5 text-[11px] text-left"><div>🌍 <b>Mundial de Clubes:</b> ${wc.intercontinental.fA} ${scoreText({homeGoals:wc.intercontinental.hg,awayGoals:wc.intercontinental.ag,pens:wc.intercontinental.pens})} ${wc.intercontinental.fB} → <b class="text-amber-300">${wc.intercontinental.winner}</b></div></div>` : ''}
        <div class="feature story"><div class="kicker">TEMPORADA ${story.season} · ${story.pos}º LUGAR</div><h2>${story.wins} vitórias · ${story.pts} pontos</h2><p>${story.star} liderou o ataque com ${story.count} gols.</p></div>
        <button id="nextSeasonBtn" type="button" class="btn-primary w-full py-3 text-sm">Iniciar Próxima Temporada</button>
      </div>
    </div>
  `;
  document.getElementById('nextSeasonBtn').addEventListener('click', () => {
    if (isUserChamp) {
      userClub().cash += lg.prizeChamp;
      state.trophies.push({ season: state.season, name: `${lg.name} (${lg.seasonLabel})` });
    }
    // Return loaned players to their parent clubs
    state.clubs.forEach((c) => {
      const returning = c.players.filter((p) => p.loan && p.loan.fromClubId);
      returning.forEach((p) => {
        const parent = getClub(p.loan.fromClubId);
        if (parent && parent.id !== c.id) {
          c.players = c.players.filter((x) => x.id !== p.id);
          delete p.loan; p.starter = false;
          parent.players.push(p);
          autoPickStarters(c); autoPickStarters(parent);
          addNews(`🔁 Empréstimo encerrado: ${p.name} retornou ao ${parent.short}.`);
        } else {
          delete p.loan;
        }
      });
    });
    if (state.financeCenter && state.financeCenter.namingRightsSeasons > 0) state.financeCenter.namingRightsSeasons--;
    const qualified=qualifyNextSeason()
    endContracts(); state.season++;
    state.round = 0;
    state.clubs.forEach((c) => {
      c.stats = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
      c.players.forEach((p) => {
        p.age++; p.goals = 0; p.assists = 0; p.yellows = 0; p.reds = 0; p.cleanSheets = 0; p.matchesPlayed = 0; p.suspendedGames = 0; p.injury = null; p.stamina = 100;
        if (p.contract > 1) p.contract--;
        if (p.age <= 23 && p.ovr < p.potential) p.ovr = Math.min(p.potential, p.ovr+Math.round(rand(1,2)*state.rules.growth/100));
        else if (p.age >= 32) p.ovr = Math.max(60, p.ovr - rand(0, 1));
      });
    });
    const ids = leagueClubs().map((c) => c.id);
    state.fixtures = buildRoundRobin(ids);
    state.cup = buildCupBracket(ids);
    state.continental = qualified;
    state.worldCups={supercopa:null,intercontinental:null};
    for(const c of state.clubs){prepareClub(c);autoPickStarters(c); for(const p of c.players) p.value=calcMarketValue(p.ovr,p.age)}
    while(state.market.length<14)state.market.push(academy(userClub()));
    state.incomingOffers = [];
    state.transferFeed = [];
    root.classList.add('hidden'); root.innerHTML = '';
    addNews(`Temporada ${state.season} iniciada na ${lg.name}!`);
    saveGame(); uiState.viewRound = 1; uiState.tab = 'home'; renderApp();
  });
}

