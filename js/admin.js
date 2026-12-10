// Advanced Server-Protected Admin Console Controller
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

  function formatMs(ms) {
    if (ms === null || ms === undefined) return '—';
    return global.CampaignAPI ? global.CampaignAPI.formatMs(ms) : `${ms}ms`;
  }

  function csvCell(val) {
    let s = String(val === null || val === undefined ? '' : val);
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function statusBadge(status) {
    if (status === 'COMPLETED') return '<span class="adm-flag ok">COMPLETED</span>';
    if (status === 'FAILED') return '<span class="adm-flag">FAILED</span>';
    return '<span class="adm-flag info">ACTIVE</span>';
  }

  function renderFlagPills(flags) {
    const list = Array.isArray(flags) ? flags : [];
    if (list.length === 0) return '<span class="adm-flag ok">Clean</span>';
    return list
      .map((f) => {
        const cls = f === 'MULTI_DEVICE' || f === 'HIGH_ATTEMPTS' ? 'warn' : '';
        return `<span class="adm-flag ${cls}">${escapeHtml(f)}</span>`;
      })
      .join('');
  }

  window.addEventListener('DOMContentLoaded', () => {
    const loginCard = document.getElementById('adm-login-card');
    const dashboardEl = document.getElementById('adm-dashboard');
    const topActions = document.getElementById('adm-top-actions');
    const serverInfo = document.getElementById('adm-server-info');
    const actionMsg = document.getElementById('adm-action-msg');

    const userInput = document.getElementById('adm-user');
    const passInput = document.getElementById('adm-pass');
    const loginBtn = document.getElementById('adm-login-btn');
    const loginErr = document.getElementById('adm-login-err');

    const toggleGameBtn = document.getElementById('adm-toggle-game');
    const autoRefreshSel = document.getElementById('adm-autorefresh');
    const exportBtn = document.getElementById('adm-export-csv');
    const refreshBtn = document.getElementById('adm-refresh');
    const logoutBtn = document.getElementById('adm-logout');

    // Tabs
    const tabBtns = Array.from(document.querySelectorAll('.adm-tab-btn'));
    const tabPanes = Array.from(document.querySelectorAll('.adm-tab-pane'));
    const badgePlayers = document.getElementById('badge-players');
    const badgeSelectedPlayer = document.getElementById('badge-selected-player');
    const badgeRuns = document.getElementById('badge-runs');
    const badgeAudit = document.getElementById('badge-audit');

    // Overview elements
    const statGameSwitch = document.getElementById('stat-game-switch');
    const statHours = document.getElementById('stat-hours');
    const statHoursSub = document.getElementById('stat-hours-sub');
    const statNextReset = document.getElementById('stat-next-reset');
    const statPlayers = document.getElementById('stat-players');
    const statRegToday = document.getElementById('stat-reg-today');
    const statActiveToday = document.getElementById('stat-active-today');
    const statOnlineNow = document.getElementById('stat-online-now');
    const statActiveNow = document.getElementById('stat-active-now');
    const statRunsToday = document.getElementById('stat-runs-today');
    const statRunsSplit = document.getElementById('stat-runs-split');
    const statBlockedToday = document.getElementById('stat-blocked-today');
    const statLimitLabel = document.getElementById('stat-limit-label');
    const statFlagged = document.getElementById('stat-flagged');
    const statDisabledCount = document.getElementById('stat-disabled-count');
    const liveOnlineBadge = document.getElementById('adm-live-online-badge');
    const liveOnlineBody = document.getElementById('adm-live-online-body');
    const chartModeSel = document.getElementById('chart-mode');
    const chartDateFilterSel = document.getElementById('chart-date-filter');
    const chartPeakBadge = document.getElementById('chart-peak-badge');
    const activityChartSvg = document.getElementById('adm-activity-chart');
    const chartLegendEl = document.getElementById('chart-legend');
    const dailyLimitInput = document.getElementById('adm-daily-limit-input');
    const saveLimitBtn = document.getElementById('adm-save-limit-btn');
    const clearLbBtn = document.getElementById('adm-clear-lb-btn');
    const top10Body = document.getElementById('adm-top10-body');

    // Clear Leaderboard Double-Auth Modal elements
    const clearLbModal = document.getElementById('adm-clear-lb-modal');
    const clearLbPass1 = document.getElementById('clear-lb-pass-1');
    const clearLbPass2 = document.getElementById('clear-lb-pass-2');
    const clearLbErr = document.getElementById('clear-lb-err');
    const clearLbCancel = document.getElementById('clear-lb-cancel');
    const clearLbConfirm = document.getElementById('clear-lb-confirm');

    // Players Directory elements
    const playersBody = document.getElementById('adm-players-body');
    const playersCountEl = document.getElementById('adm-players-count');
    const searchInput = document.getElementById('adm-search');
    const filterStatusSel = document.getElementById('adm-filter-status');
    const filterUsageSel = document.getElementById('adm-filter-usage');
    const filterActivitySel = document.getElementById('adm-filter-activity');
    const filterDateSel = document.getElementById('adm-filter-date');
    const sortPlayersSel = document.getElementById('adm-sort-players');
    const clearPlayerFiltersBtn = document.getElementById('adm-clear-player-filters');
    const exportFilteredBtn = document.getElementById('adm-export-filtered');

    // Player Details Tab elements
    const detailPickerInput = document.getElementById('adm-detail-picker-input');
    const detailDatalist = document.getElementById('adm-player-datalist');
    const detailLoadBtn = document.getElementById('adm-detail-load-btn');
    const detailEmptyEl = document.getElementById('adm-detail-empty');
    const detailContentEl = document.getElementById('adm-detail-content');
    const detIdBadge = document.getElementById('det-id-badge');
    const detNameEl = document.getElementById('det-name');
    const detRenameBtn = document.getElementById('det-rename-btn');
    const detStatusBadges = document.getElementById('det-status-badges');
    const detMetaEl = document.getElementById('det-meta');
    const detDevicesEl = document.getElementById('det-devices');
    const detQuotaLabel = document.getElementById('det-quota-label');
    const detQuotaFill = document.getElementById('det-quota-fill');
    const detResetDailyBtn = document.getElementById('det-reset-daily-btn');
    const detResetAllBtn = document.getElementById('det-reset-all-btn');
    const detToggleDisabledBtn = document.getElementById('det-toggle-disabled-btn');
    const detExportCsvBtn = document.getElementById('det-export-csv-btn');
    const detDeleteBtn = document.getElementById('det-delete-btn');
    const detStatDaily = document.getElementById('det-stat-daily');
    const detStatRem = document.getElementById('det-stat-rem');
    const detStatRuns = document.getElementById('det-stat-runs');
    const detStatWinrate = document.getElementById('det-stat-winrate');
    const detStatWL = document.getElementById('det-stat-wl');
    const detStatActive = document.getElementById('det-stat-active');
    const detStatTime = document.getElementById('det-stat-time');
    const detStatRank = document.getElementById('det-stat-rank');
    const detStatXp = document.getElementById('det-stat-xp');
    const detStatFirstwin = document.getElementById('det-stat-firstwin');
    const detStatFlags = document.getElementById('det-stat-flags');
    const detStatDevcount = document.getElementById('det-stat-devcount');
    const detRunsCount = document.getElementById('det-runs-count');
    const detFilterDate = document.getElementById('det-filter-date');
    const detFilterStatus = document.getElementById('det-filter-status');
    const detFilterDiff = document.getElementById('det-filter-diff');
    const detFilterAct = document.getElementById('det-filter-act');
    const detFilterFlaggedBtn = document.getElementById('det-filter-flagged');
    const detClearFiltersBtn = document.getElementById('det-clear-filters');
    const detSessionsBody = document.getElementById('det-sessions-body');
    const detAuditBody = document.getElementById('det-audit-body');

    // Live Runs Feed elements
    const runsBody = document.getElementById('adm-runs-body');
    const runsCountEl = document.getElementById('adm-runs-count');
    const runsSearchInput = document.getElementById('runs-search');
    const runsFilterScope = document.getElementById('runs-filter-scope');
    const runsFilterDate = document.getElementById('runs-filter-date');
    const runsFilterStatus = document.getElementById('runs-filter-status');
    const runsFilterDiff = document.getElementById('runs-filter-diff');
    const runsFilterAct = document.getElementById('runs-filter-act');
    const runsSortSel = document.getElementById('runs-sort');
    const runsFilterFlaggedBtn = document.getElementById('runs-filter-flagged');

    // Audit elements
    const auditBody = document.getElementById('adm-audit-body');
    const auditSearchInput = document.getElementById('audit-search');
    const auditFilterTypeSel = document.getElementById('audit-filter-type');
    const unlockAuthBtn = document.getElementById('adm-unlock-auth-btn');

    let dashData = null;
    let selectedPlayerId = null;
    let playerDetailData = null;
    let detFlaggedOnly = false;
    let runsFlaggedOnly = false;
    let autoRefreshTimer = null;

    function setMsg(text = '', isOk = false) {
      if (!actionMsg) return;
      actionMsg.className = isOk ? 'adm-msg-ok' : 'adm-err';
      actionMsg.textContent = text;
    }

    function switchTab(tabName) {
      tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
      tabPanes.forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
      });
    });

    function showLogin(msg = '') {
      stopAutoRefresh();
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

    function stopAutoRefresh() {
      if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer);
        autoRefreshTimer = null;
      }
    }

    function applyAutoRefresh() {
      stopAutoRefresh();
      const ms = Number(autoRefreshSel?.value || 0);
      if (ms > 0) {
        autoRefreshTimer = setInterval(() => {
          loadDashboard(true);
        }, ms);
      }
    }

    function getFilteredPlayers() {
      if (!dashData || !Array.isArray(dashData.players)) return [];
      const search = (searchInput?.value || '').trim().toLowerCase();
      const status = filterStatusSel?.value || 'all';
      const usage = filterUsageSel?.value || 'all';
      const activity = filterActivitySel?.value || 'all';
      const fDate = filterDateSel?.value || 'all';
      const sort = sortPlayersSel?.value || 'last_seen';

      const filtered = dashData.players.filter((p) => {
        const flags = Array.isArray(p.flags) ? p.flags : [];
        const devList = Array.isArray(p.deviceTags) ? p.deviceTags.join(' ') : '';
        if (search) {
          const hay = `${p.playerId || ''} ${p.nickname || ''} ${p.lastDeviceTag || ''} ${devList}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        if (status === 'active' && (p.disabled || p.dailyBlocked)) return false;
        if (status === 'blocked_today' && !p.dailyBlocked) return false;
        if (status === 'disabled' && !p.disabled) return false;
        if (status === 'won' && !(Number(p.wins || 0) > 0)) return false;
        if (status === 'no_win' && Number(p.wins || 0) > 0) return false;
        if (status === 'flagged' && flags.length === 0) return false;

        const dAtt = Number(p.dailyAttempts || 0);
        const rem = Number(p.remainingAttempts ?? 6);
        if (usage === 'zero' && dAtt !== 0) return false;
        if (usage === 'playing' && (dAtt === 0 || rem <= 0)) return false;
        if (usage === 'exhausted' && rem > 0) return false;

        if (activity === 'today' && !p.activeToday) return false;
        if (activity === 'registered_today' && !p.registeredToday) return false;

        if (fDate !== 'all') {
          const targetDay = fDate === 'today' ? (dashData.gameDayIst || '') : fDate;
          if (p.lastSeenGameDay !== targetDay && p.createdGameDay !== targetDay) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (sort === 'last_seen_asc') return new Date(a.lastSeenAt || 0) - new Date(b.lastSeenAt || 0);
        if (sort === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        if (sort === 'daily_desc') return (b.dailyAttempts || 0) - (a.dailyAttempts || 0);
        if (sort === 'attempts_desc') return (b.attempts || 0) - (a.attempts || 0);
        if (sort === 'best_time') return (a.bestTimeMs || 9e12) - (b.bestTimeMs || 9e12);
        if (sort === 'best_xp') return (b.bestXp || 0) - (a.bestXp || 0);
        if (sort === 'wins_desc') return (b.wins || 0) - (a.wins || 0);
        if (sort === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        if (sort === 'id_asc') return String(a.playerId).localeCompare(String(b.playerId));
        return new Date(b.lastSeenAt || 0) - new Date(a.lastSeenAt || 0);
      });

      return filtered;
    }

    function renderPlayers() {
      if (!dashData) return;
      const all = Array.isArray(dashData.players) ? dashData.players : [];
      const filtered = getFilteredPlayers();
      if (playersCountEl) {
        playersCountEl.textContent = `Showing ${filtered.length} of ${all.length} employees`;
      }

      if (filtered.length === 0) {
        playersBody.innerHTML = '<tr><td colspan="11" style="color:#94a3b8;text-align:center;">No matching employees.</td></tr>';
        return;
      }

      playersBody.innerHTML = filtered
        .map((p) => {
          const pidEsc = escapeHtml(p.playerId);
          const limit = Math.max(1, Number(p.dailyLimit || dashData.dailyAttemptLimit || 6));
          const used = Math.max(0, Number(p.dailyAttempts || 0));
          const pct = Math.min(100, Math.round((used / limit) * 100));
          const barCls = used >= limit ? 'full' : used >= Math.max(1, limit - 2) ? 'warn' : '';
          const bestTime = formatMs(p.bestTimeMs);
          return `<tr class="${p.disabled ? 'disabled-row' : ''}">
            <td><button class="adm-link-btn" data-inspect="${pidEsc}" type="button">${pidEsc}</button></td>
            <td>
              <strong>${escapeHtml(p.nickname)}</strong>
              ${p.disabled ? ' <span class="adm-flag">DISABLED</span>' : ''}
            </td>
            <td>
              <div class="adm-quota-wrap">
                <strong>${used}/${limit}</strong>
                <div class="adm-quota-bar"><div class="adm-quota-fill ${barCls}" style="width:${pct}%"></div></div>
                ${p.dailyBlocked ? '<span class="adm-flag">BLOCKED</span>' : ''}
              </div>
            </td>
            <td>${Number(p.attempts || 0)}</td>
            <td><span style="color:#4ade80;">${Number(p.wins || 0)}W</span> / <span style="color:#fda4af;">${Number(p.deaths || 0)}D</span></td>
            <td><code>${bestTime}</code></td>
            <td>⭐ ${Number(p.bestXp || 0).toLocaleString()}</td>
            <td>${Number(p.devices || 0)}</td>
            <td>${escapeHtml(formatDate(p.lastSeenAt))}</td>
            <td>${renderFlagPills(p.flags)}</td>
            <td>
              <button class="adm-btn sm primary" data-inspect="${pidEsc}" type="button">Details</button>
              <button class="adm-btn sm on" data-act="reset-daily" data-id="${pidEsc}" type="button" title="Reset today's 6-attempt quota">Reset Today</button>
              <button class="adm-btn sm ${p.disabled ? 'on' : 'off'}" data-act="toggle" data-disabled="${p.disabled ? '1' : '0'}" data-id="${pidEsc}" type="button">${p.disabled ? 'Enable' : 'Disable'}</button>
              <button class="adm-btn sm danger" data-act="delete" data-id="${pidEsc}" type="button">Del</button>
            </td>
          </tr>`;
        })
        .join('');
    }

    function renderLiveOnline() {
      if (!dashData || !liveOnlineBody) return;
      const list = Array.isArray(dashData.liveOnlineMembers) ? dashData.liveOnlineMembers : [];
      const playingCnt = list.filter((m) => m.isPlaying).length;
      if (liveOnlineBadge) {
        liveOnlineBadge.textContent = `${list.length} online • ${playingCnt} playing live`;
      }
      if (list.length === 0) {
        liveOnlineBody.innerHTML = '<tr><td colspan="8" style="color:#94a3b8;text-align:center;">No employees currently online (within last 90s).</td></tr>';
        return;
      }
      liveOnlineBody.innerHTML = list
        .map((m) => {
          const pidEsc = escapeHtml(m.playerId);
          const limit = Math.max(1, Number(m.dailyLimit || dashData.dailyAttemptLimit || 6));
          const used = Math.max(0, Number(m.dailyAttempts || 0));
          const statePill = m.isPlaying
            ? `<span class="adm-flag ok">🎮 PLAYING ACT ${Number(m.actReached || 1)}</span>`
            : '<span class="adm-flag info">🟢 ONLINE (MENU)</span>';
          return `<tr>
            <td><button class="adm-link-btn" data-inspect="${pidEsc}" type="button">${pidEsc}</button></td>
            <td><strong>${escapeHtml(m.nickname)}</strong></td>
            <td>${statePill}</td>
            <td><strong>${used}/${limit}</strong></td>
            <td>${escapeHtml(m.difficulty || '—')}</td>
            <td><code>${escapeHtml(m.deviceTag || '—')}</code></td>
            <td>${escapeHtml(formatDate(m.lastHeartbeatAt))}</td>
            <td><button class="adm-btn sm primary" data-inspect="${pidEsc}" type="button">Details</button></td>
          </tr>`;
        })
        .join('');
    }

    function renderActivityChart() {
      if (!dashData || !activityChartSvg) return;
      const mode = chartModeSel?.value || 'hourly';
      const dateFilter = chartDateFilterSel?.value || 'all';
      const hourlyRaw = Array.isArray(dashData.hourlyActivity) ? dashData.hourlyActivity : [];
      const dailyRaw = Array.isArray(dashData.dailyActivity) ? dashData.dailyActivity : [];
      const todayKey = dashData.gameDayIst || '';

      const W = 920;
      const H = 230;
      const padL = 42;
      const padR = 16;
      const padT = 18;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      let buckets = [];
      let peakLabel = 'No activity recorded yet';

      if (mode === 'daily') {
        const filteredDays = dateFilter === 'all'
          ? dailyRaw
          : dailyRaw.filter((d) => d.gameDay === (dateFilter === 'today' ? todayKey : dateFilter));

        buckets = filteredDays.map((d) => ({
          label: d.gameDay.slice(5),
          fullLabel: `${d.gameDay} (Game Day)`,
          total: Number(d.runs || 0),
          wins: Number(d.wins || 0),
          deaths: Number(d.deaths || 0),
          extra: Number(d.registrations || 0),
          uniquePlayers: Number(d.uniquePlayers || 0),
        }));

        if (buckets.length > 0) {
          const peak = buckets.reduce((best, cur) => (cur.total > best.total ? cur : best), buckets[0]);
          peakLabel = peak.total > 0
            ? `🔥 Peak Day: ${peak.fullLabel} — ${peak.total} runs (${peak.wins} wins, ${peak.deaths} deaths, ${peak.uniquePlayers} players)`
            : 'No runs recorded for selected date';
        }
        if (chartLegendEl) {
          chartLegendEl.innerHTML = [
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#4ade80;"></span>Wins</span>',
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#fb7185;"></span>Deaths / Quit</span>',
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#38bdf8;"></span>Other / Active</span>',
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#facc15;"></span>New Registrations</span>',
          ].join('');
        }
      } else {
        const targetDay = dateFilter === 'today' ? todayKey : dateFilter;
        const map = Array.from({ length: 24 }, (_, h) => ({
          hour: h,
          label: `${String(h).padStart(2, '0')}`,
          fullLabel: `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00 IST`,
          total: 0,
          wins: 0,
          deaths: 0,
          extra: 0,
        }));
        hourlyRaw.forEach((row) => {
          if (dateFilter !== 'all' && row.gameDay !== targetDay) return;
          const h = Number(row.hour);
          if (h >= 0 && h < 24) {
            map[h].total += Number(row.runs || 0);
            map[h].wins += Number(row.wins || 0);
            map[h].deaths += Number(row.deaths || 0);
          }
        });
        buckets = map;
        const peak = buckets.reduce((best, cur) => (cur.total > best.total ? cur : best), buckets[0]);
        peakLabel = peak && peak.total > 0
          ? `🔥 Peak Hour (${dateFilter === 'all' ? 'All Days' : targetDay}): ${peak.fullLabel} — ${peak.total} runs (${peak.wins} wins, ${peak.deaths} deaths)`
          : `No runs recorded for ${dateFilter === 'all' ? 'any day' : targetDay}`;

        if (chartLegendEl) {
          chartLegendEl.innerHTML = [
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#4ade80;"></span>Wins</span>',
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#fb7185;"></span>Deaths / Quit</span>',
            '<span class="adm-legend-item"><span class="adm-legend-swatch" style="background:#38bdf8;"></span>Other / Active</span>',
          ].join('');
        }
      }

      if (chartPeakBadge) chartPeakBadge.textContent = peakLabel;

      if (buckets.length === 0) {
        activityChartSvg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#94a3b8" font-size="14">No activity data yet</text>`;
        return;
      }

      const maxVal = Math.max(4, ...buckets.map((b) => Math.max(b.total, b.extra || 0)));
      const peakVal = Math.max(...buckets.map((b) => b.total));
      const slotW = plotW / buckets.length;
      const barW = Math.max(8, Math.min(34, slotW * 0.62));

      const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = padT + plotH * (1 - t);
        const val = Math.round(maxVal * t);
        return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(148,163,184,0.18)" stroke-dasharray="3,3" />
          <text x="${padL - 6}" y="${y + 4}" text-anchor="end" fill="#94a3b8" font-size="10">${val}</text>`;
      }).join('');

      const bars = buckets.map((b, idx) => {
        const cx = padL + idx * slotW + slotW / 2;
        const x = cx - barW / 2;
        const other = Math.max(0, b.total - b.wins - b.deaths);
        const hWins = (b.wins / maxVal) * plotH;
        const hDeaths = (b.deaths / maxVal) * plotH;
        const hOther = (other / maxVal) * plotH;
        const yBase = padT + plotH;
        const yWins = yBase - hWins;
        const yDeaths = yWins - hDeaths;
        const yOther = yDeaths - hOther;
        const isPeak = peakVal > 0 && b.total === peakVal;
        const tip = mode === 'daily'
          ? `${b.fullLabel}: ${b.total} runs (${b.wins} wins, ${b.deaths} deaths), ${b.extra} registrations`
          : `${b.fullLabel}: ${b.total} runs (${b.wins} wins, ${b.deaths} deaths)`;

        let extraBar = '';
        if (mode === 'daily' && b.extra > 0) {
          const hReg = (b.extra / maxVal) * plotH;
          extraBar = `<rect x="${x + barW + 2}" y="${yBase - hReg}" width="5" height="${hReg}" rx="2" fill="#facc15"><title>${escapeHtml(tip)}</title></rect>`;
        }

        return `<g>
          <title>${escapeHtml(tip)}</title>
          ${isPeak ? `<rect x="${x - 3}" y="${padT}" width="${barW + 6}" height="${plotH}" rx="4" fill="rgba(250,204,21,0.09)" stroke="rgba(250,204,21,0.45)" stroke-dasharray="3,2" />` : ''}
          ${hWins > 0 ? `<rect x="${x}" y="${yWins}" width="${barW}" height="${hWins}" fill="#4ade80" />` : ''}
          ${hDeaths > 0 ? `<rect x="${x}" y="${yDeaths}" width="${barW}" height="${hDeaths}" fill="#fb7185" />` : ''}
          ${hOther > 0 ? `<rect x="${x}" y="${yOther}" width="${barW}" height="${hOther}" fill="#38bdf8" />` : ''}
          ${extraBar}
          ${b.total > 0 ? `<text x="${cx}" y="${Math.max(padT + 9, yOther - 4)}" text-anchor="middle" fill="${isPeak ? '#fde047' : '#e2e8f0'}" font-size="10" font-weight="800">${b.total}</text>` : ''}
          <text x="${cx}" y="${H - 12}" text-anchor="middle" fill="${isPeak ? '#fde047' : '#94a3b8'}" font-size="10.5" font-weight="${isPeak ? '800' : '600'}">${escapeHtml(b.label)}</text>
        </g>`;
      }).join('');

      activityChartSvg.innerHTML = gridLines + bars;
    }

    function renderRunsFeed() {
      if (!dashData) return;
      const all = Array.isArray(dashData.recentRuns) ? dashData.recentRuns : [];
      const search = (runsSearchInput?.value || '').trim().toLowerCase();
      const scope = runsFilterScope?.value || 'all';
      const rDate = runsFilterDate?.value || 'all';
      const status = runsFilterStatus?.value || 'all';
      const diff = runsFilterDiff?.value || 'all';
      const act = runsFilterAct?.value || 'all';
      const sort = runsSortSel?.value || 'newest';

      const filtered = all.filter((r) => {
        if (scope === 'today' && !r.isToday) return false;
        if (rDate !== 'all') {
          const targetDay = rDate === 'today' ? (dashData.gameDayIst || '') : rDate;
          if (r.gameDayIst !== targetDay && r.istDate !== targetDay) return false;
        }
        if (status !== 'all' && r.status !== status) return false;
        if (diff !== 'all' && r.difficulty !== diff) return false;
        if (act !== 'all' && String(r.actReached) !== act) return false;
        if (runsFlaggedOnly && !r.flaggedReason && !r.timeMismatch) return false;
        if (search) {
          const hay = `${r.playerId || ''} ${r.nickname || ''} ${r.sessionId || ''} ${r.deviceTag || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (sort === 'oldest') return new Date(a.startedAt || 0) - new Date(b.startedAt || 0);
        if (sort === 'xp_desc') return (b.xp || 0) - (a.xp || 0);
        return new Date(b.startedAt || 0) - new Date(a.startedAt || 0);
      });

      if (runsCountEl) runsCountEl.textContent = `Showing ${filtered.length} of ${all.length} recent runs`;
      if (filtered.length === 0) {
        runsBody.innerHTML = '<tr><td colspan="11" style="color:#94a3b8;text-align:center;">No matching runs.</td></tr>';
        return;
      }

      runsBody.innerHTML = filtered
        .map((r) => {
          const pidEsc = escapeHtml(r.playerId);
          return `<tr>
            <td>${escapeHtml(formatDate(r.startedAt))}</td>
            <td><button class="adm-link-btn" data-inspect="${pidEsc}" type="button">${pidEsc}</button></td>
            <td>${escapeHtml(r.nickname || '—')}</td>
            <td>#${Number(r.dailyAttemptNumber || 0)}</td>
            <td>${statusBadge(r.status)}</td>
            <td>Act ${Number(r.actReached || 1)}</td>
            <td><code>${formatMs(r.totalTimeMs || r.serverDurationMs)}</code></td>
            <td>${Number(r.xp || 0).toLocaleString()}</td>
            <td>${escapeHtml(r.difficulty || 'normal')}</td>
            <td><code>${escapeHtml(r.deviceTag || '—')}</code></td>
            <td>${r.flaggedReason ? `<span class="adm-flag">${escapeHtml(r.flaggedReason)}</span>` : '<span style="color:#4ade80;">—</span>'}</td>
          </tr>`;
        })
        .join('');
    }

    function renderAudit() {
      if (!dashData) return;
      const all = Array.isArray(dashData.auditEvents) ? dashData.auditEvents : [];
      const search = (auditSearchInput?.value || '').trim().toLowerCase();
      const evType = auditFilterTypeSel?.value || 'all';

      const filtered = all.filter((a) => {
        if (evType !== 'all' && a.eventType !== evType) return false;
        if (search) {
          const hay = `${a.playerId || ''} ${a.eventType || ''} ${a.deviceTag || ''} ${a.detail || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      auditBody.innerHTML = filtered.length
        ? filtered
            .map((a) => {
              const pid = a.playerId ? `<button class="adm-link-btn" data-inspect="${escapeHtml(a.playerId)}" type="button">${escapeHtml(a.playerId)}</button>` : '—';
              return `<tr>
                <td>${escapeHtml(formatDate(a.createdAt))}</td>
                <td><span class="adm-flag ${a.eventType && a.eventType.startsWith('ADMIN_') ? 'info' : ''}">${escapeHtml(a.eventType)}</span></td>
                <td>${pid}</td>
                <td><code>${escapeHtml(a.deviceTag || '—')}</code></td>
                <td style="white-space:normal;max-width:440px;">${escapeHtml(a.detail || '')}</td>
              </tr>`;
            })
            .join('')
        : '<tr><td colspan="5" style="color:#94a3b8;text-align:center;">No matching audit events.</td></tr>';
    }

    function renderPlayerDetailSessions() {
      if (!playerDetailData) return;
      const sessions = Array.isArray(playerDetailData.sessions) ? playerDetailData.sessions : [];
      const fDate = detFilterDate?.value || 'all';
      const fStatus = detFilterStatus?.value || 'all';
      const fDiff = detFilterDiff?.value || 'all';
      const fAct = detFilterAct?.value || 'all';

      const filtered = sessions.filter((s) => {
        if (fDate === 'today' && !s.isToday) return false;
        if (fDate !== 'all' && fDate !== 'today' && s.istDate !== fDate) return false;
        if (fStatus !== 'all' && s.status !== fStatus) return false;
        if (fDiff !== 'all' && s.difficulty !== fDiff) return false;
        if (fAct !== 'all' && String(s.actReached) !== fAct) return false;
        if (detFlaggedOnly && !s.flaggedReason && !s.timeMismatch) return false;
        return true;
      });

      if (detRunsCount) detRunsCount.textContent = `Showing ${filtered.length} of ${sessions.length} sessions`;

      detSessionsBody.innerHTML = filtered.length
        ? filtered
            .map((s) => `<tr>
              <td><code>${escapeHtml(s.sessionId)}</code></td>
              <td>#${Number(s.attemptNumber || 0)} <small style="color:#94a3b8;">(Day #${Number(s.dailyAttemptNumber || 0)})</small></td>
              <td>${escapeHtml(formatDate(s.startedAt))}</td>
              <td>${statusBadge(s.status)}</td>
              <td>Act ${Number(s.actReached || 1)}</td>
              <td><code>${formatMs(s.totalTimeMs)}</code></td>
              <td><code>${formatMs(s.serverDurationMs)}</code></td>
              <td>${Number(s.xp || 0).toLocaleString()}</td>
              <td>🎁 ${Number(s.giftsCollected || 0)} • 📘 ${Number(s.blueprintsCollected || 0)}</td>
              <td>${escapeHtml(s.difficulty || 'normal')}</td>
              <td><code>${escapeHtml(s.deviceTag || '—')}</code></td>
              <td>${s.flaggedReason ? `<span class="adm-flag">${escapeHtml(s.flaggedReason)}</span>` : '<span style="color:#4ade80;">Clean</span>'}</td>
            </tr>`)
            .join('')
        : '<tr><td colspan="12" style="color:#94a3b8;text-align:center;">No sessions match these filters.</td></tr>';
    }

    function renderPlayerDetail() {
      if (!playerDetailData || !playerDetailData.player) {
        if (detailEmptyEl) detailEmptyEl.style.display = 'block';
        if (detailContentEl) detailContentEl.style.display = 'none';
        if (badgeSelectedPlayer) badgeSelectedPlayer.textContent = 'None';
        return;
      }

      const p = playerDetailData.player;
      const sessions = Array.isArray(playerDetailData.sessions) ? playerDetailData.sessions : [];
      const audits = Array.isArray(playerDetailData.auditEvents) ? playerDetailData.auditEvents : [];
      const limit = Math.max(1, Number(p.dailyLimit || playerDetailData.dailyAttemptLimit || 6));
      const used = Math.max(0, Number(p.dailyAttempts || 0));
      const rem = Math.max(0, Number(p.remainingAttempts ?? (limit - used)));
      const pct = Math.min(100, Math.round((used / limit) * 100));

      if (detailEmptyEl) detailEmptyEl.style.display = 'none';
      if (detailContentEl) detailContentEl.style.display = 'block';
      if (badgeSelectedPlayer) badgeSelectedPlayer.textContent = `${p.playerId}`;

      detIdBadge.textContent = `ID ${p.playerId}`;
      detNameEl.textContent = p.nickname;
      detStatusBadges.innerHTML = [
        p.disabled ? '<span class="adm-flag">DISABLED BY ADMIN</span>' : '<span class="adm-flag ok">ACCOUNT ACTIVE</span>',
        p.dailyBlocked ? '<span class="adm-flag">AUTO-BLOCKED TODAY</span>' : `<span class="adm-flag info">${rem}/${limit} LEFT TODAY</span>`,
        p.rank ? `<span class="adm-flag ok">RANK #${p.rank}</span>` : '',
      ].join(' ');

      detMetaEl.textContent = `Registered: ${formatDate(p.createdAt)} • Last Seen: ${formatDate(p.lastSeenAt)} • Game Day: ${playerDetailData.gameDayIst || '—'} • Next Reset: ${playerDetailData.nextResetIst || '6:30 AM IST'}`;
      const devTags = Array.isArray(p.deviceTags) && p.deviceTags.length
        ? p.deviceTags.join(', ')
        : (p.lastDeviceTag || 'None recorded');
      detDevicesEl.textContent = `Devices Used (${Number(p.devices || 0)}): ${devTags}`;

      detQuotaLabel.textContent = `Today's Quota: ${used} / ${limit} used (${rem} remaining)`;
      detQuotaFill.style.width = `${pct}%`;
      detQuotaFill.className = `adm-quota-fill ${used >= limit ? 'full' : used >= Math.max(1, limit - 2) ? 'warn' : ''}`;

      detToggleDisabledBtn.textContent = p.disabled ? '✅ Enable Account' : '🚫 Disable Account';
      detToggleDisabledBtn.className = `adm-btn ${p.disabled ? 'on' : 'off'}`;

      const wins = Number(p.wins || 0);
      const deaths = Number(p.deaths || 0);
      const totalRuns = Number(p.totalSessions || 0);
      const winRate = totalRuns > 0 ? Math.round((wins / totalRuns) * 100) : 0;

      detStatDaily.textContent = `${used} / ${limit}`;
      detStatRem.textContent = p.dailyBlocked ? 'Auto-blocked until reset' : `${rem} left today`;
      detStatRuns.textContent = String(totalRuns);
      detStatWinrate.textContent = `Win Rate: ${winRate}%`;
      detStatWL.textContent = `${wins} / ${deaths}`;
      detStatActive.textContent = `${Number(p.activeSessions || 0)} active`;
      detStatTime.textContent = formatMs(p.bestTimeMs);
      detStatRank.textContent = p.rank ? `Leaderboard Rank #${p.rank}` : 'Not on leaderboard yet';
      detStatXp.textContent = Number(p.bestXp || 0).toLocaleString();
      detStatFirstwin.textContent = p.firstWinAttempts ? `First win in ${p.firstWinAttempts} runs` : 'No clear yet';
      const flagList = Array.isArray(p.flags) ? p.flags : [];
      detStatFlags.textContent = flagList.length ? `${flagList.length} Flag(s)` : 'Clean';
      detStatFlags.style.color = flagList.length ? '#fb7185' : '#4ade80';
      detStatDevcount.textContent = `${Number(p.devices || 0)} device(s)`;

      // Populate date filter dropdown from player's sessions
      const prevDate = detFilterDate.value;
      const dates = Array.from(new Set(sessions.map((s) => s.istDate).filter(Boolean))).sort().reverse();
      detFilterDate.innerHTML = '<option value="all">Date: All</option><option value="today">Today\'s Window</option>'
        + dates.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)} (IST)</option>`).join('');
      if (Array.from(detFilterDate.options).some((o) => o.value === prevDate)) {
        detFilterDate.value = prevDate;
      }

      renderPlayerDetailSessions();

      detAuditBody.innerHTML = audits.length
        ? audits
            .map((a) => `<tr>
              <td>${escapeHtml(formatDate(a.createdAt))}</td>
              <td><span class="adm-flag">${escapeHtml(a.eventType)}</span></td>
              <td><code>${escapeHtml(a.deviceTag || '—')}</code></td>
              <td style="white-space:normal;max-width:460px;">${escapeHtml(a.detail || '')}</td>
            </tr>`)
            .join('')
        : '<tr><td colspan="4" style="color:#94a3b8;text-align:center;">No audit events for this employee.</td></tr>';
    }

    async function openPlayerDetails(playerId, switchToTab = true) {
      const cleanId = String(playerId || '').trim().split(/\s+/)[0];
      if (!cleanId) return;
      selectedPlayerId = cleanId;
      if (detailPickerInput) detailPickerInput.value = cleanId;
      if (switchToTab) switchTab('player-details');
      setMsg('');
      const res = await global.AdminAPI.getPlayerDetails(cleanId);
      if (!res || !res.ok) {
        if (res && res.unauthorized) {
          showLogin(res.error || 'Admin session expired.');
        } else {
          setMsg((res && res.error) || `Could not load details for ${cleanId}.`);
        }
        return;
      }
      playerDetailData = res;
      renderPlayerDetail();
    }

    function renderDashboard(data) {
      dashData = data;
      const enabled = Boolean(data.gameEnabled);
      const within = Boolean(data.withinHours);
      const limit = Number(data.dailyAttemptLimit || 6);
      const st = data.stats || {};

      if (serverInfo) {
        serverInfo.textContent = `IST: ${data.serverIst || '—'} • Game Day: ${data.gameDayIst || '—'} • ${within ? 'OPEN (6:30 AM–1:30 AM)' : 'CLOSED'} • Synced ${new Date().toLocaleTimeString()}`;
      }
      if (toggleGameBtn) {
        toggleGameBtn.textContent = enabled ? 'Game: ON (Click to Pause)' : 'Game: OFF (Click to Enable)';
        toggleGameBtn.classList.toggle('on', enabled);
        toggleGameBtn.classList.toggle('off', !enabled);
      }
      if (dailyLimitInput && document.activeElement !== dailyLimitInput) {
        dailyLimitInput.value = String(limit);
      }

      const players = Array.isArray(data.players) ? data.players : [];
      const blockedTodayCount = players.filter((p) => p.dailyBlocked).length;
      const flaggedCount = players.filter((p) => Array.isArray(p.flags) && p.flags.length > 0).length;

      if (statGameSwitch) {
        statGameSwitch.textContent = enabled ? 'ON' : 'OFF';
        statGameSwitch.style.color = enabled ? '#4ade80' : '#fb7185';
      }
      if (statHoursSub) statHoursSub.textContent = enabled ? 'Players allowed' : 'Paused by admin';
      if (statHours) {
        statHours.textContent = within ? 'OPEN' : 'CLOSED';
        statHours.style.color = within ? '#4ade80' : '#fbbf24';
      }
      if (statNextReset) statNextReset.textContent = `Next reset: ${data.nextResetIst || '6:30 AM IST'}`;
      if (statPlayers) statPlayers.textContent = String(st.totalPlayers ?? players.length);
      if (statRegToday) statRegToday.textContent = `${Number(st.registeredToday || 0)} registered today`;
      if (statActiveToday) statActiveToday.textContent = String(Number(st.activeToday || 0));
      if (statOnlineNow) statOnlineNow.textContent = String(Number(st.onlineNow ?? (data.liveOnlineMembers || []).length));
      if (statActiveNow) statActiveNow.textContent = `${Number(st.activeNow || 0)} playing live`;
      if (statRunsToday) statRunsToday.textContent = String(Number(st.runsToday || 0));
      if (statRunsSplit) statRunsSplit.textContent = `${Number(st.winsToday || 0)} wins • ${Number(st.deathsToday || 0)} deaths`;
      if (statBlockedToday) statBlockedToday.textContent = String(blockedTodayCount);
      if (statLimitLabel) statLimitLabel.textContent = `Daily limit: ${limit}/day`;
      if (statFlagged) statFlagged.textContent = String(flaggedCount);
      if (statDisabledCount) statDisabledCount.textContent = `${Number(st.disabledCount || 0)} disabled`;

      // Populate date dropdowns (chart, players directory, live runs)
      const daySet = new Set();
      if (data.gameDayIst) daySet.add(data.gameDayIst);
      (data.dailyActivity || []).forEach((d) => { if (d.gameDay) daySet.add(d.gameDay); });
      players.forEach((p) => {
        if (p.lastSeenGameDay) daySet.add(p.lastSeenGameDay);
        if (p.createdGameDay) daySet.add(p.createdGameDay);
      });
      const sortedDays = Array.from(daySet).sort().reverse();

      const fillDateSelect = (sel, firstLabel) => {
        if (!sel) return;
        const prev = sel.value;
        sel.innerHTML = `<option value="all">${firstLabel}</option><option value="today">Today (${escapeHtml(data.gameDayIst || 'IST')})</option>`
          + sortedDays.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
        if (Array.from(sel.options).some((o) => o.value === prev)) {
          sel.value = prev;
        }
      };
      fillDateSelect(chartDateFilterSel, 'Date: All Days');
      fillDateSelect(filterDateSel, 'Game Date: All');
      fillDateSelect(runsFilterDate, 'Date: All');

      const recentRuns = Array.isArray(data.recentRuns) ? data.recentRuns : [];
      const auditEvents = Array.isArray(data.auditEvents) ? data.auditEvents : [];
      if (badgePlayers) badgePlayers.textContent = String(players.length);
      if (badgeRuns) badgeRuns.textContent = String(Number(st.runsToday || recentRuns.length));
      if (badgeAudit) badgeAudit.textContent = String(auditEvents.length);

      // Update player picker datalist
      if (detailDatalist) {
        detailDatalist.innerHTML = players
          .map((p) => `<option value="${escapeHtml(p.playerId)}">${escapeHtml(p.playerId)} — ${escapeHtml(p.nickname)}</option>`)
          .join('');
      }

      // Populate audit event type dropdown
      if (auditFilterTypeSel) {
        const curType = auditFilterTypeSel.value;
        const types = Array.from(new Set(auditEvents.map((a) => a.eventType).filter(Boolean))).sort();
        auditFilterTypeSel.innerHTML = '<option value="all">Event Type: All</option>'
          + types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
        if (Array.from(auditFilterTypeSel.options).some((o) => o.value === curType)) {
          auditFilterTypeSel.value = curType;
        }
      }

      const top10 = Array.isArray(data.top10) ? data.top10 : [];
      top10Body.innerHTML = top10.length
        ? top10
            .map(
              (r) => `<tr>
                <td><strong>#${r.rank}</strong></td>
                <td><button class="adm-link-btn" data-inspect="${escapeHtml(r.playerId)}" type="button">${escapeHtml(r.playerId)}</button></td>
                <td>${escapeHtml(r.nickname)}</td>
                <td>${Number(r.attemptsToComplete || 1)}</td>
                <td>${Number(r.totalWins || 1)}</td>
                <td><code>${formatMs(r.bestTimeMs)}</code></td>
                <td>⭐ ${Number(r.bestXp || 0).toLocaleString()}</td>
                <td>🎁 ${Number(r.giftsCollected || 0)} • 📘 ${Number(r.blueprintsCollected || 0)}</td>
                <td>${escapeHtml(r.difficulty)}</td>
                <td>${escapeHtml(formatDate(r.completedAt))}</td>
                <td><button class="adm-btn sm primary" data-inspect="${escapeHtml(r.playerId)}" type="button">Details</button></td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="11" style="color:#94a3b8;text-align:center;">No completed runs yet.</td></tr>';

      renderLiveOnline();
      renderActivityChart();
      renderPlayers();
      renderRunsFeed();
      renderAudit();
    }

    async function loadDashboard(silent = false) {
      if (!silent && refreshBtn) refreshBtn.disabled = true;
      if (!silent) setMsg('');
      const res = await global.AdminAPI.getDashboard();
      if (!silent && refreshBtn) refreshBtn.disabled = false;
      if (!res || !res.ok) {
        if (res && res.unauthorized) {
          showLogin(res.error || 'Admin session expired.');
        } else if (!silent) {
          setMsg((res && res.error) || 'Failed to load dashboard.');
        }
        return;
      }
      showDashboard();
      renderDashboard(res);
      if (selectedPlayerId) {
        openPlayerDetails(selectedPlayerId, false);
      }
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

    refreshBtn?.addEventListener('click', () => loadDashboard(false));
    autoRefreshSel?.addEventListener('change', applyAutoRefresh);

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
        setMsg(`Game switched ${next ? 'ON' : 'OFF'}.`, true);
        await loadDashboard(true);
      } else {
        setMsg((res && res.error) || 'Failed to update game switch.');
      }
    });

    saveLimitBtn?.addEventListener('click', async () => {
      const val = Math.max(1, Math.min(50, Number(dailyLimitInput?.value || 6)));
      saveLimitBtn.disabled = true;
      const res = await global.AdminAPI.updateSettings(val);
      saveLimitBtn.disabled = false;
      if (res && res.ok) {
        setMsg(`Daily attempt limit updated to ${res.daily_attempt_limit}/day.`, true);
        await loadDashboard(true);
      } else {
        setMsg((res && res.error) || 'Failed to update daily limit.');
      }
    });

    // Global click delegation for inspect buttons
    dashboardEl?.addEventListener('click', (e) => {
      const insp = e.target.closest('[data-inspect]');
      if (insp) {
        openPlayerDetails(insp.dataset.inspect, true);
      }
    });

    // Players Directory filters
    [searchInput, filterStatusSel, filterUsageSel, filterActivitySel, filterDateSel, sortPlayersSel].forEach((el) => {
      el?.addEventListener('input', renderPlayers);
      el?.addEventListener('change', renderPlayers);
    });

    clearPlayerFiltersBtn?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (filterStatusSel) filterStatusSel.value = 'all';
      if (filterUsageSel) filterUsageSel.value = 'all';
      if (filterActivitySel) filterActivitySel.value = 'all';
      if (filterDateSel) filterDateSel.value = 'all';
      if (sortPlayersSel) sortPlayersSel.value = 'last_seen';
      renderPlayers();
    });

    // Activity chart filters
    [chartModeSel, chartDateFilterSel].forEach((el) => {
      el?.addEventListener('change', renderActivityChart);
    });

    // Double-Auth Clear All Leaderboard Modal
    const closeClearLbModal = () => {
      clearLbModal?.classList.remove('open');
      if (clearLbPass1) clearLbPass1.value = '';
      if (clearLbPass2) clearLbPass2.value = '';
      if (clearLbErr) clearLbErr.textContent = '';
    };

    clearLbBtn?.addEventListener('click', () => {
      if (clearLbErr) clearLbErr.textContent = '';
      if (clearLbPass1) clearLbPass1.value = '';
      if (clearLbPass2) clearLbPass2.value = '';
      clearLbModal?.classList.add('open');
      setTimeout(() => clearLbPass1?.focus(), 40);
    });

    clearLbCancel?.addEventListener('click', closeClearLbModal);
    clearLbModal?.addEventListener('click', (e) => {
      if (e.target === clearLbModal) closeClearLbModal();
    });

    clearLbConfirm?.addEventListener('click', async () => {
      const p1 = clearLbPass1?.value || '';
      const p2 = clearLbPass2?.value || '';
      if (!p1 || !p2) {
        if (clearLbErr) clearLbErr.textContent = 'Please enter your Admin Password in both boxes.';
        return;
      }
      if (p1 !== p2) {
        if (clearLbErr) clearLbErr.textContent = 'Both password entries must match exactly.';
        return;
      }
      clearLbConfirm.disabled = true;
      if (clearLbErr) clearLbErr.textContent = '';
      const res = await global.AdminAPI.clearLeaderboard(p1, p2);
      clearLbConfirm.disabled = false;
      if (!res || !res.ok) {
        if (clearLbErr) clearLbErr.textContent = (res && res.error) || 'Could not clear leaderboard.';
        return;
      }
      closeClearLbModal();
      setMsg(`Cleared all ${Number(res.cleared_count || 0)} leaderboard entries.`, true);
      await loadDashboard(true);
    });

    // Players row actions
    playersBody?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      const pid = btn.dataset.id;
      if (!pid) return;

      if (act === 'reset-daily') {
        if (!window.confirm(`Reset today's 6-attempt quota for Employee ID ${pid} (unblock today)?`)) return;
        btn.disabled = true;
        const res = await global.AdminAPI.resetDailyAttempts(pid);
        btn.disabled = false;
        if (!res || !res.ok) return setMsg(res?.error || 'Daily reset failed.');
        setMsg(`Today's attempts reset for ID ${pid}.`, true);
        await loadDashboard(true);
      } else if (act === 'toggle') {
        const nextDisabled = btn.dataset.disabled !== '1';
        btn.disabled = true;
        const res = await global.AdminAPI.togglePlayerDisabled(pid, nextDisabled);
        btn.disabled = false;
        if (!res || !res.ok) return setMsg(res?.error || 'Update failed.');
        setMsg(`Employee ${pid} ${nextDisabled ? 'disabled' : 'enabled'}.`, true);
        await loadDashboard(true);
      } else if (act === 'delete') {
        if (!window.confirm(`Permanently DELETE Employee ID ${pid} and all their runs/scores?`)) return;
        btn.disabled = true;
        const res = await global.AdminAPI.deletePlayer(pid);
        btn.disabled = false;
        if (!res || !res.ok) return setMsg(res?.error || 'Delete failed.');
        if (selectedPlayerId === pid) {
          selectedPlayerId = null;
          playerDetailData = null;
          renderPlayerDetail();
        }
        setMsg(`Deleted Employee ID ${pid}.`, true);
        await loadDashboard(true);
      }
    });

    // Player Details tab interactions
    detailLoadBtn?.addEventListener('click', () => {
      const val = (detailPickerInput?.value || '').trim();
      if (!val) return;
      const byName = (dashData?.players || []).find((p) => p.nickname.toLowerCase() === val.toLowerCase());
      openPlayerDetails(byName ? byName.playerId : val, false);
    });
    detailPickerInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') detailLoadBtn?.click();
    });

    [detFilterDate, detFilterStatus, detFilterDiff, detFilterAct].forEach((el) => {
      el?.addEventListener('change', renderPlayerDetailSessions);
    });
    detFilterFlaggedBtn?.addEventListener('click', () => {
      detFlaggedOnly = !detFlaggedOnly;
      detFilterFlaggedBtn.textContent = `Flagged Only: ${detFlaggedOnly ? 'ON' : 'OFF'}`;
      detFilterFlaggedBtn.classList.toggle('off', detFlaggedOnly);
      renderPlayerDetailSessions();
    });
    detClearFiltersBtn?.addEventListener('click', () => {
      if (detFilterDate) detFilterDate.value = 'all';
      if (detFilterStatus) detFilterStatus.value = 'all';
      if (detFilterDiff) detFilterDiff.value = 'all';
      if (detFilterAct) detFilterAct.value = 'all';
      detFlaggedOnly = false;
      if (detFilterFlaggedBtn) {
        detFilterFlaggedBtn.textContent = 'Flagged Only: OFF';
        detFilterFlaggedBtn.classList.remove('off');
      }
      renderPlayerDetailSessions();
    });

    detRenameBtn?.addEventListener('click', async () => {
      if (!playerDetailData?.player) return;
      const p = playerDetailData.player;
      const nextName = window.prompt(`Enter corrected name for Employee ID ${p.playerId}:`, p.nickname);
      if (nextName === null || !nextName.trim()) return;
      const res = await global.AdminAPI.updatePlayerName(p.playerId, nextName.trim());
      if (!res || !res.ok) return setMsg(res?.error || 'Rename failed.');
      setMsg(`Updated name for ID ${p.playerId} to "${res.nickname}".`, true);
      await loadDashboard(true);
    });

    detResetDailyBtn?.addEventListener('click', async () => {
      if (!playerDetailData?.player) return;
      const pid = playerDetailData.player.playerId;
      if (!window.confirm(`Reset today's attempt quota for ID ${pid}? They will immediately receive full daily attempts again.`)) return;
      const res = await global.AdminAPI.resetDailyAttempts(pid);
      if (!res || !res.ok) return setMsg(res?.error || 'Daily reset failed.');
      setMsg(`Reset today's attempts for ID ${pid}.`, true);
      await loadDashboard(true);
    });

    detResetAllBtn?.addEventListener('click', async () => {
      if (!playerDetailData?.player) return;
      const pid = playerDetailData.player.playerId;
      if (!window.confirm(`Reset ALL lifetime & daily attempts for ID ${pid}?`)) return;
      const res = await global.AdminAPI.resetAttempts(pid);
      if (!res || !res.ok) return setMsg(res?.error || 'Reset failed.');
      setMsg(`Reset all attempts for ID ${pid}.`, true);
      await loadDashboard(true);
    });

    detToggleDisabledBtn?.addEventListener('click', async () => {
      if (!playerDetailData?.player) return;
      const p = playerDetailData.player;
      const res = await global.AdminAPI.togglePlayerDisabled(p.playerId, !p.disabled);
      if (!res || !res.ok) return setMsg(res?.error || 'Toggle failed.');
      setMsg(`Employee ${p.playerId} ${!p.disabled ? 'disabled' : 'enabled'}.`, true);
      await loadDashboard(true);
    });

    detDeleteBtn?.addEventListener('click', async () => {
      if (!playerDetailData?.player) return;
      const pid = playerDetailData.player.playerId;
      if (!window.confirm(`Permanently DELETE Employee ID ${pid} and all sessions/scores?`)) return;
      const res = await global.AdminAPI.deletePlayer(pid);
      if (!res || !res.ok) return setMsg(res?.error || 'Delete failed.');
      selectedPlayerId = null;
      playerDetailData = null;
      renderPlayerDetail();
      setMsg(`Deleted Employee ID ${pid}.`, true);
      await loadDashboard(true);
    });

    detExportCsvBtn?.addEventListener('click', () => {
      if (!playerDetailData?.player) return;
      const p = playerDetailData.player;
      const sessions = Array.isArray(playerDetailData.sessions) ? playerDetailData.sessions : [];
      const headers = ['EmpID', 'Name', 'SessionID', 'AttemptNumber', 'DailyAttempt', 'Status', 'ActReached', 'ClientTimeMs', 'ServerDurationMs', 'XP', 'Gifts', 'Books', 'Difficulty', 'DeviceTag', 'FlaggedReason', 'StartedAt', 'EndedAt'];
      const rows = sessions.map((s) => [
        p.playerId, p.nickname, s.sessionId, s.attemptNumber, s.dailyAttemptNumber,
        s.status, s.actReached, s.totalTimeMs || '', s.serverDurationMs || '',
        s.xp || 0, s.giftsCollected || 0, s.blueprintsCollected || 0,
        s.difficulty, s.deviceTag || '', s.flaggedReason || '', s.startedAt || '', s.endedAt || '',
      ]);
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      downloadCsv(`aarbee-player-${p.playerId}-${stamp}.csv`, headers, rows);
    });

    // Live Runs Feed filters
    [runsSearchInput, runsFilterScope, runsFilterDate, runsFilterStatus, runsFilterDiff, runsFilterAct, runsSortSel].forEach((el) => {
      el?.addEventListener('input', renderRunsFeed);
      el?.addEventListener('change', renderRunsFeed);
    });
    runsFilterFlaggedBtn?.addEventListener('click', () => {
      runsFlaggedOnly = !runsFlaggedOnly;
      runsFilterFlaggedBtn.textContent = `Flagged Only: ${runsFlaggedOnly ? 'ON' : 'OFF'}`;
      runsFilterFlaggedBtn.classList.toggle('off', runsFlaggedOnly);
      renderRunsFeed();
    });

    // Audit filters
    auditSearchInput?.addEventListener('input', renderAudit);
    auditFilterTypeSel?.addEventListener('change', renderAudit);

    unlockAuthBtn?.addEventListener('click', async () => {
      const res = await global.AdminAPI.unlockAuth();
      if (res && res.ok) {
        setMsg('Cleared admin login lockout counter.', true);
      } else {
        setMsg(res?.error || 'Failed to clear lockout.');
      }
    });

    function exportPlayersList(list, prefix) {
      const headers = [
        'EmployeeID', 'Nickname', 'Disabled', 'DailyAttempts', 'DailyLimit', 'BlockedToday',
        'LifetimeRuns', 'Wins', 'Deaths', 'FirstWinAttempts', 'BestTimeMs', 'BestTimeFormatted',
        'BestXP', 'Devices', 'Flags', 'LastSeenAt', 'CreatedAt',
      ];
      const rows = list.map((p) => [
        p.playerId, p.nickname, p.disabled ? 'YES' : 'NO',
        p.dailyAttempts || 0, p.dailyLimit || 6, p.dailyBlocked ? 'YES' : 'NO',
        p.attempts || 0, p.wins || 0, p.deaths || 0, p.firstWinAttempts || '',
        p.bestTimeMs || '', formatMs(p.bestTimeMs), p.bestXp || 0,
        p.devices || 0, Array.isArray(p.flags) ? p.flags.join('|') : '',
        p.lastSeenAt || '', p.createdAt || '',
      ]);
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      downloadCsv(`${prefix}-${stamp}.csv`, headers, rows);
    }

    exportBtn?.addEventListener('click', () => {
      if (!dashData || !Array.isArray(dashData.players)) return;
      exportPlayersList(dashData.players, 'aarbee-santa-backup');
    });

    exportFilteredBtn?.addEventListener('click', () => {
      exportPlayersList(getFilteredPlayers(), 'aarbee-santa-filtered');
    });

    if (global.AdminAPI && global.AdminAPI.isLoggedIn()) {
      loadDashboard();
    } else {
      showLogin();
    }
  });
})(window);
