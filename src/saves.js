function getEmptySaveStore() {
  return {
    autoSaveEnabled: true,
    activeSlot: 'auto',
    lastAutoSavedAt: null,
    slots: { auto: null, slot1: null, slot2: null, slot3: null },
  };
}

function getSaveStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.slots) {
        return {
          autoSaveEnabled: parsed.autoSaveEnabled !== false,
          activeSlot: parsed.activeSlot || 'auto',
          lastAutoSavedAt: parsed.lastAutoSavedAt || null,
          slots: {
            auto: parsed.slots.auto || null,
            slot1: parsed.slots.slot1 || null,
            slot2: parsed.slots.slot2 || null,
            slot3: parsed.slots.slot3 || null,
          },
        };
      }
    }
  } catch (e) {}
  return getEmptySaveStore();
}

function persistSaveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch (e) {
    showToast('Armazenamento cheio! Exporte seu save em .json.', 'error');
    return false;
  }
}

function buildSaveEntry(gameState) {
  const club = gameState.clubs.find((c) => c.id === gameState.userClubId);
  const lg = getLeague(gameState.activeLeagueId);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return {
    savedAt: now.toISOString(),
    savedLabel: `${pad(now.getDate())}/${pad(now.getMonth() + 1)} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
    savedTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    clubId: gameState.userClubId,
    clubName: club ? club.name : 'Clube',
    clubShort: club ? club.short : 'CLB',
    primary: club ? club.primary : '#10b981',
    secondary: club ? club.secondary : '#09090b',
    accent: club ? club.accent : '#ffffff',
    style: club ? club.style : 'solid',
    leagueFlag: lg.flag,
    leagueName: lg.name,
    seasonLabel: lg.seasonLabel,
    season: gameState.season,
    round: Math.min(gameState.round + 1, gameState.totalRounds),
    totalRounds: gameState.totalRounds,
    data: pack(gameState),
  };
}

function saveGame(forceSlot = null) {
  if (!state) return false;
  state.version = GAME_VERSION;
  const store = getSaveStore();
  if (forceSlot) {
    const entry = buildSaveEntry(state);
    store.slots[forceSlot] = entry;
    store.activeSlot = forceSlot;
    if (forceSlot === 'auto') store.lastAutoSavedAt = entry.savedTime;
    return persistSaveStore(store);
  }
  if (!store.autoSaveEnabled) return false;
  const entry = buildSaveEntry(state);
  store.slots.auto = entry;
  store.activeSlot = 'auto';
  store.lastAutoSavedAt = entry.savedTime;
  return persistSaveStore(store);
}

function loadSlot(slotId) {
  const store = getSaveStore();
  const entry = store.slots[slotId];
  if(!entry?.data)return null
  try {return validateCareer(unpack(entry.data))}
  catch {showToast('Não foi possível abrir esta carreira.', 'error');return null}
}

function deleteSlot(slotId) {
  const store = getSaveStore();
  store.slots[slotId] = null;
  persistSaveStore(store);
}

function getMostRecentSlot() {
  const store = getSaveStore();
  let bestId = null;
  let bestTs = '';
  SAVE_SLOT_IDS.forEach((id) => {
    const entry = store.slots[id];
    if (entry && entry.savedAt && entry.savedAt > bestTs) {
      bestTs = entry.savedAt;
      bestId = id;
    }
  });
  return bestId ? { id: bestId, entry: store.slots[bestId] } : null;
}

function loadGame() {
  const latest = getMostRecentSlot();
  if (!latest) return null;
  return loadSlot(latest.id) || SAVE_SLOT_IDS.filter(id=>id!==latest.id).map(loadSlot).find(Boolean) || null;
}

function openSavesModal() {
  const store = getSaveStore();
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  const slotMeta = [
    { id: 'auto', title: 'Auto-Save', icon: '⚡', desc: 'Salva sozinho após jogos, transferências e decisões.' },
    { id: 'slot1', title: 'Slot Manual 1', icon: '1️⃣', desc: 'Salve manualmente quando quiser.' },
    { id: 'slot2', title: 'Slot Manual 2', icon: '2️⃣', desc: 'Ideal para testar táticas ou outra liga.' },
    { id: 'slot3', title: 'Slot Manual 3', icon: '3️⃣', desc: 'Slot extra de backup da carreira.' },
  ];
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="card w-full max-w-[430px] max-h-[88dvh] overflow-y-auto p-4 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-base font-black text-white">💾 Salvar & Carregar</h2>
            <p class="text-[11px] text-emerald-200/75">Escolha um slot manual ou use o auto-save.</p>
          </div>
          <button id="closeSavesModal" type="button" class="w-8 h-8 rounded-xl bg-white/10 text-white text-sm font-bold">✕</button>
        </div>
        <div class="card-soft p-3 flex items-center justify-between gap-3">
          <div>
            <div class="text-xs font-extrabold text-white">Auto-Save Automático</div>
            <div class="text-[10px] text-emerald-200/75">${store.autoSaveEnabled ? (store.lastAutoSavedAt ? `Ativado • Último às ${store.lastAutoSavedAt}` : 'Ativado • Aguardando ação') : 'Desativado • Apenas salvamento manual'}</div>
          </div>
          <button id="toggleAutoSaveBtn" type="button" class="px-3 py-1.5 rounded-xl text-[11px] font-black transition ${store.autoSaveEnabled ? 'bg-emerald-500 text-emerald-950' : 'bg-white/15 text-white'}">${store.autoSaveEnabled ? 'LIGADO' : 'DESLIGADO'}</button>
        </div>
        <div class="space-y-2.5">
          ${slotMeta.map((m) => {
            const entry = store.slots[m.id];
            const isManual = m.id !== 'auto';
            return `
              <div class="p-3 rounded-2xl bg-black/30 border ${entry ? 'border-emerald-400/30' : 'border-white/10'} space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    ${entry ? renderCrest({ primary: entry.primary, secondary: entry.secondary, accent: entry.accent, style: entry.style, short: entry.clubShort }, 34) : `<div class="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-base shrink-0">${m.icon}</div>`}
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-white truncate">${m.title}${entry ? ` • ${entry.clubName}` : ' — Vazio'}</div>
                      <div class="text-[10px] text-emerald-200/75 truncate">${entry ? `${entry.leagueFlag} ${entry.leagueName} • Temp. ${entry.season} • R${entry.round}/${entry.totalRounds}` : m.desc}</div>
                      ${entry ? `<div class="text-[10px] text-amber-300/90 font-semibold">Salvo em ${entry.savedLabel}</div>` : ''}
                    </div>
                  </div>
                </div>
                <div class="grid ${entry ? (state ? 'grid-cols-3' : 'grid-cols-2') : (state ? 'grid-cols-1' : 'grid-cols-1')} gap-1.5">
                  ${state ? `<button type="button" data-save-slot="${m.id}" class="btn-primary py-1.5 text-[11px]">${entry ? 'Sobrescrever' : (isManual ? 'Salvar aqui' : 'Salvar agora')}</button>` : ''}
                  ${entry ? `<button type="button" data-load-slot="${m.id}" class="btn-secondary py-1.5 text-[11px]">Carregar</button>` : ''}
                  ${entry ? `<button type="button" data-del-slot="${m.id}" class="py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-[11px] font-bold">Apagar</button>` : (!state ? `<div class="text-center text-[10px] text-white/40 py-1">Inicie uma carreira para salvar</div>` : '')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
          <button id="modalExportBtn" type="button" class="btn-secondary py-2 text-xs" ${!state ? 'disabled' : ''}>📤 Exportar .json</button>
          <button id="modalImportBtn" type="button" class="btn-secondary py-2 text-xs">📥 Importar .json</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('closeSavesModal').addEventListener('click', () => {
    root.classList.add('hidden'); root.innerHTML = '';
  });
  document.getElementById('toggleAutoSaveBtn').addEventListener('click', () => {
    const st = getSaveStore();
    st.autoSaveEnabled = !st.autoSaveEnabled;
    persistSaveStore(st);
    showToast(`Auto-save ${st.autoSaveEnabled ? 'ATIVADO' : 'DESATIVADO'}!`, 'info');
    openSavesModal();
  });
  root.querySelectorAll('[data-save-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.saveSlot;
      if (saveGame(id)) {
        SFX.click();
        showToast(`Salvo em ${id === 'auto' ? 'Auto-Save' : id.toUpperCase()}!`, 'success');
        openSavesModal();
      }
    });
  });
  root.querySelectorAll('[data-load-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const loaded = loadSlot(btn.dataset.loadSlot);
      if (loaded) {
        state = loaded;
        uiState.tab = 'home';
        uiState.viewRound = Math.min(state.round + 1, state.totalRounds);
        root.classList.add('hidden'); root.innerHTML = '';
        SFX.click();
        showToast(`Carregado: ${userClub().name}!`, 'success');
        renderApp();
      }
    });
  });
  root.querySelectorAll('[data-del-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if(!confirm('Apagar esta carreira salva?'))return; deleteSlot(btn.dataset.delSlot);
      showToast('Slot apagado.', 'info');
      openSavesModal();
    });
  });
  document.getElementById('modalExportBtn').addEventListener('click', () => {
    if (!state) return;
    exportJSON(state);
  });
  document.getElementById('modalImportBtn').addEventListener('click', () => {
    document.getElementById('importFileInput').click();
  });
}

