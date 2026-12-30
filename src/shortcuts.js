// --- FUNCTIONAL MOD MENU (SANDBOX / CHEATS) ---
function quickMods() {
  if (!state) { showToast('Inicie ou carregue um save primeiro!', 'warn'); return; }
  ensureV8State();
  ensureV9State();
  ensureMarketState();
  const c = userClub();
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="card w-full max-w-[430px] p-4 space-y-3 border-amber-400/40">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <div>
            <div class="text-sm font-black text-amber-300">Atalhos de edição</div>
            <div class="text-[10px] text-slate-400">${c.name} • Caixa: ${formatMoney(c.cash)} • OVR ${calcTeamOvr(c)}</div>
          </div>
          <button id="closeModMenuBtn" type="button" class="btn-secondary px-2.5 py-1 text-xs">✕</button>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">💰 Caixa & Finanças</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-mod="cash_10" class="btn-secondary py-2 text-[11px]">+10 Milhões</button>
            <button type="button" data-mod="cash_50" class="btn-secondary py-2 text-[11px]">+50 Milhões</button>
            <button type="button" data-mod="cash_200" class="btn-gold py-2 text-[11px]">+200 Milhões</button>
            <button type="button" data-mod="cash_999" class="btn-primary py-2 text-[11px]">Caixa 999M</button>
          </div>
          <button type="button" data-mod="clear_debt" class="btn-secondary w-full py-1.5 text-[11px]">Quitar Dívida Bancária</button>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">⚡ Elenco & Atletas</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-mod="stamina_100" class="btn-secondary py-2 text-[11px]">Stamina 100%</button>
            <button type="button" data-mod="morale_100" class="btn-secondary py-2 text-[11px]">Moral 100%</button>
            <button type="button" data-mod="heal_all" class="btn-secondary py-2 text-[11px]">Curar & Liberar Todos</button>
            <button type="button" data-mod="renew_all" class="btn-secondary py-2 text-[11px]">Contratos 5 temp.</button>
            <button type="button" data-mod="ovr_plus3" class="btn-gold py-2 text-[11px]">+3 OVR no Elenco</button>
            <button type="button" data-mod="ovr_99" class="btn-primary py-2 text-[11px]">👑 Todos OVR 99</button>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">🏟️ Clube, Carreira & Mercado</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-mod="board_100" class="btn-secondary py-2 text-[11px]">Diretoria 100%</button>
            <button type="button" data-mod="dm_max" class="btn-secondary py-2 text-[11px]">DM Nível 5 (Máx)</button>
            <button type="button" data-mod="stad_15k" class="btn-secondary py-2 text-[11px]">Estádio +15.000</button>
            <button type="button" data-mod="clear_cards" class="btn-secondary py-2 text-[11px]">Zerar Cartões</button>
            <button type="button" data-mod="force_offer" class="btn-secondary py-2 text-[11px]">Gerar Proposta</button>
            <button type="button" data-mod="force_job" class="btn-secondary py-2 text-[11px]">Oferta de Emprego</button>
          </div>
        </div>

        <div class="space-y-1.5 pt-1 border-t border-white/10">
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-mod="sim_round" class="btn-secondary py-2 text-[11px]">⚡ Simular 1 Rodada</button>
            <button type="button" data-mod="end_season" class="btn-gold py-2 text-[11px]">🏁 Fim de Temporada</button>
          </div>
          <button id="closeModMenuBtn2" type="button" class="btn-secondary w-full py-2 text-xs">Fechar Mod Menu</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { root.classList.add('hidden'); root.innerHTML = ''; };
  document.getElementById('closeModMenuBtn').addEventListener('click', close);
  document.getElementById('closeModMenuBtn2').addEventListener('click', close);

  root.querySelectorAll('[data-mod]').forEach((b) => {
    b.addEventListener('click', () => {
      if(!checkpoint())return; const act = b.dataset.mod;
      const cl = userClub();
      if (act === 'cash_10') { cl.cash += 10000000; showToast('+10M adicionados ao caixa!', 'success'); }
      else if (act === 'cash_50') { cl.cash += 50000000; showToast('+50M adicionados ao caixa!', 'success'); }
      else if (act === 'cash_200') { cl.cash += 200000000; showToast('+200M adicionados ao caixa!', 'success'); }
      else if (act === 'cash_999') { cl.cash = 999000000; showToast('Caixa definido para 999M!', 'success'); }
      else if (act === 'clear_debt') { state.financeCenter.debt = 0; state.financeCenter.debtInstallment = 0; showToast('Dívida zerada!', 'success'); }
      else if (act === 'stamina_100') { cl.players.forEach((p) => { p.stamina = 100; }); showToast('Stamina 100% em todo elenco!', 'success'); }
      else if (act === 'morale_100') { cl.players.forEach((p) => { p.morale = 100; }); showToast('Moral 100% em todo elenco!', 'success'); }
      else if (act === 'heal_all') { cl.players.forEach((p) => { p.injury = null; p.suspendedGames = 0; }); autoPickStarters(cl); showToast('Todos curados e liberados!', 'success'); }
      else if (act === 'renew_all') { cl.players.forEach((p) => { p.contract = 5; }); showToast('Todos renovados por 5 temporadas!', 'success'); }
      else if (act === 'ovr_plus3') { cl.players.forEach((p) => { p.ovr = Math.min(99, p.ovr + 3); }); showToast('+3 OVR aplicado!', 'success'); }
      else if (act === 'ovr_99') { cl.players.forEach((p) => { p.ovr = 99; p.potential = 99; }); showToast('MODO DEUS: Todos OVR 99!', 'success'); }
      else if (act === 'board_100') { if (state.board) { state.board.confidence = 100; state.board.lowStreak = 0; state.board.lastMsg = 'Apoio total (Mod Menu).'; } showToast('Confiança da diretoria 100%!', 'success'); }
      else if (act === 'dm_max') { cl.medicalLevel = 5; showToast('Departamento Médico no Nível 5!', 'success'); }
      else if (act === 'stad_15k') { cl.capacity += 15000; showToast('Estádio ampliado +15.000 lugares!', 'success'); }
      else if (act === 'clear_cards') { cl.players.forEach((p) => { p.yellows = 0; p._lastSuspY=0; p.redPending=false; p.reds = 0; p.suspendedGames = 0; }); showToast('Cartões zerados!', 'success'); }
      else if (act === 'force_offer') {
        const target = pick(cl.players.filter(p=>!p.loan));
        const buyers = state.clubs.filter((x) => x.id !== cl.id && x.cash >= 1000000);
        if (target && buyers.length) {
          const buyer = buyers[Math.floor(Math.random() * buyers.length)];
          const offerFee = Math.round((target.value * 1.25) / 100000) * 100000;
          state.incomingOffers.unshift({ id: 'off_' + Math.random().toString(36).slice(2, 9), buyerId: buyer.id, playerId: target.id, offerFee, baseValue: target.value, roundCreated: state.round, expiresRound: state.round + 3, reason: 'Proposta especial (Mod Menu)', countered: false });
          updateMarketBadge();
          showToast(`Proposta de ${buyer.short} por ${target.name}!`, 'info');
        }
      } else if (act === 'force_job') {
        const cands = state.clubs.filter((x) => x.id !== cl.id).sort(() => Math.random() - 0.5);
        if (cands.length) {
          const jc = cands[0]; const jl = getLeague(jc.leagueId);
          state.jobOffers.unshift({ id: 'job_' + Math.random().toString(36).slice(2, 8), clubId: jc.id, leagueId: jc.leagueId, expiresRound: state.round + 4, salaryBoost: '+40%', note: `${jl.flag} ${jl.name} • Caixa ${formatMoney(jc.cash)}` });
          showToast(`Oferta de emprego de ${jc.name}!`, 'info');
        }
      } else if (act === 'sim_round') {
        if (state.round < state.totalRounds) {
          const fx = state.fixtures[state.round].find((f) => f.homeId === cl.id || f.awayId === cl.id);
          close();
          if (fx) simulateWholeRoundInstant(fx);
          return;
        } else { showToast('Temporada já encerrada!', 'warn'); }
      } else if (act === 'end_season') {
        close();
        skipTo(state.totalRounds);
        return;
      }
      SFX.cash(); saveGame(); renderApp(); quickMods();
    });
  });
}
