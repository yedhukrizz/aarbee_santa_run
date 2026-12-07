// Aarbee Structures Campaign API Client (Supabase) & Encrypted Hidden Leaderboard Gate
(function (global) {
  const SUPABASE_CONFIG = {
    url: 'https://wkjckuetesuklxilwmgx.supabase.co',
    publishableKey: 'sb_publishable_UZq56FuYdN8DT2ogzQWMmg_zxPxO_7y',
    requestTimeoutMs: 12000,
  };

  const PLAYER_ID_KEY = 'aarbbee_player_id_v1';

  function getOrCreatePlayerId() {
    try {
      let id = localStorage.getItem(PLAYER_ID_KEY);
      if (!id) {
        id = 'PLY-' + Math.random().toString(36).slice(2, 10).toUpperCase();
        localStorage.setItem(PLAYER_ID_KEY, id);
      }
      return id;
    } catch {
      return 'PLY-' + Math.random().toString(36).slice(2, 10).toUpperCase();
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
          error: (data && (data.message || data.error || data.hint)) || `Backend error (${res.status})`,
        };
      }
      return data || { ok: true };
    } catch (err) {
      return {
        ok: false,
        offline: true,
        error: err && err.name === 'AbortError' ? 'Backend request timed out.' : 'Unable to reach Supabase backend.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  const CampaignAPI = {
    getOrCreatePlayerId,
    formatMs,
    isConfigured: isBackendConfigured,

    async startSession({ playerId, nickname, difficulty = 'normal' }) {
      const res = await callRpc('start_run_session', {
        p_player_id: playerId,
        p_nickname: nickname || 'Hero',
        p_difficulty: difficulty || 'normal',
      });
      if (!res || !res.ok || !res.session_id) {
        return {
          ok: true,
          localOnly: true,
          sessionId: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
          attemptNumber: null,
        };
      }
      return {
        ok: true,
        localOnly: false,
        sessionId: res.session_id,
        attemptNumber: res.attempt_number || 1,
      };
    },

    async failSession({ sessionId, playerId, actReached = 1, xp = 0 }) {
      if (!sessionId || String(sessionId).startsWith('LOCAL')) {
        return { ok: true, localOnly: true };
      }
      return callRpc('fail_run_session', {
        p_session_id: sessionId,
        p_player_id: playerId,
        p_act_reached: actReached,
        p_xp: Math.round(xp || 0),
      });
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
      if (!sessionId || String(sessionId).startsWith('LOCAL')) {
        return { ok: true, localOnly: true, rank: null };
      }
      const res = await callRpc('submit_completed_run', {
        p_session_id: sessionId,
        p_player_id: playerId,
        p_nickname: nickname || 'Hero',
        p_total_time_ms: Math.max(1000, Math.round(totalTimeMs || 0)),
        p_xp: Math.max(0, Math.round(xp || 0)),
        p_difficulty: difficulty || 'normal',
        p_gifts_collected: Math.max(0, Math.round(giftsCollected || 0)),
        p_blueprints_collected: Math.max(0, Math.round(blueprintsCollected || 0)),
        p_boss_defeated: Boolean(bossDefeated),
        p_acts_completed: Math.round(actsCompleted || 4),
      });
      if (!res || !res.ok) {
        return { ok: false, error: res?.error || 'Could not record completion.' };
      }
      return {
        ok: true,
        rank: res.rank || null,
        totalPlayers: res.total_players || null,
        attemptsToComplete: res.attempts_to_complete || 1,
        totalAttempts: res.total_attempts || 1,
        isNewBest: Boolean(res.is_new_best),
      };
    },

    async getLeaderboard(limit = 20, sort = 'min_runs') {
      return callRpc('get_leaderboard', {
        p_limit: limit,
        p_sort: sort === 'fastest' ? 'fastest' : 'min_runs',
      });
    },
  };

  // Encrypted Dual-Credential Gate for the Hidden Easter-Egg Leaderboard
  const LB_SESSION_KEY = 'ssh_lb_unlocked_v1';
  const KEY_SALT = 'rb-xmas-key-v1:';
  const PASS_SALT = 'rb-xmas-pwd-v1:';
  const KEY_HASH = '918a76b3c9c30d9c916327e6cdb575584cccfb4693d337a7a0153b1f092286ad';
  const PASS_HASH = '95d23f9c8b5a55b1cbc35921950998b11cfe46df7dd4d54cecf5d7adab189fc4';

  function pureSha256Hex(asciiStr) {
    const bytes = new TextEncoder().encode(asciiStr);
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(padLen - 4, bitLen >>> 0, false);
    view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);

    const w = new Int32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getInt32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
        const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g;
        g = f;
        f = e;
        e = (d + t1) | 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0;
      H[1] = (H[1] + b) | 0;
      H[2] = (H[2] + c) | 0;
      H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0;
      H[5] = (H[5] + f) | 0;
      H[6] = (H[6] + g) | 0;
      H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function sha256Hex(str) {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(str);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    return pureSha256Hex(str);
  }

  function constantTimeHexEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  const LeaderboardAuth = {
    async verify(keyCode, password) {
      const cleanKey = String(keyCode || '').trim().toUpperCase();
      const cleanPass = String(password || '').trim();
      if (!cleanKey || !cleanPass) {
        return { ok: false, error: 'Please enter both the special key code and the common password.' };
      }
      const [keyDigest, passDigest] = await Promise.all([
        sha256Hex(`${KEY_SALT}${cleanKey}`),
        sha256Hex(`${PASS_SALT}${cleanPass}`),
      ]);
      if (!constantTimeHexEqual(keyDigest, KEY_HASH) || !constantTimeHexEqual(passDigest, PASS_HASH)) {
        return { ok: false, error: 'Invalid special key code or password.' };
      }
      try {
        sessionStorage.setItem(LB_SESSION_KEY, '1');
      } catch {
        // ignore
      }
      return { ok: true };
    },

    isUnlocked() {
      try {
        return sessionStorage.getItem(LB_SESSION_KEY) === '1';
      } catch {
        return false;
      }
    },

    lock() {
      try {
        sessionStorage.removeItem(LB_SESSION_KEY);
      } catch {
        // ignore
      }
    },
  };

  global.CampaignAPI = CampaignAPI;
  global.LeaderboardAuth = LeaderboardAuth;
})(window);
