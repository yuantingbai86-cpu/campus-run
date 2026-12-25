/**
 * 校园跑智能规划助手 · WeChat Flat Minimalist + Tiffany Blue Web/PWA Edition
 * 零外部 CDN 依赖；全套极简黑线 SVG 图标；支持和风天气 v1/v7、本地缓存与自定义极端天气滑块。
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'campus_run_web_state_v1';
  const WEATHER_CACHE_PREFIX = 'campus_run_qw_cache_';
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const SEVERE_CODES = new Set(['302', '303', '304', '310', '311', '312', '313', '316', '317', '318', '403', '507', '508']);
  const SEVERE_KEYWORDS = ['雷', '冰雹', '暴雨', '冻雨', '暴雪', '沙尘暴', '台风', '龙卷'];

  const SCENARIOS = [
    '多变天气周（晴转小雨 + 大风）',
    '梅雨/期末死线周（连续降雨）',
    '盛夏高温 + 雷阵雨周'
  ];

  // Minimalist 1.65px black-line SVG icon set
  const SVG = {
    sun: '<span class="ic ic-sm"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg></span>',
    rain: '<span class="ic ic-sm"><svg viewBox="0 0 24 24"><path d="M16.5 15.5H7.2a3.7 3.7 0 0 1-.5-7.3A5 5 0 0 1 16.4 9a3.2 3.2 0 0 1 .1 6.5z"/><path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2"/></svg></span>',
    flame: '<span class="ic ic-sm"><svg viewBox="0 0 24 24"><path d="M12 2.5c2.5 3 5.5 6 5.5 10a5.5 5.5 0 1 1-11 0c0-2.1 1-4.2 2.5-6 .2 1.8 1.2 2.7 2.2 2.7.5-2.1 1.2-4.2.8-6.7z"/></svg></span>',
    snow: '<span class="ic ic-sm"><svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg></span>',
    cloud: '<span class="ic ic-sm ic-muted"><svg viewBox="0 0 24 24"><path d="M17.5 18.5H7a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.6 11.5a3.5 3.5 0 0 1-1.1 7z"/></svg></span>',
    drop: '<span class="ic ic-sm ic-muted"><svg viewBox="0 0 24 24"><path d="M12 3.5S6.5 10 6.5 14a5.5 5.5 0 0 0 11 0c0-4-5.5-10.5-5.5-10.5z"/></svg></span>',
    wind: '<span class="ic ic-sm ic-muted"><svg viewBox="0 0 24 24"><path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 12h15a2.5 2.5 0 1 1-2.5 2.5M3 16h8a2 2 0 1 1-2 2"/></svg></span>',
    alert: '<span class="ic ic-sm" style="color:currentColor;margin-top:1px;"><svg viewBox="0 0 24 24"><path d="M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg></span>',
    trash: '<span class="ic ic-sm" style="color:currentColor;"><svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7l1 13h9l1-13"/></svg></span>',
    pin: '<span class="ic ic-sm"><svg viewBox="0 0 24 24"><path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg></span>'
  };

  const CITIES = [
    { name: '北京', lat: 39.90, lon: 116.41 },
    { name: '上海', lat: 31.23, lon: 121.47 },
    { name: '南京', lat: 32.06, lon: 118.80 },
    { name: '武汉', lat: 30.59, lon: 114.31 },
    { name: '杭州', lat: 30.27, lon: 120.15 },
    { name: '广州', lat: 23.13, lon: 113.26 },
    { name: '深圳', lat: 22.54, lon: 114.06 },
    { name: '成都', lat: 30.57, lon: 104.07 },
    { name: '西安', lat: 34.34, lon: 108.94 },
    { name: '天津', lat: 39.08, lon: 117.20 },
    { name: '重庆', lat: 29.56, lon: 106.55 },
    { name: '合肥', lat: 31.82, lon: 117.23 },
    { name: '长沙', lat: 28.23, lon: 112.94 },
    { name: '哈尔滨', lat: 45.80, lon: 126.53 },
    { name: '沈阳', lat: 41.80, lon: 123.43 },
    { name: '大连', lat: 38.91, lon: 121.61 },
    { name: '青岛', lat: 36.07, lon: 120.38 },
    { name: '厦门', lat: 24.48, lon: 118.09 },
    { name: '昆明', lat: 25.04, lon: 102.71 },
    { name: '郑州', lat: 34.75, lon: 113.62 }
  ];

  const PRESETS = {
    comfort:   { id: 'comfort',   icon: 'sun',   name: '标准舒适', tempMin: 6,   tempMax: 30, idealTemp: 18, maxPrecipMm: 0.3,  maxPrecipProb: 40,  rainPreference: -60, maxWindScale: 4, maxHumidity: 85,  maxUvIndex: 7,  blockSevereHazards: true },
    rainLover: { id: 'rainLover', icon: 'rain',  name: '雨中浪漫', tempMin: 5,   tempMax: 32, idealTemp: 17, maxPrecipMm: 4.5,  maxPrecipProb: 100, rainPreference: 40,  maxWindScale: 5, maxHumidity: 98,  maxUvIndex: 8,  blockSevereHazards: true },
    deadline:  { id: 'deadline',  icon: 'flame', name: '期末死线', tempMin: -5,  tempMax: 37, idealTemp: 18, maxPrecipMm: 10.0, maxPrecipProb: 100, rainPreference: 0,   maxWindScale: 7, maxHumidity: 100, maxUvIndex: 12, blockSevereHazards: true },
    coldHero:  { id: 'coldHero',  icon: 'snow',  name: '抗冻达人', tempMin: -10, tempMax: 26, idealTemp: 12, maxPrecipMm: 1.0,  maxPrecipProb: 60,  rainPreference: -20, maxWindScale: 6, maxHumidity: 85,  maxUvIndex: 7,  blockSevereHazards: true }
  };

  const TAB_TITLES = {
    plan: '校园跑规划',
    schedule: '课表与规则',
    settings: '天气设置'
  };

  const state = {
    activeTab: 'plan',
    activePreset: 'comfort',
    slidersExpanded: true,
    diagExpanded: false,
    weatherMode: 'mock',
    scenarioIdx: 0,
    cityIndex: 0,
    cityName: CITIES[0].name,
    lat: CITIES[0].lat,
    lon: CITIES[0].lon,
    qwHost: '',
    qwKey: '',
    qwJwt: '',
    weatherSourceLabel: '',
    tolerance: Object.assign({}, PRESETS.comfort),
    rules: {
      validStartHour: 6,
      validEndHour: 22,
      durationMinutes: 60,
      commuteBufferMinutes: 15,
      targetRuns: 3,
      preferredPeriod: '傍晚优先',
      avoidPostMeal: true
    },
    events: [],
    weather: [],
    lastPlan: null
  };

  // ==================== Helpers ====================
  const pad2 = (n) => (n < 10 ? '0' + n : String(n));
  const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const fmtDate = (ms) => { const d = new Date(ms); return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${WEEKDAYS[d.getDay()]}`; };
  const fmtRange = (s, e) => { const a = new Date(s), b = new Date(e); return `${pad2(a.getHours())}:${pad2(a.getMinutes())}-${pad2(b.getHours())}:${pad2(b.getMinutes())}`; };
  const $ = (id) => document.getElementById(id);

  function parseIsoSafe(isoStr) {
    const m = String(isoStr || '').trim().match(
      /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/
    );
    if (!m) return new Date(String(isoStr || '').replace(/-/g, '/')).getTime();
    const y = +m[1], mo = +m[2] - 1, d = +m[3], h = +m[4], mi = +m[5], s = +(m[6] || 0), tz = m[7];
    if (!tz) return new Date(y, mo, d, h, mi, s).getTime();
    const utc = Date.UTC(y, mo, d, h, mi, s);
    if (tz === 'Z') return utc;
    const sign = tz[0] === '+' ? 1 : -1;
    const clean = tz.slice(1).replace(':', '');
    return utc - sign * (+clean.slice(0, 2) * 60 + +(clean.slice(2, 4) || 0)) * 60000;
  }

  function parseWindScale(raw) {
    if (typeof raw === 'number') return Math.round(raw);
    const nums = String(raw || '0').match(/\d+/g);
    return nums && nums.length ? Math.max.apply(null, nums.map(Number)) : 0;
  }

  function normalizeHost(host) {
    let c = (host || '').trim().replace(/\/+$/, '');
    if (!c) return '';
    if (c.startsWith('http://')) c = 'https://' + c.slice(7);
    else if (!c.startsWith('https://')) c = 'https://' + c;
    return c;
  }

  function saveState() {
    try {
      const payload = {
        activePreset: state.activePreset,
        weatherMode: state.weatherMode,
        scenarioIdx: state.scenarioIdx,
        cityIndex: state.cityIndex,
        cityName: state.cityName,
        lat: state.lat,
        lon: state.lon,
        qwHost: state.qwHost,
        qwKey: state.qwKey,
        qwJwt: state.qwJwt,
        tolerance: state.tolerance,
        rules: state.rules,
        events: state.events
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) { /* ignore */ }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.tolerance) state.tolerance = Object.assign({}, PRESETS.comfort, saved.tolerance);
      if (saved.rules) state.rules = Object.assign({}, state.rules, saved.rules);
      ['activePreset', 'weatherMode', 'scenarioIdx', 'cityIndex', 'cityName', 'lat', 'lon', 'qwHost', 'qwKey', 'qwJwt'].forEach((k) => {
        if (saved[k] !== undefined) state[k] = saved[k];
      });
      if (Array.isArray(saved.events) && saved.events.length) state.events = saved.events;
    } catch (_) { /* ignore */ }
  }

  // ==================== Schedule Generation & Parsers ====================
  function generateSampleSchedule(baseDate) {
    const base = baseDate ? new Date(baseDate) : new Date();
    base.setHours(0, 0, 0, 0);
    const tpl = [
      [0, 8, 0, 9, 40, '高等数学(下)', '教三-201'],
      [0, 10, 0, 11, 40, '数据结构与算法', '信息楼-305'],
      [0, 14, 0, 16, 30, 'Python程序设计实验', '实验楼B-402'],
      [0, 19, 0, 20, 40, '大学英语视听说', '外语楼-108'],
      [1, 10, 0, 11, 40, '计算机网络', '教二-104'],
      [1, 14, 0, 15, 40, '概率论与数理统计', '教一-302'],
      [1, 18, 30, 20, 0, '社团例会 / 项目组讨论', '活动中心-203'],
      [2, 8, 0, 9, 40, '操作系统原理', '教三-401'],
      [2, 10, 0, 11, 40, '软件工程导论', '信息楼-202'],
      [2, 14, 0, 15, 40, '形势与政策', '大礼堂'],
      [2, 16, 0, 17, 40, '数据库系统概论', '教二-306']
    ];
    return tpl.map(([off, sh, sm, eh, em, title, location]) => {
      const s = new Date(base.getTime() + off * 86400000); s.setHours(sh, sm, 0, 0);
      const e = new Date(base.getTime() + off * 86400000); e.setHours(eh, em, 0, 0);
      return { title, location, startMs: s.getTime(), endMs: e.getTime() };
    });
  }

  function parseIcsText(icsText, windowStartMs, windowEndMs) {
    const unfolded = String(icsText || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
    const lines = unfolded.split(/\r?\n/);
    const parseDt = (v) => {
      const m = v.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
      if (!m) return null;
      return m[7] === 'Z'
        ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))
        : new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
    };
    const events = [];
    let cur = null;
    for (const line of lines) {
      if (line === 'BEGIN:VEVENT') { cur = { title: '未命名课程', location: '', s: null, e: null, rrule: '' }; continue; }
      if (line === 'END:VEVENT' && cur) {
        if (cur.s) {
          const e = cur.e && cur.e > cur.s ? cur.e : cur.s + 3600000;
          const dur = e - cur.s;
          if (cur.rrule.toUpperCase().includes('FREQ=WEEKLY')) {
            const ivM = cur.rrule.match(/INTERVAL=(\d+)/i);
            const interval = ivM ? Number(ivM[1]) : 1;
            const untilM = cur.rrule.match(/UNTIL=([0-9TZ]+)/i);
            const limitEnd = Math.min(untilM ? parseDt(untilM[1]) || windowEndMs : windowEndMs, windowEndMs);
            let t = cur.s, occ = 0;
            while (t <= limitEnd && occ < 52) {
              if (t + dur >= windowStartMs && t <= windowEndMs) {
                events.push({ title: cur.title, location: cur.location, startMs: t, endMs: t + dur });
              }
              t += interval * 7 * 86400000;
              occ++;
            }
          } else if (e >= windowStartMs && cur.s <= windowEndMs) {
            events.push({ title: cur.title, location: cur.location, startMs: cur.s, endMs: e });
          }
        }
        cur = null;
        continue;
      }
      if (!cur) continue;
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const k = line.slice(0, idx).toUpperCase();
      const v = line.slice(idx + 1).trim();
      if (k === 'SUMMARY') cur.title = v.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (k === 'LOCATION') cur.location = v.replace(/\\,/g, ',');
      else if (k.startsWith('DTSTART')) cur.s = parseDt(v);
      else if (k.startsWith('DTEND')) cur.e = parseDt(v);
      else if (k === 'RRULE') cur.rrule = v;
    }
    return events.sort((a, b) => a.startMs - b.startMs);
  }

  function parseCsvText(csvText) {
    const clean = String(csvText || '').replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idxTitle = headers.findIndex((h) => ['title', '课程名称', '标题'].includes(h));
    const idxStart = headers.findIndex((h) => ['start', '开始时间'].includes(h));
    const idxEnd = headers.findIndex((h) => ['end', '结束时间'].includes(h));
    const idxLoc = headers.findIndex((h) => ['location', '地点'].includes(h));
    const events = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (idxStart < 0 || idxEnd < 0) continue;
      const s = parseIsoSafe(cols[idxStart]);
      const e = parseIsoSafe(cols[idxEnd]);
      if (!isNaN(s) && !isNaN(e) && e > s) {
        events.push({
          title: idxTitle >= 0 && cols[idxTitle] ? cols[idxTitle] : '未命名课程',
          location: idxLoc >= 0 && cols[idxLoc] ? cols[idxLoc] : '',
          startMs: s,
          endMs: e
        });
      }
    }
    return events.sort((a, b) => a.startMs - b.startMs);
  }

  function buildIcsString(items, isPlan) {
    const fmtIcs = (ms) => {
      const d = new Date(ms);
      return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
    };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Run Web//CN'];
    items.forEach((item, i) => {
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:crp-${i}-${item.startMs}@campus-run`);
      if (isPlan) {
        lines.push(`SUMMARY:校园跑计划 #${i + 1}（评分 ${item.totalScore}）`);
        lines.push(`LOCATION:${state.cityName} · 校园操场`);
        lines.push(`DESCRIPTION:${item.note} | 气温 ${item.avgTemp}°C | 降水 ${item.maxPrecipMm}mm/h | ${item.maxWindScale}级风`);
      } else {
        lines.push(`SUMMARY:${item.title}`);
        if (item.location) lines.push(`LOCATION:${item.location}`);
      }
      lines.push(`DTSTART:${fmtIcs(item.startMs)}`);
      lines.push(`DTEND:${fmtIcs(item.endMs)}`);
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ==================== QWeather Live API & Mock Generator ====================
  function generateMockWeather(idx) {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const list = [];
    for (let h = 0; h < 72; h++) {
      const dt = new Date(base.getTime() + h * 3600000);
      const dayIdx = Math.floor(h / 24);
      const hour = dt.getHours();
      const diurnal = Math.sin(((hour - 8) / 24) * 2 * Math.PI);
      let temp = 17 + 5 * diurnal - dayIdx;
      let humidity = 60 - 12 * diurnal;
      let precipMm = 0, precipProb = 10, conditionText = '多云', conditionCode = '101', windScale = 2;
      let uvIndex = hour >= 6 && hour <= 18 ? Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI) * 6.5) : 0;

      if (idx === 1) {
        temp = 17.5 + 3.5 * diurnal - 0.5 * dayIdx;
        humidity = 86 - 6 * diurnal;
        uvIndex = hour >= 6 && hour <= 18 ? Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI) * 2.5) : 0;
        if (dayIdx === 0 && hour >= 16 && hour <= 19) { precipMm = 0.8; precipProb = 70; conditionText = '小雨'; conditionCode = '305'; windScale = 2; }
        else if (dayIdx === 1 && hour >= 6 && hour <= 10) { precipMm = 1.6; precipProb = 80; conditionText = '小雨'; conditionCode = '305'; windScale = 3; }
        else if (dayIdx === 1 && hour >= 16 && hour <= 21) { precipMm = 4.2; precipProb = 92; conditionText = '中雨'; conditionCode = '306'; windScale = 4; }
        else if (dayIdx === 2 && hour >= 11 && hour <= 15) { precipMm = 12.5; precipProb = 98; conditionText = '暴雨'; conditionCode = '310'; windScale = 6; }
        else if (dayIdx === 2 && hour >= 17 && hour <= 21) { precipMm = 2.1; precipProb = 85; conditionText = '小到中雨'; conditionCode = '305'; windScale = 3; }
        else { precipMm = 1.2; precipProb = 75; conditionText = '小雨'; conditionCode = '305'; windScale = 3; }
      } else if (idx === 2) {
        temp = 31 + 5.5 * diurnal;
        humidity = 72 - 10 * diurnal;
        uvIndex = hour >= 6 && hour <= 18 ? Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI) * 11.5) : 0;
        if (dayIdx === 1 && hour >= 15 && hour <= 18) { precipMm = 15; precipProb = 95; conditionText = '雷阵雨'; conditionCode = '302'; windScale = 6; temp -= 4; }
        else if (dayIdx === 2 && hour >= 19 && hour <= 21) { precipMm = 0.6; precipProb = 55; conditionText = '阵雨'; conditionCode = '300'; windScale = 3; temp -= 3.5; }
        else { precipMm = 0; precipProb = 15; conditionText = '晴'; conditionCode = '100'; windScale = 2; }
      } else {
        if (dayIdx === 0 && hour >= 16 && hour <= 20) { precipMm = 0; precipProb = 5; conditionText = '晴'; conditionCode = '100'; windScale = 2; }
        else if (dayIdx === 1 && hour >= 15 && hour <= 19) { precipMm = 1.4; precipProb = 75; conditionText = '小雨'; conditionCode = '305'; windScale = 3; humidity = 84; }
        else if (dayIdx === 1 && hour >= 20 && hour <= 22) { precipMm = 0; precipProb = 20; conditionText = '多云'; conditionCode = '101'; windScale = 3; }
        else if (dayIdx === 2 && hour >= 6 && hour <= 11) { precipMm = 0; precipProb = 15; conditionText = '多云'; conditionCode = '101'; windScale = 6; temp -= 4; }
        else if (dayIdx === 2 && hour >= 18 && hour <= 22) { precipMm = 6.5; precipProb = 90; conditionText = '中雨'; conditionCode = '306'; windScale = 5; humidity = 90; }
      }

      const clampedHum = Math.max(20, Math.min(100, humidity));
      const windSpeedMs = Number((windScale * 1.65).toFixed(1));
      const feelsLike = Number((temp + (temp >= 25 ? 0.04 * (clampedHum - 60) : -0.25 * Math.max(0, windSpeedMs - 2))).toFixed(1));
      list.push({
        timeMs: dt.getTime(),
        temp: Number(temp.toFixed(1)),
        feelsLike,
        conditionText,
        conditionCode,
        precipMm: Number(precipMm.toFixed(2)),
        precipProb: Math.round(precipProb),
        humidity: Math.round(clampedHum),
        windScale,
        uvIndex: Number(uvIndex.toFixed(1))
      });
    }
    return list;
  }

  function parseV1Hourly(data) {
    return ((data && data.hours) || []).map((item) => {
      const temp = Number((item.temperature && item.temperature.value) ?? 18);
      const feelsLike = Number((item.feelsLike && item.feelsLike.value) ?? temp);
      const humRaw = Number(item.humidity ?? 0.55);
      const probRaw = Number((item.precipitation && item.precipitation.probability) ?? 0);
      return {
        timeMs: parseIsoSafe(item.forecastTime),
        temp: Number(temp.toFixed(1)),
        feelsLike: Number(feelsLike.toFixed(1)),
        conditionText: (item.condition && item.condition.text) || '未知',
        conditionCode: String((item.condition && item.condition.code) || '100'),
        precipMm: Number(Number((item.precipitation && item.precipitation.amount && item.precipitation.amount.value) ?? 0).toFixed(2)),
        precipProb: Math.round(probRaw <= 1 ? probRaw * 100 : probRaw),
        humidity: Math.round(humRaw <= 1 ? humRaw * 100 : humRaw),
        windScale: parseWindScale(item.wind && item.wind.scale),
        uvIndex: Number(Number(item.uvIndex ?? 0).toFixed(1))
      };
    }).sort((a, b) => a.timeMs - b.timeMs);
  }

  function parseV7Hourly(data) {
    return ((data && data.hourly) || []).map((item) => {
      const timeMs = parseIsoSafe(item.fxTime);
      const temp = Number(item.temp ?? 18);
      const windSpeedMs = Number(item.windSpeed ?? 7.2) / 3.6;
      const humidity = Number(item.humidity ?? 55);
      const cloud = Number(item.cloud ?? 0);
      const hour = new Date(timeMs).getHours();
      const sun = hour >= 6 && hour <= 18 ? Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI)) : 0;
      return {
        timeMs,
        temp: Number(temp.toFixed(1)),
        feelsLike: Number((temp + (temp >= 24 ? 0.04 * (humidity - 60) : -0.3 * Math.max(0, windSpeedMs - 2))).toFixed(1)),
        conditionText: item.text || '未知',
        conditionCode: String(item.icon || '100'),
        precipMm: Number(Number(item.precip ?? 0).toFixed(2)),
        precipProb: Math.round(Number(item.pop ?? 0)),
        humidity: Math.round(humidity),
        windScale: parseWindScale(item.windScale),
        uvIndex: Number((sun * (1 - 0.65 * (cloud / 100)) * 9).toFixed(1))
      };
    }).sort((a, b) => a.timeMs - b.timeMs);
  }

  async function qwFetchJson(url, headers) {
    const resp = await fetch(url, { method: 'GET', headers });
    if (resp.status === 401) throw new Error('鉴权失败 (401)：请检查 API Host 与 API Key / JWT');
    if (resp.status === 403) throw new Error('无权访问 (403)：请确认和风控制台已开通逐小时预报接口');
    if (!resp.ok) throw new Error(`和风天气返回错误 HTTP ${resp.status}`);
    const data = await resp.json();
    if (data && data.error) throw new Error(`和风错误：${data.error.title || ''} ${data.error.detail || ''}`);
    if (data && data.code && String(data.code) !== '200') throw new Error(`和风业务错误码 code=${data.code}`);
    return data;
  }

  async function fetchLiveQWeather() {
    const host = normalizeHost(state.qwHost);
    if (!host) throw new Error('请先填写和风天气专属 API Host（例如 abcxyz.qweatherapi.com）');
    const headers = {};
    if (state.qwJwt.trim()) headers.Authorization = `Bearer ${state.qwJwt.trim()}`;
    else if (state.qwKey.trim()) headers['X-QW-Api-Key'] = state.qwKey.trim();
    else throw new Error('请先填写和风 API Key 或 JWT Token');

    const customCity = $('customCityInput').value.trim();
    if (customCity) {
      const geoUrl = `${host}/geo/v2/city/lookup?location=${encodeURIComponent(customCity)}&lang=zh&number=1`;
      const geoData = await qwFetchJson(geoUrl, headers);
      const loc = geoData.location && geoData.location[0];
      if (!loc) throw new Error(`未找到城市或区县「${customCity}」`);
      state.cityName = `${loc.adm1 || ''} ${loc.name}`.trim();
      state.lat = Number(Number(loc.lat).toFixed(2));
      state.lon = Number(Number(loc.lon).toFixed(2));
    }

    const latR = Number(state.lat).toFixed(2);
    const lonR = Number(state.lon).toFixed(2);
    const cacheKey = `${WEATHER_CACHE_PREFIX}${latR}_${lonR}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached && Date.now() - cached.savedAt < 30 * 60 * 1000 && Array.isArray(cached.weather)) {
        return { weather: cached.weather, label: `${cached.label}（本地缓存）` };
      }
    } catch (_) { /* ignore */ }

    let weather = [];
    let label = '和风 Weather API v1';
    try {
      const v1 = await qwFetchJson(`${host}/weather/v1/hourly/${latR}/${lonR}?hours=72&localTime=true&lang=zh`, headers);
      weather = parseV1Hourly(v1);
    } catch (_) {
      try {
        const v7 = await qwFetchJson(`${host}/v7/weather/72h?location=${lonR},${latR}&lang=zh`, headers);
        weather = parseV7Hourly(v7);
        label = '和风 Weather API v7 (72h)';
      } catch (__) {
        const v724 = await qwFetchJson(`${host}/v7/weather/24h?location=${lonR},${latR}&lang=zh`, headers);
        weather = parseV7Hourly(v724);
        label = '和风 Weather API v7 (24h)';
      }
    }

    try {
      localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), weather, label }));
    } catch (_) { /* ignore */ }
    return { weather, label };
  }

  // ==================== Core Planning & Scoring Engine ====================
  function isSevere(w) {
    return SEVERE_CODES.has(String(w.conditionCode)) || SEVERE_KEYWORDS.some((kw) => String(w.conditionText || '').includes(kw));
  }

  function planRuns() {
    const { events, weather, tolerance, rules } = state;
    if (!weather.length) return { selected: [], candidates: [], eligibleCount: 0, blockedCount: 0, rushAlert: '' };

    const forecastStart = weather[0].timeMs;
    const forecastEnd = weather[weather.length - 1].timeMs + 3600000;
    const bufMs = rules.commuteBufferMinutes * 60000;
    const durMs = rules.durationMinutes * 60000;
    const stepMs = 30 * 60000;

    const sortedBusy = events
      .filter((ev) => ev.endMs > ev.startMs)
      .map((ev) => [ev.startMs - bufMs, ev.endMs + bufMs])
      .sort((a, b) => a[0] - b[0]);
    const busy = [];
    for (const iv of sortedBusy) {
      if (!busy.length || iv[0] > busy[busy.length - 1][1]) busy.push([iv[0], iv[1]]);
      else busy[busy.length - 1][1] = Math.max(busy[busy.length - 1][1], iv[1]);
    }

    const windows = [];
    const curDay = new Date(forecastStart); curDay.setHours(0, 0, 0, 0);
    const lastDay = new Date(forecastEnd); lastDay.setHours(0, 0, 0, 0);
    while (curDay <= lastDay) {
      const openDt = new Date(curDay); openDt.setHours(rules.validStartHour, 0, 0, 0);
      const closeDt = new Date(curDay); closeDt.setHours(rules.validEndHour, 0, 0, 0);
      const dayOpen = Math.max(openDt.getTime(), forecastStart);
      const dayClose = Math.min(closeDt.getTime(), forecastEnd);
      if (dayClose > dayOpen) {
        let segs = [[dayOpen, dayClose]];
        for (const [bs, be] of busy) {
          if (be <= dayOpen || bs >= dayClose) continue;
          const next = [];
          for (const [fs, fe] of segs) {
            if (be <= fs || bs >= fe) next.push([fs, fe]);
            else { if (bs > fs) next.push([fs, bs]); if (be < fe) next.push([be, fe]); }
          }
          segs = next;
        }
        for (const [fs, fe] of segs) {
          const rem = new Date(fs).getMinutes() % 30;
          let s = rem === 0 ? fs : fs + (30 - rem) * 60000;
          while (s + durMs <= fe) { windows.push([s, s + durMs]); s += stepMs; }
        }
      }
      curDay.setDate(curDay.getDate() + 1);
    }

    const candidates = [];
    for (const [ws, we] of windows) {
      const samples = weather.filter((w) => w.timeMs < we && w.timeMs + 3600000 > ws);
      if (!samples.length) continue;
      const n = samples.length;
      const avgTemp = samples.reduce((a, w) => a + w.temp, 0) / n;
      const avgFeels = samples.reduce((a, w) => a + w.feelsLike, 0) / n;
      const maxPrecipMm = Math.max.apply(null, samples.map((w) => w.precipMm));
      const maxPrecipProb = Math.max.apply(null, samples.map((w) => w.precipProb));
      const maxWindScale = Math.max.apply(null, samples.map((w) => w.windScale));
      const avgHumidity = samples.reduce((a, w) => a + w.humidity, 0) / n;
      const maxUv = Math.max.apply(null, samples.map((w) => w.uvIndex));
      const severe = samples.find(isSevere);
      const rainy = samples.find((w) => w.precipMm > 0);
      const cond = severe ? severe.conditionText : (rainy ? rainy.conditionText : samples[0].conditionText);

      const reasons = [], warnings = [];
      if (severe) {
        if (tolerance.blockSevereHazards) reasons.push(`高危拦截（${cond}）`);
        else warnings.push(`安全警示：预报「${cond}」，务必注意防雷防滑`);
      }
      if (avgTemp < tolerance.tempMin) reasons.push(`气温偏低(${avgTemp.toFixed(1)}°C < ${tolerance.tempMin}°C)`);
      if (avgTemp > tolerance.tempMax) reasons.push(`气温偏高(${avgTemp.toFixed(1)}°C > ${tolerance.tempMax}°C)`);
      if (maxPrecipMm > tolerance.maxPrecipMm + 1e-6) reasons.push(`降水量超标(${maxPrecipMm.toFixed(1)} > ${tolerance.maxPrecipMm.toFixed(1)}mm/h)`);
      if (maxPrecipProb > tolerance.maxPrecipProb) reasons.push(`降水概率超标(${maxPrecipProb}% > ${tolerance.maxPrecipProb}%)`);
      if (maxWindScale > tolerance.maxWindScale) reasons.push(`风力超标(${maxWindScale}级 > ${tolerance.maxWindScale}级)`);
      if (avgHumidity > tolerance.maxHumidity) reasons.push(`湿度超标(${Math.round(avgHumidity)}% > ${tolerance.maxHumidity}%)`);

      if (maxPrecipMm >= 0.1) warnings.push('有降水，建议穿防滑跑鞋、注意手机防水');
      if (avgTemp <= 5) warnings.push('气温偏低，注意充分热身和跑后保暖');
      if (avgTemp >= 30) warnings.push('气温偏高，注意补水防暑');

      const tSpan = Math.max(8, (tolerance.tempMax - tolerance.tempMin) / 2);
      const tempScore = 30 * Math.exp(-Math.pow(Math.abs(avgTemp - tolerance.idealTemp) / (tSpan * 0.75), 2));
      const isWet = maxPrecipMm >= 0.05 || maxPrecipProb >= 30;
      let rainScore = 25;
      if (!isWet) {
        rainScore = tolerance.rainPreference > 15 ? Math.max(19, 24 - (tolerance.rainPreference - 15) * 0.12) : 25;
      } else {
        const intensity = Math.max(maxPrecipMm, (maxPrecipProb / 100) * 0.8);
        if (tolerance.rainPreference < 0) {
          rainScore = Math.max(1, 24 - (intensity * 4.5 + (maxPrecipProb / 100) * 8) * (0.4 + 0.8 * Math.abs(tolerance.rainPreference) / 100));
        } else if (tolerance.rainPreference === 0) {
          rainScore = Math.max(12, 22.5 - Math.min(10, intensity * 1.4));
        } else {
          const love = tolerance.rainPreference / 50;
          rainScore = maxPrecipMm >= 0.1 && maxPrecipMm <= 2.8 ? Math.min(25, 20.5 + 4.5 * love) : Math.max(10, 23 - Math.max(0, maxPrecipMm - 2.8) * 1.5);
        }
      }
      const windScore = maxWindScale <= 3 ? (maxWindScale >= 1 ? 15 : 13.5) : Math.max(2, 15 - (maxWindScale - 3) * 3);
      let humPen = avgHumidity > 70 ? ((avgHumidity - 70) / 30) * 6.5 : 0;
      if (maxPrecipMm > 0 && tolerance.rainPreference > 0) humPen *= 0.4;
      const humUvScore = Math.max(2, 15 - humPen - Math.max(0, ((maxUv - 4) / 8) * 6));
      const hFloat = new Date(ws).getHours() + new Date(ws).getMinutes() / 60;
      let timeScore = 12, timeNote = '';
      if (rules.preferredPeriod === '傍晚优先' && hFloat >= 16.5 && hFloat <= 19.5) { timeScore = 15; timeNote = '黄金傍晚时段'; }
      else if (rules.preferredPeriod === '晨跑优先' && hFloat >= 6 && hFloat <= 8.5) { timeScore = 15; timeNote = '契合晨跑偏好'; }
      else if (rules.preferredPeriod === '夜跑优先' && hFloat >= 19 && hFloat <= 21.2) { timeScore = 15; timeNote = '契合夜跑偏好'; }
      else if (rules.preferredPeriod === '均衡') { timeScore = 13.5; }
      if (rules.avoidPostMeal && ((hFloat >= 12 && hFloat <= 13.2) || (hFloat >= 18 && hFloat <= 18.8))) {
        timeScore = Math.max(5, timeScore - 3.5);
        timeNote = '距饭点较近，注意消化间隔';
      }

      const totalScore = Number((tempScore + rainScore + windScore + humUvScore + timeScore).toFixed(1));
      const isEligible = reasons.length === 0;
      const note = isEligible
        ? [`${cond} ${avgTemp.toFixed(1)}°C`, `${maxWindScale}级风`, maxPrecipMm >= 0.1 ? (tolerance.rainPreference > 0 ? `小雨 ${maxPrecipMm.toFixed(1)}mm/h（符合雨中跑偏好）` : `有雨 ${maxPrecipMm.toFixed(1)}mm/h（容忍范围内可补跑）`) : '无明显降水', timeNote].filter(Boolean).join(' · ')
        : reasons.join('；');

      candidates.push({
        startMs: ws, endMs: we, dateBadge: fmtDate(ws), timeRange: fmtRange(ws, we),
        avgTemp: Number(avgTemp.toFixed(1)), avgFeels: Number(avgFeels.toFixed(1)),
        maxPrecipMm, maxPrecipProb, maxWindScale, avgHumidity: Math.round(avgHumidity),
        summaryCondition: cond, isEligible, reasons, warnings, totalScore, note,
        breakdown: [
          { k: '温度', v: Number(tempScore.toFixed(1)), m: 30 },
          { k: '降水', v: Number(rainScore.toFixed(1)), m: 25 },
          { k: '风力', v: Number(windScore.toFixed(1)), m: 15 },
          { k: '湿热', v: Number(humUvScore.toFixed(1)), m: 15 },
          { k: '时段', v: Number(timeScore.toFixed(1)), m: 15 }
        ]
      });
    }

    const eligible = candidates.filter((c) => c.isEligible).sort((a, b) => b.totalScore - a.totalScore);
    const selected = [];
    const usedDays = new Set();
    for (const c of eligible) {
      if (selected.length >= rules.targetRuns) break;
      const dk = dayKey(c.startMs);
      if (usedDays.has(dk)) continue;
      selected.push(c); usedDays.add(dk);
    }
    if (selected.length < rules.targetRuns) {
      for (const c of eligible) {
        if (selected.length >= rules.targetRuns) break;
        if (selected.some((s) => Math.abs(c.startMs - s.startMs) < 6 * 3600000)) continue;
        selected.push(c);
      }
    }
    selected.sort((a, b) => a.startMs - b.startMs);

    let rushAlert = '';
    if (!candidates.length) {
      rushAlert = '当前课表在预报期内没有满足单次耗时的连续空闲时间，可调小单次耗时或通勤缓冲。';
    } else if (!eligible.length) {
      rushAlert = '所有空闲窗口均被当前滑块拦截。如本周校园跑临近截止，可切换「期末死线」或向右拖动降水量滑块解锁窗口。';
    } else {
      const days = Array.from(new Set(candidates.map((c) => dayKey(c.startMs)))).sort();
      const d0 = days[0];
      const d0Elig = eligible.filter((c) => dayKey(c.startMs) === d0);
      const laterElig = eligible.filter((c) => dayKey(c.startMs) > d0);
      if (d0Elig.length && !laterElig.length) {
        rushAlert = `抢跑预警：后两天天气恶化已无合适窗口，建议抓住今天 ${d0Elig[0].timeRange}（${d0Elig[0].totalScore}分）先跑一次。`;
      } else if (d0Elig.length && laterElig.length && d0Elig[0].totalScore - laterElig[0].totalScore >= 12) {
        rushAlert = `天气提醒：今天 ${d0Elig[0].timeRange} 条件优于后两天（${d0Elig[0].totalScore}分 vs ${laterElig[0].totalScore}分），建议优先今天打卡。`;
      }
    }

    return { selected, candidates, eligibleCount: eligible.length, blockedCount: candidates.length - eligible.length, rushAlert };
  }

  // ==================== Rendering ====================
  function precipLabel(mm) {
    if (mm === 0) return '无雨';
    if (mm <= 0.5) return '毛毛雨';
    if (mm <= 2.5) return '小雨可跑';
    if (mm <= 8) return '中雨照跑';
    return '大雨冲刺';
  }

  function rainPrefLabel(v) {
    if (v <= -60) return '极度避雨';
    if (v < 0) return '偏爱晴天';
    if (v === 0) return '佛系补跑';
    if (v <= 25) return '微雨加分';
    return '爱雨中跑';
  }

  function renderChart(plan) {
    const weather = state.weather;
    if (!weather.length) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const tempStroke = isDark ? '#e5e5e5' : '#191919';
    const W = 700, H = 186, padL = 34, padR = 34, padT = 16, padB = 26;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const t0 = weather[0].timeMs, tSpan = Math.max(1, weather[weather.length - 1].timeMs - t0);
    const xOf = (ms) => padL + ((ms - t0) / tSpan) * plotW;

    const temps = weather.map((w) => w.temp);
    const minT = Math.min.apply(null, temps.concat([state.tolerance.tempMin])) - 3;
    const maxT = Math.max.apply(null, temps.concat([state.tolerance.tempMax])) + 3;
    const yTemp = (t) => padT + plotH - ((t - minT) / Math.max(1, maxT - minT)) * plotH;

    const maxP = Math.max.apply(null, [6, state.tolerance.maxPrecipMm].concat(weather.map((w) => w.precipMm)));
    const yPrecip = (p) => padT + plotH - (p / maxP) * plotH;

    const recRects = plan.selected.map((s, i) => {
      const x1 = xOf(s.startMs), x2 = Math.max(x1 + 10, xOf(s.endMs));
      return `<rect x="${x1.toFixed(1)}" y="${padT}" width="${(x2 - x1).toFixed(1)}" height="${plotH}" fill="#0abab5" opacity="0.18" stroke="#0abab5" stroke-width="0.8"/>`
        + `<text x="${(x1 + 3).toFixed(1)}" y="${padT + 12}" fill="#07908c" font-size="11" font-weight="600">#${i + 1}</text>`;
    }).join('');

    const barW = Math.max(3, plotW / weather.length - 1.8);
    const rainBars = weather.map((w) => {
      if (w.precipMm <= 0) return '';
      const x = xOf(w.timeMs) - barW / 2;
      const y = yPrecip(w.precipMm);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padT + plotH - y).toFixed(1)}" fill="#81d8d0" opacity="0.78" rx="1"/>`;
    }).join('');

    const tempPts = weather.map((w) => `${xOf(w.timeMs).toFixed(1)},${yTemp(w.temp).toFixed(1)}`).join(' ');
    const yPThresh = yPrecip(state.tolerance.maxPrecipMm);

    const tickStep = Math.max(1, Math.floor(weather.length / 6));
    const xTicks = [];
    for (let i = 0; i < weather.length; i += tickStep) {
      const w = weather[i];
      const d = new Date(w.timeMs);
      const label = d.getHours() === 0 ? `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}` : `${pad2(d.getHours())}:00`;
      xTicks.push(`<text x="${xOf(w.timeMs).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--muted)" font-size="11">${label}</text>`);
    }

    $('chartWrap').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:460px;height:auto;display:block;">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)" stroke-width="0.8" />
        ${recRects}
        ${rainBars}
        <line x1="${padL}" y1="${yPThresh.toFixed(1)}" x2="${W - padR}" y2="${yPThresh.toFixed(1)}" stroke="#0abab5" stroke-dasharray="3 3" stroke-width="1" />
        <text x="${W - padR - 2}" y="${Math.max(padT + 11, yPThresh - 4).toFixed(1)}" text-anchor="end" fill="#07908c" font-size="11">降水上限 ${state.tolerance.maxPrecipMm.toFixed(1)}mm</text>
        <polyline fill="none" stroke="${tempStroke}" stroke-width="1.65" points="${tempPts}" />
        <text x="${padL - 5}" y="${padT + 9}" text-anchor="end" fill="var(--muted)" font-size="11">${Math.round(maxT)}°</text>
        <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" fill="var(--muted)" font-size="11">${Math.round(minT)}°</text>
        ${xTicks.join('')}
      </svg>`;
  }

  function renderAll() {
    const t = state.tolerance;
    $('slPrecip').value = t.maxPrecipMm;
    $('slRainPref').value = t.rainPreference;
    $('slProb').value = t.maxPrecipProb;
    $('slWind').value = t.maxWindScale;
    $('slTempMin').value = t.tempMin;
    $('slTempMax').value = t.tempMax;
    $('slIdealTemp').value = t.idealTemp;
    $('slHumidity').value = t.maxHumidity;
    $('chkSevere').checked = t.blockSevereHazards;

    $('valPrecip').textContent = `${t.maxPrecipMm.toFixed(1)} mm/h · ${precipLabel(t.maxPrecipMm)}`;
    $('valRainPref').textContent = `${t.rainPreference > 0 ? '+' : ''}${t.rainPreference} · ${rainPrefLabel(t.rainPreference)}`;
    $('valProb').textContent = `${t.maxPrecipProb}%`;
    $('valWind').textContent = `${t.maxWindScale} 级`;
    $('valTempMin').textContent = `${t.tempMin}°C`;
    $('valTempMax').textContent = `${t.tempMax}°C`;
    $('valIdealTemp').textContent = `${t.idealTemp}°C`;
    $('valHumidity').textContent = `${t.maxHumidity}%`;

    $('slDuration').value = state.rules.durationMinutes;
    $('valDuration').textContent = `${state.rules.durationMinutes} 分钟`;
    $('slBuffer').value = state.rules.commuteBufferMinutes;
    $('valBuffer').textContent = `${state.rules.commuteBufferMinutes} 分钟`;
    $('slTargetRuns').value = state.rules.targetRuns;
    $('valTargetRuns').textContent = `${state.rules.targetRuns} 次`;
    $('selPeriod').value = state.rules.preferredPeriod;
    $('chkMeal').checked = state.rules.avoidPostMeal;

    const plan = planRuns();
    state.lastPlan = plan;

    $('topbarCity').textContent = state.cityName;
    $('weatherStatus').textContent = `当前数据源：${state.weatherSourceLabel}（${state.weather.length} 小时逐小时预报）`;
    $('coordReadout').textContent = `坐标 ${Number(state.lat).toFixed(2)}, ${Number(state.lon).toFixed(2)}`;
    $('kpiEvents').textContent = state.events.length;
    $('kpiEligible').textContent = plan.eligibleCount;
    $('kpiBlocked').textContent = plan.blockedCount;

    // Presets with clean black-line icons
    $('presetGrid').innerHTML = Object.values(PRESETS).map((p) => (
      `<button data-preset="${p.id}" class="preset-btn ${state.activePreset === p.id ? 'active' : ''}">${SVG[p.icon]}<span>${p.name}</span></button>`
    )).join('');
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.onclick = () => {
        const p = PRESETS[btn.dataset.preset];
        state.activePreset = p.id;
        state.tolerance = Object.assign({}, p);
        saveState();
        renderAll();
      };
    });

    // Rush Alert
    const alertEl = $('rushAlert');
    if (plan.rushAlert) {
      alertEl.classList.remove('hidden');
      alertEl.className = `notice ${plan.eligibleCount === 0 ? 'notice-danger' : 'notice-warn'}`;
      alertEl.innerHTML = `${SVG.alert}<span>${plan.rushAlert}</span>`;
    } else {
      alertEl.classList.add('hidden');
    }

    renderChart(plan);

    // Recommendations (WeChat Flat List Style)
    $('recTitle').textContent = `推荐校园跑时间（目标 ${state.rules.targetRuns} 次）`;
    if (!plan.selected.length) {
      $('recCards').innerHTML = `<div class="panel-pad" style="text-align:center;color:var(--muted);font-size:13px;">暂无符合当前滑块阈值的窗口，可切换「期末死线」或向右滑动降水量滑块。</div>`;
    } else {
      $('recCards').innerHTML = plan.selected.map((s, idx) => `
        <article class="rec-item">
          <div class="rec-top">
            <div class="rec-main">
              <div class="rec-rank">0${idx + 1}</div>
              <div>
                <div class="rec-time">${s.timeRange}</div>
                <div class="rec-date">${s.dateBadge}</div>
              </div>
            </div>
            <div class="rec-score">
              <span class="score-num">${s.totalScore}</span><span class="score-unit">分</span>
            </div>
          </div>
          <div class="meta-line">
            <span class="meta-piece">${SVG.cloud}${s.summaryCondition} ${s.avgTemp}°C（体感 ${s.avgFeels}°C）</span>
            <span class="meta-piece">${SVG.drop}${s.maxPrecipMm}mm/h (${s.maxPrecipProb}%)</span>
            <span class="meta-piece">${SVG.wind}${s.maxWindScale}级 · 湿度 ${s.avgHumidity}%</span>
          </div>
          <div class="note-line">${s.note}</div>
          ${s.warnings.map((w) => `<div class="warn-line">${SVG.alert}<span>${w}</span></div>`).join('')}
          <div class="chips">
            ${s.breakdown.map((b) => `<span class="chip">${b.k} ${b.v}/${b.m}</span>`).join('')}
          </div>
        </article>
      `).join('');
    }

    // Diagnostics
    $('diagTitle').textContent = `全部空闲窗口诊断（${plan.candidates.length} 个）`;
    $('diagList').innerHTML = plan.candidates.map((c) => `
      <div class="list-row">
        <div>
          <div class="row-title">${c.dateBadge} ${c.timeRange}</div>
          <div class="row-sub">${c.summaryCondition} · ${c.avgTemp}°C · 降水 ${c.maxPrecipMm}mm/h · ${c.maxWindScale}级</div>
        </div>
        <div class="${c.isEligible ? 'status-ok' : 'status-block'}">${c.isEligible ? c.totalScore + ' 分' : c.note}</div>
      </div>
    `).join('');

    // Schedule List
    $('schedCountTitle').textContent = `当前课表（${state.events.length} 节）`;
    $('scheduleList').innerHTML = state.events.length
      ? state.events.map((ev, i) => `
        <div class="list-row">
          <div>
            <div class="row-title">${ev.title}</div>
            <div class="row-sub">${fmtDate(ev.startMs)} ${fmtRange(ev.startMs, ev.endMs)} · ${ev.location || '-'}</div>
          </div>
          <button data-del="${i}" class="del-btn del-ev" aria-label="删除">${SVG.trash}</button>
        </div>
      `).join('')
      : `<div class="panel-pad" style="color:var(--muted);font-size:13px;">当前没有日程，所有校园跑有效时段均视为空闲。</div>`;

    document.querySelectorAll('.del-ev').forEach((btn) => {
      btn.onclick = () => {
        state.events.splice(Number(btn.dataset.del), 1);
        saveState();
        renderAll();
      };
    });

    const isMock = state.weatherMode === 'mock';
    $('modeMockBtn').className = `btn ${isMock ? 'btn-primary' : 'btn-secondary'}`;
    $('modeLiveBtn').className = `btn ${!isMock ? 'btn-primary' : 'btn-secondary'}`;
    $('mockConfigCard').classList.toggle('hidden', !isMock);
    $('liveConfigCard').classList.toggle('hidden', isMock);
    $('quickScenarioWrap').classList.toggle('hidden', !isMock);
  }

  // ==================== Event Wiring ====================
  function initUI() {
    $('selCity').innerHTML = CITIES.map((c, idx) => `<option value="${idx}">${c.name} (${c.lat}, ${c.lon})</option>`).join('');
    $('selCity').value = String(state.cityIndex);
    $('quickScenario').value = String(state.scenarioIdx);
    $('selScenarioSettings').value = String(state.scenarioIdx);
    $('qwHost').value = state.qwHost;
    $('qwKey').value = state.qwKey;
    $('qwJwt').value = state.qwJwt;

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    $('addStart').value = `${todayStr}T14:00`;
    $('addEnd').value = `${todayStr}T15:40`;

    // Light mode default like WeChat; respects explicit user choice
    const savedTheme = localStorage.getItem('crp_theme');
    if (savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    $('themeToggle').onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('crp_theme', next);
      renderAll();
    };

    const bindSlider = (id, field, parseFn) => {
      $(id).oninput = (e) => {
        state.tolerance[field] = parseFn(e.target.value);
        if (field === 'tempMin' && state.tolerance.tempMin >= state.tolerance.tempMax) state.tolerance.tempMax = state.tolerance.tempMin + 2;
        if (field === 'tempMax' && state.tolerance.tempMax <= state.tolerance.tempMin) state.tolerance.tempMin = state.tolerance.tempMax - 2;
        state.activePreset = 'custom';
        saveState();
        renderAll();
      };
    };
    bindSlider('slPrecip', 'maxPrecipMm', parseFloat);
    bindSlider('slRainPref', 'rainPreference', Number);
    bindSlider('slProb', 'maxPrecipProb', Number);
    bindSlider('slWind', 'maxWindScale', Number);
    bindSlider('slTempMin', 'tempMin', Number);
    bindSlider('slTempMax', 'tempMax', Number);
    bindSlider('slIdealTemp', 'idealTemp', Number);
    bindSlider('slHumidity', 'maxHumidity', Number);
    $('chkSevere').onchange = (e) => {
      state.tolerance.blockSevereHazards = e.target.checked;
      state.activePreset = 'custom';
      saveState();
      renderAll();
    };

    $('toggleSlidersBtn').onclick = () => {
      state.slidersExpanded = !state.slidersExpanded;
      $('slidersBody').classList.toggle('hidden', !state.slidersExpanded);
      $('toggleSlidersBtn').textContent = state.slidersExpanded ? '收起' : '展开';
    };

    const toggleDiag = () => {
      state.diagExpanded = !state.diagExpanded;
      $('diagList').classList.toggle('hidden', !state.diagExpanded);
      $('diagHint').classList.toggle('hidden', state.diagExpanded);
      $('diagChevron').textContent = state.diagExpanded ? '收起' : '展开';
    };
    $('toggleDiagBtn').onclick = toggleDiag;
    $('diagHint').onclick = toggleDiag;

    $('slDuration').oninput = (e) => { state.rules.durationMinutes = Number(e.target.value); saveState(); renderAll(); };
    $('slBuffer').oninput = (e) => { state.rules.commuteBufferMinutes = Number(e.target.value); saveState(); renderAll(); };
    $('slTargetRuns').oninput = (e) => { state.rules.targetRuns = Number(e.target.value); saveState(); renderAll(); };
    $('selPeriod').onchange = (e) => { state.rules.preferredPeriod = e.target.value; saveState(); renderAll(); };
    $('chkMeal').onchange = (e) => { state.rules.avoidPostMeal = e.target.checked; saveState(); renderAll(); };

    $('scheduleFileInput').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        const ws = state.weather[0].timeMs, we = state.weather[state.weather.length - 1].timeMs + 3600000;
        const parsed = file.name.toLowerCase().endsWith('.csv') ? parseCsvText(text) : parseIcsText(text, ws, we);
        const fb = $('importFeedback');
        fb.classList.remove('hidden');
        if (parsed.length) {
          state.events = parsed;
          saveState();
          fb.textContent = `已导入 ${parsed.length} 节课程/日程，并保存到本地浏览器。`;
          renderAll();
        } else {
          fb.textContent = '未在当前预报 72 小时范围内匹配到有效日程，请检查日期范围。';
        }
      };
      reader.readAsText(file, 'utf-8');
    };

    $('resetSampleBtn').onclick = () => {
      state.events = generateSampleSchedule(new Date(state.weather[0].timeMs));
      saveState();
      renderAll();
    };
    $('downloadSampleIcsBtn').onclick = () => {
      downloadFile(buildIcsString(generateSampleSchedule(), false), 'sample_university_schedule.ics', 'text/calendar;charset=utf-8');
    };
    $('clearEventsBtn').onclick = () => { state.events = []; saveState(); renderAll(); };
    $('addEventBtn').onclick = () => {
      const title = $('addTitle').value.trim() || '自定义日程';
      const location = $('addLoc').value.trim();
      const s = parseIsoSafe($('addStart').value);
      const e = parseIsoSafe($('addEnd').value);
      if (isNaN(s) || isNaN(e) || e <= s) {
        alert('请选择有效的开始和结束时间（结束时间需晚于开始时间）');
        return;
      }
      state.events.push({ title, location, startMs: s, endMs: e });
      state.events.sort((a, b) => a.startMs - b.startMs);
      $('addTitle').value = '';
      saveState();
      renderAll();
    };
    $('exportIcsBtn').onclick = () => {
      if (!state.lastPlan || !state.lastPlan.selected.length) {
        alert('当前暂无可导出的推荐窗口，请先调整滑块解锁窗口。');
        return;
      }
      downloadFile(buildIcsString(state.lastPlan.selected, true), 'campus_run_plan.ics', 'text/calendar;charset=utf-8');
    };

    const applyMock = (idx) => {
      state.weatherMode = 'mock';
      state.scenarioIdx = Number(idx);
      $('quickScenario').value = String(idx);
      $('selScenarioSettings').value = String(idx);
      state.weather = generateMockWeather(state.scenarioIdx);
      state.weatherSourceLabel = `模拟：${SCENARIOS[state.scenarioIdx]}`;
      saveState();
      renderAll();
    };
    $('quickScenario').onchange = (e) => applyMock(e.target.value);
    $('selScenarioSettings').onchange = (e) => applyMock(e.target.value);
    $('modeMockBtn').onclick = () => applyMock(state.scenarioIdx);
    $('modeLiveBtn').onclick = () => { state.weatherMode = 'live'; saveState(); renderAll(); };

    $('selCity').onchange = (e) => {
      const idx = Number(e.target.value);
      const c = CITIES[idx];
      state.cityIndex = idx;
      state.cityName = c.name;
      state.lat = c.lat;
      state.lon = c.lon;
      $('customCityInput').value = '';
      saveState();
      renderAll();
    };

    $('gpsBtn').onclick = () => {
      if (!navigator.geolocation) {
        alert('当前浏览器不支持定位，请直接选择上方城市。');
        return;
      }
      $('gpsBtn').innerHTML = `${SVG.pin}定位中...`;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          state.lat = Number(pos.coords.latitude.toFixed(2));
          state.lon = Number(pos.coords.longitude.toFixed(2));
          state.cityName = `当前位置 (${state.lat}, ${state.lon})`;
          $('gpsBtn').innerHTML = `${SVG.pin}自动定位学校`;
          saveState();
          renderAll();
        },
        () => {
          $('gpsBtn').innerHTML = `${SVG.pin}自动定位学校`;
          alert('未获得定位权限（需 HTTPS 并允许浏览器定位），可直接选择城市。');
        },
        { timeout: 8000 }
      );
    };

    ['qwHost', 'qwKey', 'qwJwt'].forEach((id) => {
      $(id).oninput = (e) => { state[id] = e.target.value; saveState(); };
    });

    $('fetchLiveBtn').onclick = async () => {
      const errBox = $('liveErrorBox');
      errBox.classList.add('hidden');
      $('fetchLiveBtn').textContent = '正在拉取和风天气...';
      try {
        const res = await fetchLiveQWeather();
        state.weatherMode = 'live';
        state.weather = res.weather;
        state.weatherSourceLabel = res.label;
        saveState();
        renderAll();
        alert(`已更新 ${state.cityName} 未来 ${res.weather.length} 小时天气`);
      } catch (err) {
        errBox.textContent = err.message || '请求失败，请检查和风 API Host / Key 及网络';
        errBox.classList.remove('hidden');
      } finally {
        $('fetchLiveBtn').textContent = '拉取和风 72 小时天气';
      }
    };

    $('clearCacheBtn').onclick = () => {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(WEATHER_CACHE_PREFIX)) localStorage.removeItem(k);
      });
      alert('已清除本地天气缓存。');
    };

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.tab;
        state.activeTab = target;
        $('topbarTitle').textContent = TAB_TITLES[target] || '校园跑规划';
        ['plan', 'schedule', 'settings'].forEach((t) => {
          $(`tab-${t}`).classList.toggle('hidden', t !== target);
        });
        document.querySelectorAll('.nav-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.tab === target);
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
  }

  // ==================== Boot ====================
  loadState();
  if (!state.weather.length) {
    state.weather = generateMockWeather(state.scenarioIdx);
    state.weatherSourceLabel = `模拟：${SCENARIOS[state.scenarioIdx]}`;
  }
  if (!state.events.length) {
    state.events = generateSampleSchedule(new Date(state.weather[0].timeMs));
  }
  initUI();
  renderAll();
})();
