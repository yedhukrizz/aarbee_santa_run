// Server-Protected Admin Console Controller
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
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function csvCell(val) {
    let s = String(val === null || val === undefined ? '' : val);
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  }

  window.addEventListener('DOMContentLoaded', () => {
    const loginCard = document.getElementById('adm-login-card');
    const dashboardEl = document.getElementById('adm-dashboard');
    const topActions = document.getElementById('adm-top-actions');
    const serverInfo = document.getElementById('adm-server-info');

    const userInput = document.getElementById('adm-user');
    const passInput = document.getElementById('adm-pass');
    const loginBtn = document.getElementById('adm-login-btn');
    const loginErr = document.getElementById('adm-login-err');

    const toggleGameBtn = document.getElementById('adm-toggle-game');
    const exportBtn = document.getElementById('adm-export-csv');
    const refreshBtn = document.getElementById('adm-refresh');
    const logoutBtn = document.getElementById('adm-logout');

    const statGameSwitch = document.getElementById('stat-game-switch');
    const statHours = document.getElementById('stat-hours');
    const statPlayers = document.getElementById('stat-players');
    const statFlagged = document.getElementById('stat-flagged');

    const top10Body = document.getElementById('adm-top10-body');
    const playersBody = document.getElementById('adm-players-body');
    const auditBody = document.getElementById('adm-audit-body');
    const searchInput = document.getElementById('adm-search');
    const filterFlaggedBtn = document.getElementById('adm-filter-flagged');
    const actionMsg = document.getElementById('adm-action-msg');

    let dashData = null;
    let flaggedOnly = false;
    let searchTerm = '';

    function showLogin(msg = '') {
      loginCard.style.display = 'block';
      dashboardEl.style.display = 'none';
      topActions.style.display = 'none';
      if (loginErr) loginErr.textContent = msg;
      setTimeout(() => userInput?.focus(), 40);
    }

    function showDashboard() {
      loginCard.style.display = 'none';
      dashboardEl.style.display = 'block';
      topActions.style.display = 'flex';
    }

    function renderPlayers() {
      if (!dashData) return;
      const all = Array.isArray(dashData.players) ? dashData.players : [];
      const filtered = all.filter((p) => {
        const flags = Array.isArray(p.flags) ? p.flags : [];
        if (flaggedOnly && flags.length === 0) return false;
        if (searchTerm) {
          const hay = `${p.playerId || ''} ${p.nickname || ''}`.toLowerCase();
          if (!hay.includes(searchTerm.toLowerCase())) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        playersBody.innerHTML = '<tr><td colspan="9" style="color:#94a3b8;text-align:center;">No matching employees.</td></tr>';
        return;
      }

      playersBody.innerHTML = filtered
        .map((p) => {
          const flags = Array.isArray(p.flags) ? p.flags : [];
          const flagHtml = flags.length
            ? flags
                .map((f) => `<span class="adm-flag ${f === 'MULTI_DEVICE' || f === 'HIGH_ATTEMPTS' ? 'warn' : ''}">${escapeHtml(f)}</span>`)
                .join('')
            : '<span style="color:#4ade80;font-size:12px;">Clean</span>';
          const bestTime = p.bestTimeMs ? global.CampaignAPI.formatMs(p.bestTimeMs) : '—';
          const pidEsc = escapeHtml(p.playerId);
          return `<tr class="${p.disabled ? 'disabled-row' : ''}">
            <td><strong>${pidEsc}</strong></td>
            <td>${escapeHtml(p.nickname)}${p.disabled ? ' <span class="adm-flag">DISABLED</span>' : ''}</td>
            <td>${Number(p.attempts || 0)}</td>
            <td>${Number(p.wins || 0)}</td>
            <td><code>${bestTime}</code></td>
            <td>${Number(p.devices || 0)}</td>
            <td>${escapeHtml(formatDate(p.lastSeenAt))}</td>
            <td>${flagHtml}</td>
            <td>
              <button class="adm-btn" data-act="reset" data-id="${pidEsc}" type="button">Reset Attempts</button>
              <button class="adm-btn ${p.disabled ? 'on' : 'off'}" data-act="toggle" data-disabled="${p.disabled ? '1' : '0'}" data-id="${pidEsc}" type="button">${p.disabled ? 'Enable' : 'Disable'}</button>
              <button class="adm-btn danger" data-act="delete" data-id="${pidEsc}" type="button">Delete</button>
            </td>
          </tr>`;
        })
        .join('');
    }

    function renderDashboard(data) {
      dashData = data;
      const enabled = Boolean(data.gameEnabled);
      const within = Boolean(data.withinHours);

      if (serverInfo) {
        serverInfo.textContent = `Server IST: ${data.serverIst || '—'} • ${within ? 'Inside Hours (6:30 AM–1:30 AM)' : 'Outside Hours'}`;
      }
      if (toggleGameBtn) {
        toggleGameBtn.textContent = enabled ? 'Game: ON (Click to Pause)' : 'Game: OFF (Click to Enable)';
        toggleGameBtn.classList.toggle('on', enabled);
        toggleGameBtn.classList.toggle('off', !enabled);
      }
      if (statGameSwitch) {
        statGameSwitch.textContent = enabled ? 'ON' : 'OFF';
        statGameSwitch.style.color = enabled ? '#4ade80' : '#fb7185';
      }
      if (statHours) {
        statHours.textContent = within ? 'OPEN' : 'CLOSED';
        statHours.style.color = within ? '#4ade80' : '#fbbf24';
      }

      const players = Array.isArray(data.players) ? data.players : [];
      const flaggedCount = players.filter((p) => Array.isArray(p.flags) && p.flags.length > 0).length;
      if (statPlayers) statPlayers.textContent = String(players.length);
      if (statFlagged) statFlagged.textContent = String(flaggedCount);

      const top10 = Array.isArray(data.top10) ? data.top10 : [];
      top10Body.innerHTML = top10.length
        ? top10
            .map(
              (r) => `<tr>
                <td><strong>#${r.rank}</strong></td>
                <td>${escapeHtml(r.playerId)}</td>
                <td>${escapeHtml(r.nickname)}</td>
                <td>${Number(r.attemptsToComplete || 1)}</td>
                <td><code>${global.CampaignAPI.formatMs(r.bestTimeMs)}</code></td>
                <td>⭐ ${Number(r.bestXp || 0).toLocaleString()}</td>
                <td>${escapeHtml(r.difficulty)}</td>
                <td>${escapeHtml(formatDate(r.completedAt))}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="8" style="color:#94a3b8;text-align:center;">No completed runs yet.</td></tr>';

      const audit = Array.isArray(data.auditEvents) ? data.auditEvents : [];
      auditBody.innerHTML = audit.length
        ? audit
            .map(
              (a) => `<tr>
                <td>${escapeHtml(formatDate(a.createdAt))}</td>
                <td><span class="adm-flag">${escapeHtml(a.eventType)}</span></td>
                <td>${escapeHtml(a.playerId || '—')}</td>
                <td><code>${escapeHtml(a.deviceTag || '—')}</code></td>
                <td style="white-space:normal;max-width:420px;">${escapeHtml(a.detail || '')}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="5" style="color:#94a3b8;text-align:center;">No flagged events recorded.</td></tr>';

      renderPlayers();
    }

    async function loadDashboard() {
      if (refreshBtn) refreshBtn.disabled = true;
      if (actionMsg) actionMsg.textContent = '';
      const res = await global.AdminAPI.getDashboard();
      if (refreshBtn) refreshBtn.disabled = false;
      if (!res || !res.ok) {
        if (res && res.unauthorized) {
          showLogin(res.error || 'Admin session expired.');
        } else if (actionMsg) {
          actionMsg.textContent = (res && res.error) || 'Failed to load dashboard.';
        }
        return;
      }
      showDashboard();
      renderDashboard(res);
    }

    async function tryLogin() {
      loginBtn.disabled = true;
      loginErr.textContent = '';
      const res = await global.AdminAPI.login(userInput.value, passInput.value);
      loginBtn.disabled = false;
      if (!res || !res.ok) {
        loginErr.textContent = (res && res.error) || 'Invalid credentials.';
        return;
      }
      passInput.value = '';
      await loadDashboard();
    }

    loginBtn?.addEventListener('click', tryLogin);
    [userInput, passInput].forEach((el) =>
      el?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') tryLogin();
      })
    );

    refreshBtn?.addEventListener('click', loadDashboard);

    logoutBtn?.addEventListener('click', async () => {
      await global.AdminAPI.logout();
      showLogin('Logged out.');
    });

    toggleGameBtn?.addEventListener('click', async () => {
      if (!dashData) return;
      const next = !dashData.gameEnabled;
      toggleGameBtn.disabled = true;
      const res = await global.AdminAPI.setGameEnabled(next);
      toggleGameBtn.disabled = false;
      if (res && res.ok) {
        await loadDashboard();
      } else if (actionMsg) {
        actionMsg.textContent = (res && res.error) || 'Failed to update game switch.';
      }
    });

    searchInput?.addEventListener('input', () => {
      searchTerm = searchInput.value.trim();
      renderPlayers();
    });

    filterFlaggedBtn?.addEventListener('click', () => {
      flaggedOnly = !flaggedOnly;
      filterFlaggedBtn.textContent = `Flagged Only: ${flaggedOnly ? 'ON' : 'OFF'}`;
      filterFlaggedBtn.classList.toggle('off', flaggedOnly);
      renderPlayers();
    });

    playersBody?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      const pid = btn.dataset.id;
      if (!pid) return;

      if (act === 'reset') {
        if (!window.confirm(`Reset attempts for Employee ID ${pid}?`)) return;
        btn.disabled = true;
        const res = await global.AdminAPI.resetAttempts(pid);
        btn.disabled = false;
        if (!res || !res.ok) {
          if (actionMsg) actionMsg.textContent = res?.error || 'Reset failed.';
          return;
        }
        await loadDashboard();
      } else if (act === 'toggle') {
        const nextDisabled = btn.dataset.disabled !== '1';
        btn.disabled = true;
        const res = await global.AdminAPI.togglePlayerDisabled(pid, nextDisabled);
        btn.disabled = false;
        if (!res || !res.ok) {
          if (actionMsg) actionMsg.textContent = res?.error || 'Update failed.';
          return;
        }
        await loadDashboard();
      } else if (act === 'delete') {
        if (!window.confirm(`Permanently DELETE Employee ID ${pid} and all their runs/scores?`)) return;
        btn.disabled = true;
        const res = await global.AdminAPI.deletePlayer(pid);
        btn.disabled = false;
        if (!res || !res.ok) {
          if (actionMsg) actionMsg.textContent = res?.error || 'Delete failed.';
          return;
        }
        await loadDashboard();
      }
    });

    exportBtn?.addEventListener('click', () => {
      if (!dashData || !Array.isArray(dashData.players)) return;
      const headers = [
        'EmployeeID',
        'Nickname',
        'Disabled',
        'Attempts',
        'Wins',
        'FirstWinAttempts',
        'BestTimeMs',
        'BestTimeFormatted',
        'BestXP',
        'Devices',
        'Flags',
        'LastSeenAt',
        'CreatedAt',
      ];
      const rows = dashData.players.map((p) => [
        p.playerId,
        p.nickname,
        p.disabled ? 'YES' : 'NO',
        p.attempts || 0,
        p.wins || 0,
        p.firstWinAttempts || '',
        p.bestTimeMs || '',
        p.bestTimeMs ? global.CampaignAPI.formatMs(p.bestTimeMs) : '',
        p.bestXp || 0,
        p.devices || 0,
        Array.isArray(p.flags) ? p.flags.join('|') : '',
        p.lastSeenAt || '',
        p.createdAt || '',
      ]);
      const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      a.href = url;
      a.download = `aarbee-santa-backup-${stamp}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    if (global.AdminAPI && global.AdminAPI.isLoggedIn()) {
      loadDashboard();
    } else {
      showLogin();
    }
  });
})(window);
