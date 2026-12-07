// Hidden Easter-Egg Leaderboard Controller (Supabase Backend)
(function (global) {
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

    let currentSort = 'min_runs';

    const myPlayerId = localStorage.getItem('aarbbee_player_id_v1') || '';
    const myPlayerName = (localStorage.getItem('aarbbee_player_name') || '').trim();

    const isMe = (e) => {
      if (myPlayerId && e.playerId === myPlayerId) return true;
      if (myPlayerName && e.nickname && e.nickname.toLowerCase() === myPlayerName.toLowerCase()) return true;
      return false;
    };

    function setHeaderMode(unlocked) {
      if (refreshBtn) refreshBtn.style.display = unlocked ? 'inline-flex' : 'none';
      if (lockBtn) lockBtn.style.display = unlocked ? 'inline-flex' : 'none';
      if (headerTitle) {
        headerTitle.textContent = unlocked ? 'AARBEE CHRISTMAS LEADERBOARD' : 'SECRET CHRISTMAS STANDINGS';
      }
      if (headerSub) {
        headerSub.textContent = unlocked
          ? 'Verified Full Completions • Minimum Runs & Fastest Time'
          : 'Easter-Egg Access Only • Encrypted Verification';
      }
    }

    async function loadBoard() {
      if (refreshBtn) refreshBtn.disabled = true;
      rowsEl.innerHTML = '<p class="subtitle">Fetching latest standings...</p>';
      const res = await global.CampaignAPI.getLeaderboard(20, currentSort);
      if (refreshBtn) refreshBtn.disabled = false;

      if (res.unconfigured) {
        rowsEl.innerHTML = '<p class="subtitle">Supabase backend is not configured yet.</p>';
        return;
      }
      if (!res.ok) {
        rowsEl.innerHTML = `
          <p class="subtitle" style="color:#fda4af;">${escapeHtml(res.error || 'Could not load shared leaderboard.')}</p>
          <button type="button" class="btn-secondary btn-compact" id="lb-retry-btn">Try Again</button>
        `;
        document.getElementById('lb-retry-btn')?.addEventListener('click', loadBoard);
        return;
      }

      const entries = Array.isArray(res.entries) ? res.entries : [];
      if (entries.length === 0) {
        rowsEl.innerHTML = '<p class="subtitle">No completed full runs recorded yet. Defeat The Steel Guardian and reach AARBEE HQ to claim #1!</p>';
        return;
      }

      const myEntry = entries.find(isMe);
      const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean);
      const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

      rowsEl.innerHTML = `
        <div class="lb-meta-row">
          <div style="font-size:13px;color:#93c5fd;">
            Full Finishers: <strong style="color:#fde047;">${Number(res.totalEntries || entries.length)}</strong>
          </div>
          ${
            myEntry
              ? `<span class="lb-rank-pill gold">Your Rank: #${myEntry.rank} • ${formatRuns(myEntry.attemptsToComplete)} • ${global.CampaignAPI.formatMs(myEntry.totalTimeMs)}</span>`
              : myPlayerName
                ? `<span class="lb-rank-pill">Playing as ${escapeHtml(myPlayerName)} — complete the full run to rank!</span>`
                : ''
          }
        </div>

        <div class="lb-podium">
          ${podiumOrder
            .map((e) => {
              const runs = Number(e.attemptsToComplete || 1);
              return `
                <div class="lb-podium-card rank-${e.rank} ${isMe(e) ? 'is-me' : ''}">
                  <div class="lb-podium-medal">${medals[e.rank] || '🏅'}</div>
                  <div class="lb-podium-rank">RANK #${e.rank}</div>
                  <div class="lb-podium-name">${escapeHtml(e.nickname)}</div>
                  <div style="margin-bottom:6px;">
                    <span class="lb-runs-pill ${runs === 1 ? 'one-shot' : ''}">${formatRuns(runs)}</span>
                  </div>
                  <div class="lb-podium-time">${global.CampaignAPI.formatMs(e.totalTimeMs)}</div>
                  <div class="lb-podium-xp">⭐ ${Number(e.xp || 0).toLocaleString()} • <span class="lb-diff-tag">${escapeHtml(e.difficulty || 'normal')}</span></div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="lb-table-wrap">
          <table class="lb-table">
            <thead>
              <tr><th>Rank</th><th>Pilot</th><th>Runs to Clear</th><th>Difficulty</th><th>Time</th><th>Score</th><th>Completed</th></tr>
            </thead>
            <tbody>
              ${entries
                .map((e) => {
                  const runs = Number(e.attemptsToComplete || 1);
                  return `<tr class="${isMe(e) ? 'is-me' : ''}">
                    <td><strong>#${e.rank}</strong></td>
                    <td>${escapeHtml(e.nickname)}${isMe(e) ? '<span class="lb-you-tag">YOU</span>' : ''}</td>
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

    async function showUnlocked() {
      gateCard.style.display = 'none';
      boardCard.style.display = 'block';
      setHeaderMode(true);
      await loadBoard();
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
        loadBoard();
      });
    });

    unlockBtn?.addEventListener('click', tryUnlock);
    [keyInput, passInput].forEach((el) =>
      el?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryUnlock();
      })
    );
    refreshBtn?.addEventListener('click', () => {
      audio.playInteract();
      loadBoard();
    });
    lockBtn?.addEventListener('click', () => {
      audio.playInteract();
      global.LeaderboardAuth.lock();
      boardCard.style.display = 'none';
      gateCard.style.display = 'block';
      setHeaderMode(false);
      setTimeout(() => keyInput?.focus(), 40);
    });

    if (global.LeaderboardAuth.isUnlocked()) {
      showUnlocked();
    } else {
      setHeaderMode(false);
      setTimeout(() => keyInput?.focus(), 40);
    }
  });
})(window);
