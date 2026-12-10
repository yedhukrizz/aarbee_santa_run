// Aarbee Structures Campaign API Client (Supabase) — Real Sessions, Shift Expiry, Offline Queue & Server Auth
(function (global) {
  const SUPABASE_CONFIG = {
    url: 'https://wkjckuetesuklxilwmgx.supabase.co',
    publishableKey: 'sb_publishable_UZq56FuYdN8DT2ogzQWMmg_zxPxO_7y',
    requestTimeoutMs: 12000,
  };

  const EMPLOYEE_KEY = 'aarbbee_employee_v1';
  const LEGACY_PID_KEY = 'aarbbee_player_id_v1';
  const LEGACY_NAME_KEY = 'aarbbee_player_name';
  const DEVICE_TAG_KEY = 'aarbbee_device_tag_v1';
  const PENDING_RUNS_KEY = 'aarbbee_pending_runs_v1';
  const LB_TOKEN_KEY = 'aarbbee_lb_token_v1';
  const ADMIN_TOKEN_KEY = 'aarbbee_admin_token_v1';

  const EMP_ID_REGEX = /^\d{4}$/;

  function isValidEmployeeId(id) {
    return EMP_ID_REGEX.test(String(id || '').trim());
  }

  function randomHex(len = 8) {
    try {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const bytes = new Uint8Array(Math.ceil(len / 2));
        crypto.getRandomValues(bytes);
        return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, len).toUpperCase();
      }
    } catch {
      // fallback
    }
    return Math.random().toString(36).slice(2, 2 + len).toUpperCase();
  }

  function getDeviceTag() {
    try {
      let tag = localStorage.getItem(DEVICE_TAG_KEY);
      if (!tag) {
        tag = `DEV-${randomHex(8)}`;
        localStorage.setItem(DEVICE_TAG_KEY, tag);
      }
      return tag;
    } catch {
      return `DEV-${randomHex(8)}`;
    }
  }

  // Shift boundaries: 01:30 AM and 03:30 PM (15:30)
  function computeNextShiftClearTs(nowMs = Date.now()) {
    const d = new Date(nowMs);
    const candidates = [
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 1, 30, 0, 0).getTime(),
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 15, 30, 0, 0).getTime(),
      new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 1, 30, 0, 0).getTime(),
    ];
    for (const ts of candidates) {
      if (ts > nowMs) return ts;
    }
    return nowMs + 8 * 3600 * 1000;
  }

  function getRememberedPlayer() {
    try {
      const raw = localStorage.getItem(EMPLOYEE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !isValidEmployeeId(data.playerId)) {
        clearRememberedPlayer();
        return null;
      }
      const now = Date.now();
      // Expire at 01:30 / 15:30 boundary OR if PC clock jumped backwards before loginAt
      if (!data.expiresAt || now >= Number(data.expiresAt) || (data.loginAt && now < Number(data.loginAt) - 60000)) {
        clearRememberedPlayer();
        return null;
      }
      return data;
    } catch {
      clearRememberedPlayer();
      return null;
    }
  }

  function saveRememberedPlayer({
    playerId,
    nickname,
    attempts = 0,
    dailyAttemptsUsed = 0,
    dailyLimit = 6,
    remainingAttempts = 6,
  }) {
    const cleanId = String(playerId || '').trim();
    if (!isValidEmployeeId(cleanId)) return null;
    const now = Date.now();
    const limitNum = Math.max(1, Number(dailyLimit || 6));
    const usedNum = Math.max(0, Number(dailyAttemptsUsed || 0));
    const remNum = remainingAttempts !== undefined && remainingAttempts !== null
      ? Math.max(0, Number(remainingAttempts))
      : Math.max(0, limitNum - usedNum);
    const record = {
      playerId: cleanId,
      nickname: String(nickname || '').trim().slice(0, 28),
      attempts: Number(attempts || 0),
      dailyAttemptsUsed: usedNum,
      dailyLimit: limitNum,
      remainingAttempts: remNum,
      loginAt: now,
      expiresAt: computeNextShiftClearTs(now),
    };
    try {
      localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(record));
      localStorage.removeItem(LEGACY_PID_KEY);
      localStorage.removeItem(LEGACY_NAME_KEY);
    } catch {
      // ignore storage errors
    }
    return record;
  }

  function updateRememberedQuota({ dailyAttemptsUsed, dailyLimit, remainingAttempts, attempts } = {}) {
    const cur = getRememberedPlayer();
    if (!cur) return null;
    const limitNum = dailyLimit !== undefined && dailyLimit !== null ? Math.max(1, Number(dailyLimit)) : (cur.dailyLimit || 6);
    const usedNum = dailyAttemptsUsed !== undefined && dailyAttemptsUsed !== null ? Math.max(0, Number(dailyAttemptsUsed)) : (cur.dailyAttemptsUsed || 0);
    const remNum = remainingAttempts !== undefined && remainingAttempts !== null
      ? Math.max(0, Number(remainingAttempts))
      : Math.max(0, limitNum - usedNum);
    const updated = {
      ...cur,
      attempts: attempts !== undefined && attempts !== null ? Number(attempts) : (cur.attempts || 0),
      dailyAttemptsUsed: usedNum,
      dailyLimit: limitNum,
      remainingAttempts: remNum,
    };
    try {
      localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }

  function clearRememberedPlayer() {
    try {
      localStorage.removeItem(EMPLOYEE_KEY);
      localStorage.removeItem(LEGACY_PID_KEY);
      localStorage.removeItem(LEGACY_NAME_KEY);
    } catch {
      // ignore
    }
  }

  function formatMs(ms) {
    const totalMs = Math.max(0, Math.round(ms || 0));
    const mins = Math.floor(totalMs / 60000);
    const secs = Math.floor((totalMs % 60000) / 1000);
    const tenths = Math.floor((totalMs % 1000) / 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  function getBaseUrl() {
    return String(SUPABASE_CONFIG.url || '')
      .trim()
      .replace(/\/rest\/v1\/?$/i, '')
      .replace(/\/+$/, '');
  }

  function isBackendConfigured() {
    const base = getBaseUrl();
    const key = String(SUPABASE_CONFIG.publishableKey || '').trim();
    return Boolean(base.startsWith('https://') && key.length > 12);
  }

  async function callRpc(fnName, params = {}) {
    if (!isBackendConfigured()) {
      return { ok: false, unconfigured: true, error: 'Supabase backend is not configured yet.' };
    }
    const base = getBaseUrl();
    const key = String(SUPABASE_CONFIG.publishableKey).trim();
    const headers = {
      'Content-Type': 'application/json',
      apikey: key,
    };
    if (key.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${key}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SUPABASE_CONFIG.requestTimeoutMs || 12000);
    try {
      const res = await fetch(`${base}/rest/v1/rpc/${fnName}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
        signal: controller.signal,
      });
      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          offline: res.status >= 500,
          error: (data && (data.message || data.error || data.hint)) || `Backend error (${res.status})`,
        };
      }
      return data || { ok: true };
    } catch (err) {
      const timedOut = Boolean(err && err.name === 'AbortError');
      return {
        ok: false,
        offline: true,
        timedOut,
        error: timedOut ? 'Request timed out. Check your internet connection.' : 'Unable to reach server. Check your internet connection.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // Pending completed runs queue (save to device first, send second, retry until confirmed)
  function readPendingRuns() {
    try {
      const raw = localStorage.getItem(PENDING_RUNS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function writePendingRuns(list) {
    try {
      localStorage.setItem(PENDING_RUNS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function savePendingRun(payload) {
    if (!payload || !payload.sessionId) return;
    const list = readPendingRuns().filter((r) => r && r.sessionId !== payload.sessionId);
    list.push({ ...payload, savedAt: Date.now() });
    writePendingRuns(list);
  }

  function removePendingRun(sessionId) {
    if (!sessionId) return;
    const list = readPendingRuns().filter((r) => r && r.sessionId !== sessionId);
    writePendingRuns(list);
  }

  async function sendCompletedRunPayload(payload) {
    const res = await callRpc('submit_completed_run', {
      p_session_id: payload.sessionId,
      p_player_id: payload.playerId,
      p_nickname: payload.nickname || '',
      p_total_time_ms: Math.max(1000, Math.round(payload.totalTimeMs || 0)),
      p_xp: Math.max(0, Math.round(payload.xp || 0)),
      p_difficulty: payload.difficulty || 'normal',
      p_gifts_collected: Math.max(0, Math.round(payload.giftsCollected || 0)),
      p_blueprints_collected: Math.max(0, Math.round(payload.blueprintsCollected || 0)),
      p_boss_defeated: Boolean(payload.bossDefeated),
      p_acts_completed: Math.round(payload.actsCompleted || 4),
      p_device_tag: payload.deviceTag || getDeviceTag(),
    });

    if (res && res.ok) {
      removePendingRun(payload.sessionId);
      updateRememberedQuota({
        dailyAttemptsUsed: res.daily_attempts_used,
        dailyLimit: res.daily_limit,
        remainingAttempts: res.remaining_attempts,
        attempts: res.total_attempts,
      });
      return {
        ok: true,
        saved: true,
        rank: res.rank || null,
        totalPlayers: res.total_players || null,
        attemptsToComplete: res.attempts_to_complete || 1,
        totalAttempts: res.total_attempts || 1,
        dailyAttemptsUsed: res.daily_attempts_used,
        dailyLimit: res.daily_limit,
        remainingAttempts: res.remaining_attempts,
        dailyLimitReached: Boolean(res.daily_limit_reached),
        isNewBest: Boolean(res.is_new_best),
      };
    }

    if (res && res.already_submitted) {
      removePendingRun(payload.sessionId);
      const myRankRes = await CampaignAPI.getMyRank(payload.playerId);
      const entry = myRankRes && myRankRes.ok ? myRankRes.entry : null;
      return {
        ok: true,
        saved: true,
        alreadySubmitted: true,
        rank: entry ? entry.rank : null,
        totalPlayers: myRankRes ? myRankRes.totalPlayers : null,
        attemptsToComplete: entry ? entry.attemptsToComplete : 1,
        totalAttempts: entry ? entry.totalAttempts : 1,
      };
    }

    if (res && !res.offline && !res.unconfigured) {
      // Permanent server validation rejection (e.g., invalid session, outside hours after cutoff)
      if (res.code !== 'OUTSIDE_HOURS') {
        removePendingRun(payload.sessionId);
      }
      return {
        ok: false,
        permanent: res.code !== 'OUTSIDE_HOURS',
        pending: res.code === 'OUTSIDE_HOURS',
        error: res.error || 'Could not record completion.',
      };
    }

    return {
      ok: false,
      pending: true,
      offline: true,
      error: (res && res.error) || 'Saved on this device. Waiting for network to confirm...',
    };
  }

  let _flushing = false;

  const CampaignAPI = {
    isValidEmployeeId,
    getDeviceTag,
    getRememberedPlayer,
    saveRememberedPlayer,
    updateRememberedQuota,
    clearRememberedPlayer,
    computeNextShiftClearTs,
    formatMs,
    isConfigured: isBackendConfigured,

    async getGameStatus() {
      return callRpc('get_game_status', {});
    },

    async lookupPlayer(playerId) {
      const cleanId = String(playerId || '').trim();
      if (!isValidEmployeeId(cleanId)) {
        return { ok: false, code: 'INVALID_ID', error: 'Employee ID must be exactly 4 digits (e.g. 1042).' };
      }
      return callRpc('lookup_player', {
        p_player_id: cleanId,
        p_device_tag: getDeviceTag(),
      });
    },

    async registerPlayer({ playerId, nickname }) {
      const cleanId = String(playerId || '').trim();
      const cleanNick = String(nickname || '').trim();
      if (!isValidEmployeeId(cleanId)) {
        return { ok: false, code: 'INVALID_ID', error: 'Employee ID must be exactly 4 digits (e.g. 1042).' };
      }
      if (!cleanNick) {
        return { ok: false, code: 'NAME_REQUIRED', error: 'Please enter your Name to register this Employee ID.' };
      }
      return callRpc('register_player', {
        p_player_id: cleanId,
        p_nickname: cleanNick,
        p_device_tag: getDeviceTag(),
      });
    },

    async heartbeat({ playerId, sessionId = null, act = null } = {}) {
      const cleanId = String(playerId || '').trim();
      if (!isValidEmployeeId(cleanId)) return { ok: false };
      return callRpc('heartbeat_presence', {
        p_player_id: cleanId,
        p_session_id: sessionId || null,
        p_act: act ? Number(act) : null,
        p_device_tag: getDeviceTag(),
      });
    },

    async startSession({ playerId, nickname, difficulty = 'normal' }) {
      const cleanId = String(playerId || '').trim();
      if (!isValidEmployeeId(cleanId)) {
        return { ok: false, code: 'INVALID_ID', error: 'Employee ID must be exactly 4 digits.' };
      }
      const res = await callRpc('start_run_session', {
        p_player_id: cleanId,
        p_nickname: nickname || '',
        p_difficulty: difficulty || 'normal',
        p_device_tag: getDeviceTag(),
      });
      if (!res || !res.ok || !res.session_id) {
        if (res && res.code === 'DAILY_LIMIT_REACHED') {
          updateRememberedQuota({
            dailyAttemptsUsed: res.daily_attempts_used,
            dailyLimit: res.daily_limit,
            remainingAttempts: 0,
          });
        }
        return {
          ok: false,
          offline: Boolean(res && res.offline),
          code: res?.code || null,
          dailyAttemptsUsed: res?.daily_attempts_used,
          dailyLimit: res?.daily_limit,
          remainingAttempts: res?.remaining_attempts,
          error: res?.error || 'Could not start game session with server.',
        };
      }
      updateRememberedQuota({
        dailyAttemptsUsed: res.daily_attempts_used,
        dailyLimit: res.daily_limit,
        remainingAttempts: res.remaining_attempts,
        attempts: res.attempt_number,
      });
      return {
        ok: true,
        sessionId: res.session_id,
        attemptNumber: res.attempt_number || 0,
        dailyAttemptNumber: res.daily_attempt_number || 1,
        dailyAttemptsUsed: res.daily_attempts_used || 1,
        dailyLimit: res.daily_limit || 6,
        remainingAttempts: res.remaining_attempts ?? 5,
        nextResetAt: res.next_reset_at || null,
        startedAt: res.started_at || null,
      };
    },

    async reportAct1Complete({ sessionId, playerId }) {
      if (!sessionId || !isValidEmployeeId(playerId)) {
        return { ok: false, error: 'Missing session or Employee ID.' };
      }
      return callRpc('report_act1_complete', {
        p_session_id: sessionId,
        p_player_id: String(playerId).trim(),
      });
    },

    async failSession({ sessionId, playerId, actReached = 1, xp = 0 }) {
      if (!sessionId || !isValidEmployeeId(playerId)) {
        return { ok: false };
      }
      const res = await callRpc('fail_run_session', {
        p_session_id: sessionId,
        p_player_id: String(playerId).trim(),
        p_act_reached: actReached,
        p_xp: Math.round(xp || 0),
      });
      if (res && res.ok) {
        updateRememberedQuota({
          dailyAttemptsUsed: res.daily_attempts_used,
          dailyLimit: res.daily_limit,
          remainingAttempts: res.remaining_attempts,
        });
      }
      return res;
    },

    async submitCompletedRun({
      sessionId,
      playerId,
      nickname,
      totalTimeMs,
      xp,
      difficulty = 'normal',
      giftsCollected = 0,
      blueprintsCollected = 0,
      bossDefeated = true,
      actsCompleted = 4,
    }) {
      const payload = {
        sessionId,
        playerId: String(playerId || '').trim(),
        nickname: nickname || '',
        totalTimeMs,
        xp,
        difficulty,
        giftsCollected,
        blueprintsCollected,
        bossDefeated,
        actsCompleted,
        deviceTag: getDeviceTag(),
      };
      // 1. Save on device FIRST
      savePendingRun(payload);
      // 2. Send to server
      return sendCompletedRunPayload(payload);
    },

    getPendingRunsCount() {
      return readPendingRuns().length;
    },

    async flushPendingSubmissions() {
      if (_flushing) return [];
      const queue = readPendingRuns();
      if (queue.length === 0) return [];
      _flushing = true;
      const results = [];
      try {
        for (const item of queue) {
          const r = await sendCompletedRunPayload(item);
          results.push({ sessionId: item.sessionId, result: r });
        }
      } finally {
        _flushing = false;
      }
      return results;
    },

    async getMyRank(playerId) {
      const cleanId = String(playerId || '').trim();
      if (!isValidEmployeeId(cleanId)) {
        return { ok: false, error: 'Enter a valid 4-digit Employee ID.' };
      }
      return callRpc('get_my_rank', { p_player_id: cleanId });
    },

    getCachedCompanyTopScore() {
      try {
        const val = Number(localStorage.getItem('aarbee_company_top_score') || 0);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch {
        return 0;
      }
    },

    updateCachedCompanyTopScore(score) {
      const s = Math.round(Number(score || 0));
      if (!Number.isFinite(s) || s <= 0) return 0;
      try {
        const prev = this.getCachedCompanyTopScore();
        const best = Math.max(prev, s);
        localStorage.setItem('aarbee_company_top_score', String(best));
        return best;
      } catch {
        return s;
      }
    },

    async getCompanyTopScore() {
      const cached = this.getCachedCompanyTopScore();
      try {
        // 1. If leaderboard session is unlocked, fetch #1 entry from get_leaderboard
        const token = LeaderboardAuth.getToken();
        if (token) {
          const lbRes = await callRpc('get_leaderboard', {
            p_lb_token: token,
            p_limit: 1,
            p_offset: 0,
            p_sort: 'min_runs',
            p_search: '',
            p_player_id: null,
          });
          const topEntry = lbRes && lbRes.ok && Array.isArray(lbRes.entries) ? lbRes.entries[0] : null;
          const lbScore = Number(topEntry?.bestXp ?? topEntry?.best_xp ?? topEntry?.xp ?? topEntry?.score ?? 0);
          if (Number.isFinite(lbScore) && lbScore > 0) {
            return this.updateCachedCompanyTopScore(lbScore);
          }
        }

        // 2. Try public get_company_top_score RPC if deployed on Supabase
        const res = await callRpc('get_company_top_score', {});
        const serverTop = Number(res?.top_score ?? res?.company_top_score ?? res?.best_xp ?? res?.xp ?? 0);
        if (res && res.ok && Number.isFinite(serverTop) && serverTop > 0) {
          return this.updateCachedCompanyTopScore(serverTop);
        }
      } catch {
        // Ignore and use cached
      }
      return cached;
    },

    async getLeaderboard({ limit = 25, offset = 0, sort = 'min_runs', search = '', playerId = null } = {}) {
      const token = LeaderboardAuth.getToken();
      if (!token) {
        return { ok: false, unauthorized: true, error: 'Please unlock the leaderboard first.' };
      }
      const res = await callRpc('get_leaderboard', {
        p_lb_token: token,
        p_limit: limit,
        p_offset: offset,
        p_sort: sort === 'fastest' ? 'fastest' : 'min_runs',
        p_search: search || '',
        p_player_id: isValidEmployeeId(playerId) ? String(playerId).trim() : null,
      });
      if (res && res.unauthorized) {
        LeaderboardAuth.lock();
      }
      return res;
    },
  };

  // Server-Verified Leaderboard Access (No passwords or hashes stored in JS!)
  const LeaderboardAuth = {
    async verify(keyCode, password) {
      const cleanKey = String(keyCode || '').trim().toUpperCase();
      const cleanPass = String(password || '').trim();
      if (!cleanKey || !cleanPass) {
        return { ok: false, error: 'Please enter both the special key code and password.' };
      }
      const res = await callRpc('verify_leaderboard_access', {
        p_key: cleanKey,
        p_password: cleanPass,
      });
      if (!res || !res.ok || !res.token) {
        return {
          ok: false,
          locked: Boolean(res && res.locked),
          retryAfterSec: res?.retry_after_sec || 0,
          error: res?.error || 'Invalid special key code or password.',
        };
      }
      try {
        sessionStorage.setItem(LB_TOKEN_KEY, res.token);
      } catch {
        // ignore
      }
      return { ok: true };
    },

    getToken() {
      try {
        return sessionStorage.getItem(LB_TOKEN_KEY) || '';
      } catch {
        return '';
      }
    },

    isUnlocked() {
      return Boolean(this.getToken());
    },

    lock() {
      try {
        sessionStorage.removeItem(LB_TOKEN_KEY);
      } catch {
        // ignore
      }
    },
  };

  // Server-Verified Admin API (No credentials stored in JS!)
  const AdminAPI = {
    getToken() {
      try {
        return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
      } catch {
        return '';
      }
    },

    isLoggedIn() {
      return Boolean(this.getToken());
    },

    clearToken() {
      try {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      } catch {
        // ignore
      }
    },

    async login(username, password) {
      const res = await callRpc('admin_login', {
        p_username: String(username || '').trim(),
        p_password: String(password || ''),
      });
      if (!res || !res.ok || !res.token) {
        return {
          ok: false,
          locked: Boolean(res && res.locked),
          retryAfterSec: res?.retry_after_sec || 0,
          error: res?.error || 'Invalid admin credentials.',
        };
      }
      try {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      } catch {
        // ignore
      }
      return { ok: true, expiresInSec: res.expires_in_sec || 7200 };
    },

    async logout() {
      const token = this.getToken();
      this.clearToken();
      if (token) {
        await callRpc('admin_logout', { p_token: token });
      }
      return { ok: true };
    },

    async _authedCall(fn, params = {}) {
      const token = this.getToken();
      if (!token) return { ok: false, unauthorized: true, error: 'Admin login required.' };
      const res = await callRpc(fn, { p_token: token, ...params });
      if (res && res.unauthorized) {
        this.clearToken();
      }
      return res;
    },

    getDashboard() {
      return this._authedCall('admin_get_dashboard');
    },

    getPlayerDetails(playerId) {
      return this._authedCall('admin_get_player_details', { p_player_id: String(playerId || '').trim() });
    },

    setGameEnabled(enabled) {
      return this._authedCall('admin_set_game_enabled', { p_enabled: Boolean(enabled) });
    },

    updateSettings(dailyLimit) {
      return this._authedCall('admin_update_settings', { p_daily_limit: Number(dailyLimit || 6) });
    },

    resetDailyAttempts(playerId) {
      return this._authedCall('admin_reset_daily_attempts', { p_player_id: String(playerId || '').trim() });
    },

    resetAttempts(playerId) {
      return this._authedCall('admin_reset_attempts', { p_player_id: String(playerId || '').trim() });
    },

    updatePlayerName(playerId, nickname) {
      return this._authedCall('admin_update_player_name', {
        p_player_id: String(playerId || '').trim(),
        p_nickname: String(nickname || '').trim(),
      });
    },

    togglePlayerDisabled(playerId, disabled) {
      return this._authedCall('admin_toggle_player_disabled', {
        p_player_id: String(playerId || '').trim(),
        p_disabled: Boolean(disabled),
      });
    },

    deletePlayer(playerId) {
      return this._authedCall('admin_delete_player', { p_player_id: String(playerId || '').trim() });
    },

    unlockAuth() {
      return this._authedCall('admin_unlock_auth');
    },

    clearLeaderboard(password1, password2) {
      return this._authedCall('admin_clear_leaderboard', {
        p_password_1: String(password1 || ''),
        p_password_2: String(password2 || ''),
      });
    },
  };

  // Flush any offline pending runs whenever connection comes back
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      CampaignAPI.flushPendingSubmissions();
    });
  }

  global.CampaignAPI = CampaignAPI;
  global.LeaderboardAuth = LeaderboardAuth;
  global.AdminAPI = AdminAPI;
})(window);
