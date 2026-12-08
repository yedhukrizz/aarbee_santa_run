// Hidden Easter-Egg Leaderboard Controller (Server-Protected Supabase Backend)
(function (global) {
  const PAGE_SIZE = 25;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatRuns(n) {
    const count = Math.max(1, Number(n || 1));
    return count === 1 ? '🎯 1 Run' : `${count} Runs`;
  }

  function initDecor(audio) {
    const strip = document.getElementById('lb-lights-strip');
    if (strip && strip.childElementCount === 0) {
      const colors = ['red', 'green', 'gold', 'cyan'];
      for (let i = 0; i < 24; i++) {
        const bulb = document.createElement('span');
        bulb.className = `xmas-bulb ${colors[i % colors.length]}`;
        strip.appendChild(bulb);
      }
    }
    const canvas = document.getElementById('lb-snow-canvas');
    if (!canvas || audio?.reducedMotion) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const flakes = Array.from({ length: 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.4 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 0.6 + Math.random() * 1.0,
      a: 0.35 + Math.random() * 0.5
    }));
    const ctx = canvas.getContext('2d');
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.x += f.vx;
        f.y += f.vy;
        if (f.y > canvas.height + 6) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x < -6) f.x = canvas.width + 6;
        if (f.x > canvas.width + 6) f.x = -6;
        ctx.fillStyle = `rgba(224, 242, 254, ${f.a})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  window.addEventListener('DOMContentLoaded', () => {
    const audio = new global.AudioEngine();
    initDecor(audio);

    const gateCard = document.getElementById('lb-gate-card');
    const boardCard = document.getElementById('lb-board-card');
    const keyInput = document.getElementById('lb-key-input');
    const passInput = document.getElementById('lb-pass-input');
    const unlockBtn = document.getElementById('lb-unlock-btn');
    const gateErr = document.getElementById('lb-gate-error');
    const rowsEl = document.getElementById('lb-rows');
    const refreshBtn = document.getElementById('lb-refresh-btn');
    const lockBtn = document.getElementById('lb-lock-btn');
    const headerTitle = document.getElementById('lb-header-title');
    const headerSub = document.getElementById('lb-header-sub');
    const tabMin = document.getElementById('lb-tab-min');
    const tabFast = document.getElementById('lb-tab-fast');
    const searchInput = document.getElementById('lb-search-input');
    const searchClear = document.getElementById('lb-search-clear');
    const myRankIdInput = document.getElementById('lb-myrank-id');
    const myRankBtn = document.getElementById('lb-myrank-btn');
    const myRankBox = document.getElementById('lb-myrank-box');
    const moreWrap = document.getElementById('lb-more-wrap');
    const loadMoreBtn = document.getElementById('lb-load-more');

    let currentSort = 'min_runs';
    let currentSearch = '';
    let loadedEntries = [];
    let totalEntries = 0;
    let myRankData = null;

    const getActivePlayerId = () => {
      const rem = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
      return rem ? rem.playerId : '';
    };

    const remembered = global.CampaignAPI ? global.CampaignAPI.getRememberedPlayer() : null;
    if (remembered && myRankIdInput) {
      myRankIdInput.value = remembered.playerId;
    }

    function setHeaderMode(unlocked) {
      if (refreshBtn) refreshBtn.style.display = unlocked ? 'inline-flex' : 'none';
      if (lockBtn) lockBtn.style.display = unlocked ? 'inline-flex' : 'none';
      if (headerTitle) {
        headerTitle.textContent = unlocked ? 'AARBEE CHRISTMAS LEADERBOARD' : 'SECRET CHRISTMAS STANDINGS';
      }
      if (headerSub) {
        headerSub.textContent = unlocked
          ? 'Verified Full Completions • Minimum Runs & Fastest Time'
          : 'Easter-Egg Access Only • Server Verification';
      }
    }

    function showLocked() {
      if (boardCard) boardCard.style.display = 'none';
      if (gateCard) gateCard.style.display = 'block';
      setHeaderMode(false);
      setTimeout(() => keyInput?.focus(), 40);
    }

    function renderMyRankBox(res, checkedId) {
      if (!myRankBox) return;
      if (!res || !res.ok) {
        myRankBox.style.display = 'block';
        myRankBox.textContent = (res && res.error) || 'Could not look up rank.';
        return;
      }
      myRankBox.style.display = 'block';
      if (!res.found || !res.entry) {
        myRankBox.textContent = `Employee ID ${escapeHtml(checkedId)} has not recorded a full win yet (Total finishers: ${Number(res.totalPlayers || 0)}).`;
        return;
      }
      const e = res.entry;
      myRankBox.innerHTML = `Your Standing: <strong>#${e.rank}</strong> of ${Number(res.totalPlayers || e.rank)} • ${escapeHtml(e.nickname)} • ${formatRuns(e.attemptsToComplete)} • ${global.CampaignAPI.formatMs(e.totalTimeMs)} • ⭐ ${Number(e.xp || 0).toLocaleString()}`;
    }

    function renderEntries() {
      if (loadedEntries.length === 0) {
        rowsEl.innerHTML = currentSearch
          ? `<p class="subtitle">No finishers matched "${escapeHtml(currentSearch)}".</p>`
          : '<p class="subtitle">No completed full runs recorded yet. Defeat The Steel Guardian and reach AARBEE HQ to claim #1!</p>';
        return;
      }

      const showPodium = !currentSearch && loadedEntries.length > 0;
      const podiumOrder = showPodium ? [loadedEntries[1], loadedEntries[0], loadedEntries[2]].filter(Boolean) : [];
      const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

      rowsEl.innerHTML = `
        <div class="lb-meta-row">
          <div style="font-size:13px;color:#93c5fd;">
            Full Finishers: <strong style="color:#fde047;">${Number(totalEntries || loadedEntries.length)}</strong>
            ${currentSearch ? ` • Showing matches for "${escapeHtml(currentSearch)}"` : ''}
          </div>
          ${
            myRankData
              ? `<span class="lb-rank-pill gold">Your Rank: #${myRankData.rank} • ${formatRuns(myRankData.attemptsToComplete)} • ${global.CampaignAPI.formatMs(myRankData.totalTimeMs)}</span>`
              : ''
          }
        </div>

        ${
          showPodium
            ? `<div class="lb-podium">
                ${podiumOrder
                  .map((e) => {
                    const runs = Number(e.attemptsToComplete || 1);
                    return `
                      <div class="lb-podium-card rank-${e.rank} ${e.isYou ? 'is-me' : ''}">
                        <div class="lb-podium-medal">${medals[e.rank] || '🏅'}</div>
                        <div class="lb-podium-rank">RANK #${e.rank}</div>
                        <div class="lb-podium-name">${escapeHtml(e.nickname)}${e.isYou ? ' (YOU)' : ''}</div>
                        <div style="margin-bottom:6px;">
                          <span class="lb-runs-pill ${runs === 1 ? 'one-shot' : ''}">${formatRuns(runs)}</span>
                        </div>
                        <div class="lb-podium-time">${global.CampaignAPI.formatMs(e.totalTimeMs)}</div>
                        <div class="lb-podium-xp">⭐ ${Number(e.xp || 0).toLocaleString()} • <span class="lb-diff-tag">${escapeHtml(e.difficulty || 'normal')}</span></div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : ''
        }

        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead>
              <tr><th>Rank</th><th>Player</th><th>Runs to Clear</th><th>Difficulty</th><th>Time</th><th>Score</th><th>Completed</th></tr>
            </thead>
            <tbody>
              ${loadedEntries
                .map((e) => {
                  const runs = Number(e.attemptsToComplete || 1);
                  return `<tr class="${e.isYou ? 'is-me' : ''}">
                    <td><strong>#${e.rank}</strong></td>
                    <td>${escapeHtml(e.nickname)}${e.isYou ? '<span class="lb-you-tag">YOU</span>' : ''}</td>
                    <td><span class="lb-runs-pill ${runs === 1 ? 'one-shot' : ''}">${formatRuns(runs)}</span></td>
                    <td><span class="lb-diff-tag">${escapeHtml(e.difficulty || 'normal')}</span></td>
                    <td><code>${global.CampaignAPI.formatMs(e.totalTimeMs)}</code></td>
                    <td>⭐ ${Number(e.xp || 0).toLocaleString()}</td>
                    <td>${escapeHtml(formatDate(e.completedAt))}</td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    async function loadBoard(append = false) {
      if (refreshBtn) refreshBtn.disabled = true;
      if (loadMoreBtn) loadMoreBtn.disabled = true;

      if (!append) {
        loadedEntries = [];
        rowsEl.innerHTML = '<p class="subtitle">Fetching latest standings...</p>';
        if (moreWrap) moreWrap.style.display = 'none';
      }

      const activeId = getActivePlayerId() || (myRankIdInput?.value || '').trim();
      const res = await global.CampaignAPI.getLeaderboard({
        limit: PAGE_SIZE,
        offset: append ? loadedEntries.length : 0,
        sort: currentSort,
        search: currentSearch,
        playerId: activeId,
      });

      if (refreshBtn) refreshBtn.disabled = false;
      if (loadMoreBtn) loadMoreBtn.disabled = false;

      if (res && res.unauthorized) {
        if (gateErr) gateErr.textContent = res.error || 'Session expired. Please unlock again.';
        showLocked();
        return;
      }

      if (res.unconfigured) {
        rowsEl.innerHTML = '<p class="subtitle">Supabase backend is not configured yet.</p>';
        return;
      }
      if (!res.ok) {
        rowsEl.innerHTML = `
          <p class="subtitle" style="color:#fda4af;">${escapeHtml(res.error || 'Could not load shared leaderboard.')}</p>
          <button type="button" class="btn-secondary btn-compact" id="lb-retry-btn">Try Again</button>
        `;
        document.getElementById('lb-retry-btn')?.addEventListener('click', () => loadBoard(false));
        return;
      }

      const incoming = Array.isArray(res.entries) ? res.entries : [];
      loadedEntries = append ? loadedEntries.concat(incoming) : incoming;
      totalEntries = Number(res.totalEntries || loadedEntries.length);
      if (res.myRank !== undefined) {
        myRankData = res.myRank || null;
      }

      renderEntries();
      if (moreWrap) {
        moreWrap.style.display = res.hasMore ? 'block' : 'none';
      }
    }

    async function lookupMyRank() {
      const pid = (myRankIdInput?.value || '').replace(/\D/g, '').slice(0, 4);
      if (myRankIdInput) myRankIdInput.value = pid;
      if (!global.CampaignAPI.isValidEmployeeId(pid)) {
        if (myRankBox) {
          myRankBox.style.display = 'block';
          myRankBox.textContent = 'Enter a 4-digit Employee ID to check your rank.';
        }
        return;
      }
      if (myRankBtn) myRankBtn.disabled = true;
      const res = await global.CampaignAPI.getMyRank(pid);
      if (myRankBtn) myRankBtn.disabled = false;
      renderMyRankBox(res, pid);
    }

    async function showUnlocked() {
      gateCard.style.display = 'none';
      boardCard.style.display = 'block';
      setHeaderMode(true);
      await loadBoard(false);
    }

    async function tryUnlock() {
      audio.init();
      unlockBtn.disabled = true;
      const res = await global.LeaderboardAuth.verify(keyInput.value, passInput.value);
      unlockBtn.disabled = false;
      if (!res.ok) {
        audio.playQuizWrong();
        gateErr.textContent = res.error;
        return;
      }
      audio.playCelebration();
      gateErr.textContent = '';
      await showUnlocked();
    }

    [tabMin, tabFast].forEach((tab) => {
      tab?.addEventListener('click', () => {
        const nextSort = tab.dataset.sort || 'min_runs';
        if (nextSort === currentSort) return;
        audio.playInteract();
        currentSort = nextSort;
        tabMin?.classList.toggle('active', currentSort === 'min_runs');
        tabFast?.classList.toggle('active', currentSort === 'fastest');
        loadBoard(false);
      });
    });

    let searchTimer = null;
    searchInput?.addEventListener('input', () => {
      const val = searchInput.value.trim();
      if (searchClear) searchClear.style.display = val ? 'inline-flex' : 'none';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        currentSearch = val;
        loadBoard(false);
      }, 300);
    });
    searchClear?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      searchClear.style.display = 'none';
      currentSearch = '';
      loadBoard(false);
    });

    myRankIdInput?.addEventListener('input', () => {
      myRankIdInput.value = myRankIdInput.value.replace(/\D/g, '').slice(0, 4);
    });
    myRankIdInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') lookupMyRank();
    });
    myRankBtn?.addEventListener('click', () => {
      audio.playInteract();
      lookupMyRank();
    });

    loadMoreBtn?.addEventListener('click', () => {
      audio.playInteract();
      loadBoard(true);
    });

    unlockBtn?.addEventListener('click', tryUnlock);
    [keyInput, passInput].forEach((el) =>
      el?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryUnlock();
      })
    );
    refreshBtn?.addEventListener('click', () => {
      audio.playInteract();
      loadBoard(false);
    });
    lockBtn?.addEventListener('click', () => {
      audio.playInteract();
      global.LeaderboardAuth.lock();
      showLocked();
    });

    if (global.LeaderboardAuth.isUnlocked()) {
      showUnlocked();
    } else {
      setHeaderMode(false);
      setTimeout(() => keyInput?.focus(), 40);
    }
  });
})(window);
