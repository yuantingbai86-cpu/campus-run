/**
 * 校园跑智能规划助手 · 4-Tab WeChat Flat + Tiffany Blue + Orange Chart Highlight
 * 默认干净启动（无预设地区、无预设课表、无预设天气），带新手 3 步教程；
 * 全国 34 省 -> 市 -> 区 级联选择；「天气设置」最底部提供一键「预览模式」开关。
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'campus_run_web_state_v3';
  const WEATHER_CACHE_PREFIX = 'campus_run_qw_cache_';
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const SEVERE_CODES = new Set(['302', '303', '304', '310', '311', '312', '313', '316', '317', '318', '403', '507', '508']);
  const SEVERE_KEYWORDS = ['雷', '冰雹', '暴雨', '冻雨', '暴雪', '沙尘暴', '台风', '龙卷'];

  const SCENARIOS = [
    '多变天气周（晴转小雨 + 大风）',
    '梅雨/期末死线周（连续降雨）',
    '盛夏高温 + 雷阵雨周'
  ];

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
    check: '<span class="ic ic-sm" style="color:currentColor;"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></span>'
  };

  const PRESETS = {
    comfort:   { id: 'comfort',   icon: 'sun',   name: '标准舒适', tempMin: 6,   tempMax: 30, idealTemp: 18, maxPrecipMm: 0.3,  maxPrecipProb: 40,  rainPreference: -60, maxWindScale: 4, maxHumidity: 85,  maxUvIndex: 7,  blockSevereHazards: true },
    rainLover: { id: 'rainLover', icon: 'rain',  name: '雨中浪漫', tempMin: 5,   tempMax: 32, idealTemp: 17, maxPrecipMm: 4.5,  maxPrecipProb: 100, rainPreference: 40,  maxWindScale: 5, maxHumidity: 98,  maxUvIndex: 8,  blockSevereHazards: true },
    deadline:  { id: 'deadline',  icon: 'flame', name: '期末死线', tempMin: -5,  tempMax: 37, idealTemp: 18, maxPrecipMm: 10.0, maxPrecipProb: 100, rainPreference: 0,   maxWindScale: 7, maxHumidity: 100, maxUvIndex: 12, blockSevereHazards: true },
    coldHero:  { id: 'coldHero',  icon: 'snow',  name: '抗冻达人', tempMin: -10, tempMax: 26, idealTemp: 12, maxPrecipMm: 1.0,  maxPrecipProb: 60,  rainPreference: -20, maxWindScale: 6, maxHumidity: 85,  maxUvIndex: 7,  blockSevereHazards: true }
  };

  const TAB_TITLES = {
    plan: '跑步安排',
    stats: '数据统计',
    prefs: '规则与偏好设置',
    schedule: '整学期课表',
    settings: '天气设置'
  };

  const POSTER_QUOTES = [
    '只要跑得够快，期末死线就追不上我',
    '今天跑完，明天就可以理直气壮摸鱼了',
    '操场的风很温柔，体育学分稳稳到手',
    '不靠冲刺靠坚持，把每一次奔跑点亮成蒂芙尼蓝',
    '早跑早超生，晴天不跑雨天徒伤悲'
  ];

  const REGIONS = Array.isArray(window.CHINA_REGIONS) ? window.CHINA_REGIONS : [];

  // ==================== Helpers ====================
  const pad2 = (n) => (n < 10 ? '0' + n : String(n));
  const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const fmtDate = (ms) => { const d = new Date(ms); return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${WEEKDAYS[d.getDay()]}`; };
  const fmtShortDate = (ms) => { const d = new Date(ms); return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}(${WEEKDAYS[d.getDay()]})`; };
  const fmtRange = (s, e) => { const a = new Date(s), b = new Date(e); return `${pad2(a.getHours())}:${pad2(a.getMinutes())}-${pad2(b.getHours())}:${pad2(b.getMinutes())}`; };
  const fmtTime = (ms) => { const d = new Date(ms); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const $ = (id) => document.getElementById(id);

  function dateStrToLocalMs(str) {
    const m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return NaN;
    return new Date(+m[1], +m[2] - 1, +m[3], 0, 0, 0, 0).getTime();
  }

  function defaultSemesterDates() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const start = new Date(now.getTime() + diffToMon * 86400000);
    const end = new Date(start.getTime() + (16 * 7 - 1) * 86400000);
    return { startStr: dayKey(start.getTime()), endStr: dayKey(end.getTime()) };
  }

  const defSem = defaultSemesterDates();

  const state = {
    activeTab: 'plan',
    activePreset: 'comfort',
    diagExpanded: true,
    semesterExpanded: false,
    schedFilter: 'upcoming',
    // Clean default: previewMode OFF, no preset region, no preset schedule, no preset weather
    previewMode: false,
    guideDismissed: false,
    prefsTouched: false,
    scenarioIdx: 0,
    forecastDays: 3,
    forecastDaysUserPicked: false,
    lastWeatherRefreshDate: '',
    lastWeatherRefreshAt: 0,
    // Region selection (Province -> City -> District), empty by default
    provinceName: '',
    cityName: '',
    districtName: '',
    lat: null,
    lon: null,
    qwHost: '',
    qwKey: '',
    qwJwt: '',
    liveWeather: [],
    liveWeatherLabel: '',
    // Semester macro config
    semesterStart: defSem.startStr,
    semesterEnd: defSem.endStr,
    semesterTotalRuns: 36,
    semesterCompletedRuns: 0,
    autoWeekCount: true,
    allowedWeekdays: [1, 2, 3, 4, 5, 6, 0],
    excludedDates: [],
    activityRunDates: [],
    dailyCheckIns: {},
    runWeatherLogs: [],
    completedSlotStarts: [],
    manualSelectedStarts: [],
    posterStyle: 'minimal',
    posterName: '',
    posterQuote: POSTER_QUOTES[0],
    statsView: 'heat',
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    mourningShown: false,
    tolerance: Object.assign({}, PRESETS.comfort),
    rules: {
      validStartHour: 6,
      validEndHour: 22,
      durationMinutes: 60,
      commuteBufferMinutes: 15,
      schoolMaxRunsPerDay: 1,
      desiredMaxRunsPerDay: 1,
      targetRuns: 3,
      preferredPeriod: '傍晚优先',
      avoidPostMeal: true
    },
    // User's real imported/manual schedule (empty by default!)
    events: [],
    // Transient cached preview datasets (never overwrite user's real data)
    previewEvents: [],
    previewWeather: [],
    previewCheckIns: null,
    previewWeatherLogs: null,
    lastPlan: null,
    lastMacro: null
  };

  function todayKey() {
    return dayKey(Date.now());
  }

  function isActivityRunDay(dk) {
    return Array.isArray(state.activityRunDates) && state.activityRunDates.includes(dk);
  }

  function getDaySchoolMax(dk) {
    const base = Math.max(1, Math.min(4, Number(state.rules.schoolMaxRunsPerDay) || 1));
    return base + (isActivityRunDay(dk) ? 1 : 0);
  }

  function getDayPlanMax(dk) {
    const schoolMax = getDaySchoolMax(dk);
    const desiredBase = Math.max(1, Math.min(4, Number(state.rules.desiredMaxRunsPerDay) || 1));
    const desired = desiredBase + (isActivityRunDay(dk) ? 1 : 0);
    return Math.min(schoolMax, desired);
  }

  function ensurePreviewStats() {
    if (state.previewCheckIns && state.previewWeatherLogs) return;
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const checkIns = {};
    const logs = [];
    const sampleData = [
      [1, 1, '晴天', 14], [2, 1, '多云/阴', 12], [4, 1, '微雨/雨天', 11],
      [6, 1, '晴天', 16], [9, 2, '晴天', 18], [12, 1, '多云/阴', 15],
      [15, 1, '晴天', 17], [18, 1, '低温/寒风', 5], [21, 1, '晴天', 19],
      [24, 1, '多云/阴', 16], [28, 2, '微雨/雨天', 13], [32, 1, '晴天', 20],
      [36, 1, '大风', 15], [40, 1, '晴天', 21], [45, 1, '多云/阴', 18],
      [50, 1, '晴天', 22], [55, 1, '微雨/雨天', 16]
    ];
    sampleData.forEach(([off, cnt, bucket, temp]) => {
      const dk = dayKey(base.getTime() - off * 86400000);
      checkIns[dk] = cnt;
      for (let i = 0; i < cnt; i++) {
        logs.push({ date: dk, bucket, temp, conditionText: bucket });
      }
    });
    state.previewCheckIns = checkIns;
    state.previewWeatherLogs = logs;
  }

  function getActiveCheckIns() {
    if (state.previewMode) {
      ensurePreviewStats();
      return state.previewCheckIns;
    }
    if (!state.dailyCheckIns || typeof state.dailyCheckIns !== 'object') state.dailyCheckIns = {};
    return state.dailyCheckIns;
  }

  function getActiveWeatherLogs() {
    if (state.previewMode) {
      ensurePreviewStats();
      return state.previewWeatherLogs;
    }
    if (!Array.isArray(state.runWeatherLogs)) state.runWeatherLogs = [];
    return state.runWeatherLogs;
  }

  function getDayDoneCount(dk) {
    const map = getActiveCheckIns();
    return Math.max(0, Number(map[dk]) || 0);
  }

  function classifyWeatherSample(w) {
    if (!w) return null;
    const text = String(w.conditionText || '');
    const precip = Number(w.precipMm) || 0;
    const wind = Number(w.windScale) || 0;
    const temp = Number(w.temp);
    if (precip >= 0.1 || text.includes('雨') || text.includes('雪')) return '微雨/雨天';
    if (wind >= 5) return '大风';
    if (Number.isFinite(temp) && temp <= 6) return '低温/寒风';
    if (text.includes('晴')) return '晴天';
    return '多云/阴';
  }

  function findWeatherSampleNear(targetMs) {
    const list = getActiveWeather();
    if (!list || !list.length) return null;
    let best = null, bestDiff = Infinity;
    for (const w of list) {
      const diff = Math.abs(w.timeMs - targetMs);
      if (diff < bestDiff) { bestDiff = diff; best = w; }
    }
    return bestDiff <= 6 * 3600000 ? best : null;
  }

  function pruneOldCheckInsAndSlots() {
    const nowMs = Date.now();
    if (Array.isArray(state.completedSlotStarts)) {
      state.completedSlotStarts = state.completedSlotStarts.filter((ms) => Number.isFinite(ms) && ms >= nowMs - 7 * 86400000);
    } else {
      state.completedSlotStarts = [];
    }
    if (Array.isArray(state.manualSelectedStarts)) {
      state.manualSelectedStarts = state.manualSelectedStarts.filter((ms) => Number.isFinite(ms) && ms >= nowMs);
    } else {
      state.manualSelectedStarts = [];
    }
  }

  function recordRunCheckIn(dk, slotStartMs = null) {
    const targetDay = dk || todayKey();
    const map = getActiveCheckIns();
    const logs = getActiveWeatherLogs();
    if (!Array.isArray(state.completedSlotStarts)) state.completedSlotStarts = [];

    if (slotStartMs !== null) {
      if (state.completedSlotStarts.includes(slotStartMs)) return false;
      state.completedSlotStarts.push(slotStartMs);
      state.manualSelectedStarts = state.manualSelectedStarts.filter((x) => x !== slotStartMs);
    }

    const done = getDayDoneCount(targetDay);
    const schoolMax = getDaySchoolMax(targetDay);
    if (done >= schoolMax) {
      state.manualSelectedStarts = state.manualSelectedStarts.filter((x) => dayKey(x) !== targetDay);
      saveState();
      renderAll();
      return false;
    }

    map[targetDay] = done + 1;
    if (!state.previewMode) {
      state.semesterCompletedRuns = Math.min(state.semesterTotalRuns, Number(state.semesterCompletedRuns) + 1);
    }
    // Capture current or slot weather into runWeatherLogs
    const sample = findWeatherSampleNear(slotStartMs || Date.now());
    const bucket = classifyWeatherSample(sample);
    if (bucket) {
      logs.push({
        date: targetDay,
        bucket,
        temp: sample && Number.isFinite(Number(sample.temp)) ? Number(sample.temp) : null,
        conditionText: (sample && sample.conditionText) || bucket
      });
    }
    if (map[targetDay] >= schoolMax) {
      state.manualSelectedStarts = state.manualSelectedStarts.filter((x) => dayKey(x) !== targetDay);
    }
    saveState();
    renderAll();
    return true;
  }

  function undoDayCheckIn(dk) {
    const targetDay = dk || todayKey();
    const map = getActiveCheckIns();
    const logs = getActiveWeatherLogs();
    const done = getDayDoneCount(targetDay);
    if (done <= 0) return;
    map[targetDay] = done - 1;
    if (map[targetDay] <= 0) delete map[targetDay];
    if (!state.previewMode) {
      state.semesterCompletedRuns = Math.max(0, Number(state.semesterCompletedRuns) - 1);
    }
    for (let i = state.completedSlotStarts.length - 1; i >= 0; i--) {
      if (dayKey(state.completedSlotStarts[i]) === targetDay) {
        state.completedSlotStarts.splice(i, 1);
        break;
      }
    }
    for (let i = logs.length - 1; i >= 0; i--) {
      if (logs[i] && logs[i].date === targetDay) {
        logs.splice(i, 1);
        break;
      }
    }
    saveState();
    renderAll();
  }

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

  function getSelectedLocationDisplay() {
    if (state.previewMode) return '示例校区';
    if (state.districtName) return state.districtName;
    if (state.cityName) return state.cityName;
    if (state.provinceName) return state.provinceName;
    return '未选地区';
  }

  function getFullLocationDisplay() {
    const parts = [state.provinceName, state.cityName, state.districtName].filter(Boolean);
    return parts.join(' · ');
  }

  function getActiveEvents() {
    return state.previewMode ? state.previewEvents : state.events;
  }

  function getActiveWeather() {
    return state.previewMode ? state.previewWeather : state.liveWeather;
  }

  function buildBackupPayload() {
    return {
      version: 5,
      exportedAt: new Date().toISOString(),
      activePreset: state.activePreset,
      previewMode: state.previewMode,
      guideDismissed: state.guideDismissed,
      prefsTouched: state.prefsTouched,
      scenarioIdx: state.scenarioIdx,
      forecastDays: state.forecastDays,
      forecastDaysUserPicked: state.forecastDaysUserPicked,
      lastWeatherRefreshDate: state.lastWeatherRefreshDate,
      lastWeatherRefreshAt: state.lastWeatherRefreshAt,
      provinceName: state.provinceName,
      cityName: state.cityName,
      districtName: state.districtName,
      lat: state.lat,
      lon: state.lon,
      qwHost: state.qwHost,
      qwKey: state.qwKey,
      qwJwt: state.qwJwt,
      liveWeather: state.liveWeather,
      liveWeatherLabel: state.liveWeatherLabel,
      semesterStart: state.semesterStart,
      semesterEnd: state.semesterEnd,
      semesterTotalRuns: state.semesterTotalRuns,
      semesterCompletedRuns: state.semesterCompletedRuns,
      autoWeekCount: state.autoWeekCount,
      allowedWeekdays: state.allowedWeekdays,
      excludedDates: state.excludedDates,
      activityRunDates: state.activityRunDates,
      dailyCheckIns: state.dailyCheckIns,
      runWeatherLogs: state.runWeatherLogs,
      completedSlotStarts: state.completedSlotStarts,
      manualSelectedStarts: state.manualSelectedStarts,
      posterStyle: state.posterStyle,
      posterName: state.posterName,
      posterQuote: state.posterQuote,
      tolerance: state.tolerance,
      rules: state.rules,
      events: state.events
    };
  }

  function applySavedPayload(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (saved.tolerance) state.tolerance = Object.assign({}, PRESETS.comfort, saved.tolerance);
    if (saved.rules) state.rules = Object.assign({}, state.rules, saved.rules);
    [
      'activePreset', 'previewMode', 'guideDismissed', 'prefsTouched', 'scenarioIdx',
      'forecastDaysUserPicked', 'lastWeatherRefreshDate', 'lastWeatherRefreshAt',
      'provinceName', 'cityName', 'districtName', 'lat', 'lon',
      'qwHost', 'qwKey', 'qwJwt', 'liveWeatherLabel',
      'semesterStart', 'semesterEnd', 'semesterTotalRuns', 'semesterCompletedRuns', 'autoWeekCount',
      'posterStyle', 'posterName', 'posterQuote'
    ].forEach((k) => {
      if (saved[k] !== undefined) state[k] = saved[k];
    });
    if (saved.forecastDaysUserPicked && (Number(saved.forecastDays) === 3 || Number(saved.forecastDays) === 7)) {
      state.forecastDays = Number(saved.forecastDays);
    } else {
      state.forecastDays = 3;
    }
    if (Array.isArray(saved.liveWeather)) state.liveWeather = saved.liveWeather;
    if (Array.isArray(saved.allowedWeekdays)) state.allowedWeekdays = saved.allowedWeekdays;
    if (Array.isArray(saved.excludedDates)) state.excludedDates = saved.excludedDates;
    if (Array.isArray(saved.activityRunDates)) state.activityRunDates = saved.activityRunDates;
    if (saved.dailyCheckIns && typeof saved.dailyCheckIns === 'object') state.dailyCheckIns = saved.dailyCheckIns;
    if (Array.isArray(saved.runWeatherLogs)) state.runWeatherLogs = saved.runWeatherLogs;
    if (Array.isArray(saved.completedSlotStarts)) state.completedSlotStarts = saved.completedSlotStarts;
    if (Array.isArray(saved.manualSelectedStarts)) state.manualSelectedStarts = saved.manualSelectedStarts;
    if (Array.isArray(saved.events)) state.events = saved.events;
    pruneOldCheckInsAndSlots();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildBackupPayload()));
    } catch (_) { /* ignore */ }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      applySavedPayload(JSON.parse(raw));
    } catch (_) { /* ignore */ }
  }

  // ==================== Province -> City -> District Picker ====================
  function renderRegionPickers() {
    const provSel = $('selProvince');
    const cityWrap = $('cityFieldWrap');
    const citySel = $('selCity');
    const distWrap = $('districtFieldWrap');
    const distSel = $('selDistrict');

    provSel.innerHTML = `<option value="">请选择省 / 直辖市 / 自治区</option>` +
      REGIONS.map((p) => `<option value="${p.name}">${p.name}</option>`).join('');
    provSel.value = state.provinceName || '';

    const prov = REGIONS.find((p) => p.name === state.provinceName);
    if (!prov) {
      cityWrap.classList.add('hidden');
      distWrap.classList.add('hidden');
      $('regionReadout').textContent = '尚未选择地区，请先在上方选择省份与区县';
      return;
    }

    if (prov.direct) {
      // 直辖市 / 特别行政区：直接选区
      cityWrap.classList.add('hidden');
      distWrap.classList.remove('hidden');
      distSel.innerHTML = `<option value="">请选择区</option>` +
        prov.districts.map((d) => `<option value="${d[0]}">${d[0]}</option>`).join('');
      distSel.value = state.districtName || '';
    } else {
      // 省 / 自治区：先选市，再选区
      cityWrap.classList.remove('hidden');
      citySel.innerHTML = `<option value="">请选择市 / 州</option>` +
        prov.cities.map((c) => `<option value="${c.name}">${c.name}</option>`).join('');
      citySel.value = state.cityName || '';

      const city = prov.cities.find((c) => c.name === state.cityName);
      if (city && city.districts && city.districts.length) {
        distWrap.classList.remove('hidden');
        distSel.innerHTML = `<option value="">全市默认 (${city.name})</option>` +
          city.districts.map((d) => `<option value="${d[0]}">${d[0]}</option>`).join('');
        distSel.value = state.districtName || '';
      } else {
        distWrap.classList.add('hidden');
      }
    }

    const full = getFullLocationDisplay();
    $('regionReadout').textContent = full && state.lat !== null
      ? `已选地区：${full}（坐标 ${Number(state.lat).toFixed(2)}, ${Number(state.lon).toFixed(2)}）`
      : '请继续选择对应的市与区';
  }

  function syncCoordsFromRegion() {
    const prov = REGIONS.find((p) => p.name === state.provinceName);
    if (!prov) {
      state.lat = null; state.lon = null;
      return;
    }
    if (prov.direct) {
      state.cityName = '';
      const d = prov.districts.find((x) => x[0] === state.districtName);
      if (d) { state.lat = d[1]; state.lon = d[2]; }
      else { state.lat = null; state.lon = null; }
      return;
    }
    const city = prov.cities.find((c) => c.name === state.cityName);
    if (!city) {
      state.districtName = '';
      state.lat = null; state.lon = null;
      return;
    }
    const d = (city.districts || []).find((x) => x[0] === state.districtName);
    if (d) { state.lat = d[1]; state.lon = d[2]; }
    else { state.lat = city.lat; state.lon = city.lon; }
  }

  // ==================== Preview Sample Data Generators ====================
  function generatePreviewSemesterSchedule() {
    const startMs = dateStrToLocalMs(state.semesterStart);
    const endMs = dateStrToLocalMs(state.semesterEnd);
    const baseMs = isNaN(startMs) ? dateStrToLocalMs(defSem.startStr) : startMs;
    const limitMs = isNaN(endMs) || endMs < baseMs ? baseMs + (16 * 7 - 1) * 86400000 : endMs;

    const weeklyTpl = [
      [1, 8, 0, 9, 40, '高等数学(下)', '教三-201'],
      [1, 10, 0, 11, 40, '数据结构与算法', '信息楼-305'],
      [1, 14, 0, 16, 30, 'Python程序设计实验', '实验楼B-402'],
      [2, 10, 0, 11, 40, '计算机网络', '教二-104'],
      [2, 18, 30, 20, 0, '社团例会 / 项目组讨论', '活动中心-203'],
      [3, 8, 0, 9, 40, '高等数学(下)', '教三-201'],
      [3, 14, 0, 15, 40, '概率论与数理统计', '教一-302'],
      [3, 19, 0, 20, 40, '大学英语视听说', '外语楼-108'],
      [4, 8, 0, 9, 40, '操作系统原理', '教三-401'],
      [4, 14, 0, 15, 40, '形势与政策', '大礼堂'],
      [5, 8, 0, 9, 40, '数据结构与算法', '信息楼-305'],
      [5, 10, 0, 11, 40, '软件工程导论', '信息楼-202'],
      [5, 14, 0, 16, 30, '数据库系统实验', '实验楼A-306']
    ];

    const events = [];
    const cur = new Date(baseMs);
    while (cur.getTime() <= limitMs) {
      const wd = cur.getDay();
      for (const [tWd, sh, sm, eh, em, title, location] of weeklyTpl) {
        if (wd === tWd) {
          const s = new Date(cur.getTime()); s.setHours(sh, sm, 0, 0);
          const e = new Date(cur.getTime()); e.setHours(eh, em, 0, 0);
          events.push({ title, location, startMs: s.getTime(), endMs: e.getTime() });
        }
      }
      cur.setDate(cur.getDate() + 1);
    }
    return events.sort((a, b) => a.startMs - b.startMs);
  }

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

  function ensurePreviewData() {
    if (!state.previewEvents.length) state.previewEvents = generatePreviewSemesterSchedule();
    state.previewWeather = generateMockWeather(state.scenarioIdx);
  }

  // ==================== Schedule Parsers & ICS Export ====================
  function parseIcsTextFullSemester(icsText) {
    const semStartMs = dateStrToLocalMs(state.semesterStart) - 14 * 86400000;
    const semEndMs = dateStrToLocalMs(state.semesterEnd) + 30 * 86400000;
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
            const countM = cur.rrule.match(/COUNT=(\d+)/i);
            const maxOcc = countM ? Number(countM[1]) : 24;
            const untilM = cur.rrule.match(/UNTIL=([0-9TZ]+)/i);
            const limitEnd = untilM ? parseDt(untilM[1]) || semEndMs : semEndMs;
            let t = cur.s, occ = 0;
            while (t <= limitEnd && occ < maxOcc) {
              events.push({ title: cur.title, location: cur.location, startMs: t, endMs: t + dur });
              t += interval * 7 * 86400000;
              occ++;
            }
          } else {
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
    events.sort((a, b) => a.startMs - b.startMs);
    return events.filter((ev) => ev.endMs >= Math.min(semStartMs, events[0] ? events[0].startMs : 0));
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
    const locDisplay = getSelectedLocationDisplay();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Run Web//CN'];
    items.forEach((item, i) => {
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:crp-${i}-${item.startMs}@campus-run`);
      if (isPlan) {
        lines.push(`SUMMARY:校园跑计划 #${i + 1}（评分 ${item.totalScore}）`);
        lines.push(`LOCATION:${locDisplay} · 校园操场`);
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

  // ==================== Open-Meteo Default Keyless Weather API ====================
  const WMO_MAP = {
    0: ['晴', '100'], 1: ['晴间多云', '101'], 2: ['多云', '101'], 3: ['阴', '104'],
    45: ['雾', '501'], 48: ['冻雾', '501'],
    51: ['毛毛雨', '309'], 53: ['细雨', '309'], 55: ['较强细雨', '305'],
    56: ['冻毛毛雨', '313'], 57: ['强冻雨', '313'],
    61: ['小雨', '305'], 63: ['中雨', '306'], 65: ['大雨', '307'],
    66: ['冻雨', '313'], 67: ['强冻雨', '313'],
    71: ['小雪', '400'], 73: ['中雪', '401'], 75: ['大雪', '403'], 77: ['阵雪', '400'],
    80: ['阵雨', '300'], 81: ['较强阵雨', '306'], 82: ['暴雨', '310'],
    85: ['小阵雪', '400'], 86: ['暴雪', '403'],
    95: ['雷阵雨', '302'], 96: ['雷阵雨伴冰雹', '304'], 99: ['强雷暴冰雹', '304']
  };

  function msToBeaufort(ms) {
    const thresholds = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
    for (let i = 0; i < thresholds.length; i++) {
      if (ms < thresholds[i]) return i;
    }
    return 12;
  }

  function parseOpenMeteoHourly(data) {
    const h = (data && data.hourly) || {};
    const times = h.time || [];
    const nowFloor = Math.floor(Date.now() / 3600000) * 3600000;
    const list = [];
    for (let i = 0; i < times.length; i++) {
      const timeMs = parseIsoSafe(times[i]);
      if (isNaN(timeMs) || timeMs < nowFloor) continue;
      const wmo = Number((h.weather_code && h.weather_code[i]) ?? 0);
      const mapped = WMO_MAP[wmo] || ['多云', '101'];
      const precipMm = Number(Number((h.precipitation && h.precipitation[i]) ?? 0).toFixed(2));
      const windMs = Number((h.wind_speed_10m && h.wind_speed_10m[i]) ?? 2);
      // Upgrade heavy rainfall (>= 10mm/h) to severe rainstorm code
      const code = precipMm >= 10 && !SEVERE_CODES.has(mapped[1]) ? '310' : mapped[1];
      const text = precipMm >= 10 && mapped[0].includes('雨') ? '暴雨' : mapped[0];
      list.push({
        timeMs,
        temp: Number(Number((h.temperature_2m && h.temperature_2m[i]) ?? 18).toFixed(1)),
        feelsLike: Number(Number((h.apparent_temperature && h.apparent_temperature[i]) ?? 18).toFixed(1)),
        conditionText: text,
        conditionCode: code,
        precipMm,
        precipProb: Math.round(Number((h.precipitation_probability && h.precipitation_probability[i]) ?? 0)),
        humidity: Math.round(Number((h.relative_humidity_2m && h.relative_humidity_2m[i]) ?? 55)),
        windScale: msToBeaufort(windMs),
        uvIndex: Number(Number((h.uv_index && h.uv_index[i]) ?? 0).toFixed(1))
      });
    }
    return list.sort((a, b) => a.timeMs - b.timeMs);
  }

  async function fetchOpenMeteoWeather(forceRefresh = false) {
    const customKw = $('customDistrictInput').value.trim();
    if (customKw) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(customKw)}&count=1&language=zh&format=json`;
      const geoResp = await fetch(geoUrl);
      if (!geoResp.ok) throw new Error('地理编码搜索失败，请检查网络连接');
      const geoData = await geoResp.json();
      const loc = geoData.results && geoData.results[0];
      if (!loc) throw new Error(`未搜索到地区「${customKw}」，请尝试使用上方省/市/区下拉框`);
      state.provinceName = loc.admin1 || state.provinceName;
      state.cityName = loc.admin2 && loc.admin2 !== loc.admin1 ? loc.admin2 : '';
      state.districtName = loc.name || customKw;
      state.lat = Number(Number(loc.latitude).toFixed(2));
      state.lon = Number(Number(loc.longitude).toFixed(2));
    }

    if (state.lat === null || state.lon === null) {
      throw new Error('请先在上方选择你所在的省 / 市 / 区');
    }

    const days = Number(state.forecastDays) === 7 ? 7 : 3;
    const latR = Number(state.lat).toFixed(2);
    const lonR = Number(state.lon).toFixed(2);
    const cacheKey = `${WEATHER_CACHE_PREFIX}om_${latR}_${lonR}_${days}d`;
    if (!forceRefresh) {
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (cached && Date.now() - cached.savedAt < 30 * 60 * 1000 && Array.isArray(cached.weather)) {
          return { weather: cached.weather, label: `${cached.label}（本地缓存）`, fromCache: true };
        }
      } catch (_) { /* ignore */ }
    }

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latR}&longitude=${lonR}` +
      `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index` +
      `&wind_speed_unit=ms&timezone=Asia%2FShanghai&forecast_days=${days}`;

    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Open-Meteo 天气请求失败 (HTTP ${resp.status})`);
    const data = await resp.json();
    const weather = parseOpenMeteoHourly(data);
    if (!weather.length) throw new Error('未返回有效的逐小时天气数据');
    const label = `Open-Meteo 免费气象（未来 ${days} 天）`;

    try {
      localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), weather, label }));
    } catch (_) { /* ignore */ }
    return { weather, label, fromCache: false };
  }

  // ==================== Optional Fallback: QWeather Live API ====================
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

    const customKw = $('customDistrictInput').value.trim();
    if (customKw) {
      const geoUrl = `${host}/geo/v2/city/lookup?location=${encodeURIComponent(customKw)}&lang=zh&number=1`;
      const geoData = await qwFetchJson(geoUrl, headers);
      const loc = geoData.location && geoData.location[0];
      if (!loc) throw new Error(`未找到地区「${customKw}」`);
      state.provinceName = loc.adm1 || state.provinceName;
      state.cityName = loc.adm2 && loc.adm2 !== loc.adm1 ? loc.adm2 : '';
      state.districtName = loc.name || customKw;
      state.lat = Number(Number(loc.lat).toFixed(2));
      state.lon = Number(Number(loc.lon).toFixed(2));
    }

    if (state.lat === null || state.lon === null) {
      throw new Error('请先在上方选择你的省/市/区（或手动输入区县名）');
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

  // ==================== Tier 1: Semester Macro Planner ====================
  function isDayAllowed(dateMs) {
    const d = new Date(dateMs);
    if (!state.allowedWeekdays.includes(d.getDay())) return false;
    if (state.excludedDates.includes(dayKey(dateMs))) return false;
    return true;
  }

  function computeSemesterMacroPlan() {
    const semStartMs = dateStrToLocalMs(state.semesterStart);
    const semEndMs = dateStrToLocalMs(state.semesterEnd);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    const events = getActiveEvents();

    if (isNaN(semStartMs) || isNaN(semEndMs) || semEndMs < semStartMs) {
      return { weeks: [], remainingRuns: 0, currentWeekSuggestedCount: state.rules.targetRuns };
    }

    const busyMinsByDay = {};
    for (const ev of events) {
      const dk = dayKey(ev.startMs);
      busyMinsByDay[dk] = (busyMinsByDay[dk] || 0) + Math.max(0, (ev.endMs - ev.startMs) / 60000);
    }

    const weeks = [];
    let wStart = semStartMs;
    let weekNo = 1;
    while (wStart <= semEndMs && weekNo <= 30) {
      const wEnd = Math.min(semEndMs, wStart + 6 * 86400000);
      const isPast = wEnd < todayMs;
      const isCurrent = todayMs >= wStart && todayMs <= wEnd;
      const availDays = [];
      for (let d = Math.max(wStart, isPast ? wStart : todayMs); d <= wEnd; d += 86400000) {
        if (isDayAllowed(d)) {
          availDays.push({ ms: d, busyMins: busyMinsByDay[dayKey(d)] || 0 });
        }
      }
      weeks.push({ weekNo, startMs: wStart, endMs: wEnd, isPast, isCurrent, availDays, plannedCount: 0, suggestedDates: [] });
      wStart += 7 * 86400000;
      weekNo++;
    }

    const remainingRuns = Math.max(0, Number(state.semesterTotalRuns) - Number(state.semesterCompletedRuns));
    const activeWeeks = weeks.filter((w) => !w.isPast && w.availDays.length > 0);

    let toAssign = remainingRuns;
    let guard = 0;
    while (toAssign > 0 && activeWeeks.length > 0 && guard < 200) {
      let assignedInPass = false;
      for (const wk of activeWeeks) {
        if (toAssign <= 0) break;
        if (wk.plannedCount < wk.availDays.length) {
          wk.plannedCount += 1;
          toAssign -= 1;
          assignedInPass = true;
        }
      }
      if (!assignedInPass) break;
      guard++;
    }

    for (const wk of activeWeeks) {
      if (wk.plannedCount <= 0) continue;
      const sortedByFree = wk.availDays.slice().sort((a, b) => a.busyMins - b.busyMins || a.ms - b.ms);
      const picked = [];
      for (const cand of sortedByFree) {
        if (picked.length >= wk.plannedCount) break;
        if (picked.some((p) => Math.abs(cand.ms - p.ms) < 2 * 86400000)) continue;
        picked.push(cand);
      }
      for (const cand of sortedByFree) {
        if (picked.length >= wk.plannedCount) break;
        if (picked.some((p) => p.ms === cand.ms)) continue;
        picked.push(cand);
      }
      picked.sort((a, b) => a.ms - b.ms);
      wk.suggestedDates = picked.map((p) => fmtShortDate(p.ms));
    }

    const curWeek = activeWeeks.find((w) => w.isCurrent) || activeWeeks[0];
    return { weeks, remainingRuns, currentWeekSuggestedCount: curWeek ? curWeek.plannedCount : 0 };
  }

  // ==================== Tier 2: Weekly Weather Micro-Planner ====================
  function isSevere(w) {
    return SEVERE_CODES.has(String(w.conditionCode)) || SEVERE_KEYWORDS.some((kw) => String(w.conditionText || '').includes(kw));
  }

  function planRuns(macroPlan) {
    const events = getActiveEvents();
    const weather = getActiveWeather();
    const { tolerance, rules } = state;
    const nowMs = Date.now();
    const effectiveTarget = state.autoWeekCount
      ? Math.max(1, macroPlan.currentWeekSuggestedCount || 0)
      : Number(rules.targetRuns || 3);

    if (!weather.length) {
      return { selected: [], autoSelected: [], isManualMode: false, candidates: [], eligibleCount: 0, blockedCount: 0, effectiveTarget, rushAlert: '' };
    }

    const forecastStart = weather[0].timeMs;
    const forecastEnd = weather[weather.length - 1].timeMs + 3600000;
    const bufMs = rules.commuteBufferMinutes * 60000;
    const durMs = rules.durationMinutes * 60000;
    const stepMs = 30 * 60000;

    const relevantEvents = events.filter((ev) => ev.endMs >= forecastStart - bufMs && ev.startMs <= forecastEnd + bufMs);
    const sortedBusy = relevantEvents
      .filter((ev) => ev.endMs > ev.startMs)
      .map((ev) => [ev.startMs - bufMs, ev.endMs + bufMs])
      .sort((a, b) => a[0] - b[0]);

    const busy = [];
    for (const iv of sortedBusy) {
      if (!busy.length || iv[0] > busy[busy.length - 1][1]) busy.push([iv[0], iv[1]]);
      else busy[busy.length - 1][1] = Math.max(busy[busy.length - 1][1], iv[1]);
    }

    const windows = [];
    let skippedByDatePref = 0;
    const curDay = new Date(Math.max(forecastStart, nowMs)); curDay.setHours(0, 0, 0, 0);
    const lastDay = new Date(forecastEnd); lastDay.setHours(0, 0, 0, 0);

    while (curDay <= lastDay) {
      const dayMs = curDay.getTime();
      if (!isDayAllowed(dayMs)) {
        skippedByDatePref++;
        curDay.setDate(curDay.getDate() + 1);
        continue;
      }
      const openDt = new Date(curDay); openDt.setHours(rules.validStartHour, 0, 0, 0);
      const closeDt = new Date(curDay); closeDt.setHours(rules.validEndHour, 0, 0, 0);
      const dayOpen = Math.max(openDt.getTime(), forecastStart, nowMs);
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
          while (s + durMs <= fe) {
            if (s >= nowMs) windows.push([s, s + durMs]);
            s += stepMs;
          }
        }
      }
      curDay.setDate(curDay.getDate() + 1);
    }

    const completedSet = new Set(state.completedSlotStarts || []);
    const candidates = [];
    for (const [ws, we] of windows) {
      if (ws < nowMs) continue;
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

      const dk = dayKey(ws);
      const dayFull = getDayDoneCount(dk) >= getDaySchoolMax(dk);
      const isCompleted = completedSet.has(ws);
      const totalScore = Number((tempScore + rainScore + windScore + humUvScore + timeScore).toFixed(1));
      const isEligible = reasons.length === 0 && !isCompleted && !dayFull;
      const note = isCompleted
        ? '该时段已打卡完成'
        : (dayFull
            ? '当日已达每日最大跑步次数'
            : (reasons.length === 0
                ? [`${cond} ${avgTemp.toFixed(1)}°C`, `${maxWindScale}级风`, maxPrecipMm >= 0.1 ? (tolerance.rainPreference > 0 ? `小雨 ${maxPrecipMm.toFixed(1)}mm/h（符合雨中跑偏好）` : `有雨 ${maxPrecipMm.toFixed(1)}mm/h（容忍范围内可补跑）`) : '无明显降水', isActivityRunDay(dk) ? '活动跑日 (+1次)' : '', timeNote].filter(Boolean).join(' · ')
                : reasons.join('；')));

      candidates.push({
        startMs: ws, endMs: we, dayKey: dk, dateBadge: fmtDate(ws), timeRange: fmtRange(ws, we),
        avgTemp: Number(avgTemp.toFixed(1)), avgFeels: Number(avgFeels.toFixed(1)),
        maxPrecipMm, maxPrecipProb, maxWindScale, avgHumidity: Math.round(avgHumidity),
        summaryCondition: cond, isEligible, isCompleted, dayFull, reasons, warnings, totalScore, note,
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
    const autoSelected = [];
    const dayAssigned = {};
    const getAssigned = (dk) => (dayAssigned[dk] !== undefined ? dayAssigned[dk] : getDayDoneCount(dk));

    // Pass 1: prioritize spreading at most 1 recommended run per day first
    const pass1Days = new Set();
    for (const c of eligible) {
      if (autoSelected.length >= effectiveTarget) break;
      const dk = c.dayKey;
      if (pass1Days.has(dk)) continue;
      if (getAssigned(dk) >= getDayPlanMax(dk)) continue;
      autoSelected.push(c);
      pass1Days.add(dk);
      dayAssigned[dk] = getAssigned(dk) + 1;
    }

    // Pass 2: if still below weekly target, fill extra runs on days where daily cap or activity run allows >1
    if (autoSelected.length < effectiveTarget) {
      for (const c of eligible) {
        if (autoSelected.length >= effectiveTarget) break;
        const dk = c.dayKey;
        if (getAssigned(dk) >= getDayPlanMax(dk)) continue;
        if (autoSelected.some((s) => Math.abs(c.startMs - s.startMs) < 3 * 3600000)) continue;
        autoSelected.push(c);
        dayAssigned[dk] = getAssigned(dk) + 1;
      }
    }
    autoSelected.sort((a, b) => a.startMs - b.startMs);

    const candMap = new Map(candidates.map((c) => [c.startMs, c]));
    state.manualSelectedStarts = (state.manualSelectedStarts || []).filter((ms) => {
      if (ms < nowMs || completedSet.has(ms)) return false;
      const c = candMap.get(ms);
      if (!c || c.dayFull) return false;
      return true;
    });
    const isManualMode = state.manualSelectedStarts.length > 0;
    const selected = isManualMode
      ? state.manualSelectedStarts.map((ms) => candMap.get(ms)).sort((a, b) => a.startMs - b.startMs)
      : autoSelected;

    let rushAlert = '';
    const today = todayKey();
    const todayDoneFull = getDayDoneCount(today) >= getDaySchoolMax(today);
    if (!candidates.length) {
      rushAlert = skippedByDatePref > 0
        ? '未来预报期内的日期被你的「周末/特定排除日」或课表占满，可在「规则偏好」中调整日期限制。'
        : '当前课表在预报期内没有满足单次耗时的未过期空闲时间，可在「规则偏好」调小耗时或缓冲。';
    } else if (!eligible.length) {
      rushAlert = todayDoneFull
        ? ''
        : '当前所有未过期空闲窗口均被天气滑块拦截。可在「规则偏好」切换「期末死线」或调高降水量上限解锁窗口。';
    } else if (!todayDoneFull) {
      const days = Array.from(new Set(candidates.map((c) => c.dayKey))).sort();
      const d0 = days[0];
      if (d0 && getDayDoneCount(d0) < getDaySchoolMax(d0)) {
        const d0Elig = eligible.filter((c) => c.dayKey === d0);
        const laterElig = eligible.filter((c) => c.dayKey > d0);
        if (d0Elig.length && !laterElig.length) {
          rushAlert = `抢跑预警：后续天气恶化已无合适窗口，建议抓住 ${d0 === today ? '今天' : d0} ${d0Elig[0].timeRange}（${d0Elig[0].totalScore}分）先跑一次。`;
        } else if (d0Elig.length && laterElig.length && d0Elig[0].totalScore - laterElig[0].totalScore >= 12) {
          rushAlert = `天气提醒：${d0 === today ? '今天' : d0} ${d0Elig[0].timeRange} 条件优于后续两天（${d0Elig[0].totalScore}分 vs ${laterElig[0].totalScore}分），建议优先打卡。`;
        }
      }
    }

    return { selected, autoSelected, isManualMode, candidates, eligibleCount: eligible.length, blockedCount: candidates.length - eligible.length, effectiveTarget, rushAlert };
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

  function switchTab(target) {
    state.activeTab = target;
    $('topbarTitle').textContent = TAB_TITLES[target] || '跑步安排';
    ['plan', 'stats', 'prefs', 'schedule', 'settings'].forEach((t) => {
      $(`tab-${t}`).classList.toggle('hidden', t !== target);
    });
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === target);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderChart(plan) {
    const nowFloor = Math.floor(Date.now() / 3600000) * 3600000;
    const weather = getActiveWeather().filter((w) => w.timeMs >= nowFloor);
    if (!weather.length) {
      $('chartWrap').innerHTML = `<div style="text-align:center;padding:24px 10px;color:var(--muted);font-size:12.5px;">暂未获取逐小时天气。在「天气设置」选择所在省/区即可免 Key 自动拉取未来 3 天天气，或打开底部「预览模式」。</div>`;
      return;
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const tempStroke = isDark ? '#e5e5e5' : '#191919';
    const recLabelColor = isDark ? '#fb923c' : '#c2410c';
    const isLongSpan = weather.length > 80;
    const W = isLongSpan ? 920 : 700, H = 190, padL = 34, padR = 34, padT = 18, padB = 26;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const t0 = weather[0].timeMs, tSpan = Math.max(1, weather[weather.length - 1].timeMs - t0);
    const xOf = (ms) => padL + ((ms - t0) / tSpan) * plotW;

    const temps = weather.map((w) => w.temp);
    const minT = Math.min.apply(null, temps.concat([state.tolerance.tempMin])) - 3;
    const maxT = Math.max.apply(null, temps.concat([state.tolerance.tempMax])) + 3;
    const yTemp = (t) => padT + plotH - ((t - minT) / Math.max(1, maxT - minT)) * plotH;

    const maxP = Math.max.apply(null, [6, state.tolerance.maxPrecipMm].concat(weather.map((w) => w.precipMm)));
    const yPrecip = (p) => padT + plotH - (p / maxP) * plotH;

    // Distinct Orange highlight bands ONLY on the weather chart
    const recRects = plan.selected.map((s, i) => {
      const x1 = xOf(s.startMs), x2 = Math.max(x1 + 11, xOf(s.endMs));
      return `<rect x="${x1.toFixed(1)}" y="${padT}" width="${(x2 - x1).toFixed(1)}" height="${plotH}" fill="#f97316" opacity="0.22" stroke="#f97316" stroke-width="1"/>`
        + `<text x="${(x1 + 3).toFixed(1)}" y="${padT + 12}" fill="${recLabelColor}" font-size="11" font-weight="700">#${i + 1}</text>`;
    }).join('');

    const barW = Math.max(2.5, plotW / weather.length - 1.2);
    const rainBars = weather.map((w) => {
      if (w.precipMm <= 0) return '';
      const x = xOf(w.timeMs) - barW / 2;
      const y = yPrecip(w.precipMm);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padT + plotH - y).toFixed(1)}" fill="#81d8d0" opacity="0.82" rx="1"/>`;
    }).join('');

    const tempPts = weather.map((w) => `${xOf(w.timeMs).toFixed(1)},${yTemp(w.temp).toFixed(1)}`).join(' ');
    const yPThresh = yPrecip(state.tolerance.maxPrecipMm);

    const tickStep = isLongSpan ? 24 : Math.max(1, Math.floor(weather.length / 6));
    const xTicks = [];
    for (let i = 0; i < weather.length; i += tickStep) {
      const w = weather[i];
      const d = new Date(w.timeMs);
      const label = (isLongSpan || d.getHours() === 0) ? `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}` : `${pad2(d.getHours())}:00`;
      xTicks.push(`<text x="${xOf(w.timeMs).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--muted)" font-size="11">${label}</text>`);
    }

    const minCssWidth = isLongSpan ? '620px' : '460px';
    $('chartWrap').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:${minCssWidth};height:auto;display:block;">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)" stroke-width="0.8" />
        ${rainBars}
        ${recRects}
        <line x1="${padL}" y1="${yPThresh.toFixed(1)}" x2="${W - padR}" y2="${yPThresh.toFixed(1)}" stroke="#0abab5" stroke-dasharray="3 3" stroke-width="1" />
        <text x="${W - padR - 2}" y="${Math.max(padT + 11, yPThresh - 4).toFixed(1)}" text-anchor="end" fill="#07908c" font-size="11">降水上限 ${state.tolerance.maxPrecipMm.toFixed(1)}mm</text>
        <polyline fill="none" stroke="${tempStroke}" stroke-width="1.65" points="${tempPts}" />
        <text x="${padL - 5}" y="${padT + 9}" text-anchor="end" fill="var(--muted)" font-size="11">${Math.round(maxT)}°</text>
        <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" fill="var(--muted)" font-size="11">${Math.round(minT)}°</text>
        ${xTicks.join('')}
      </svg>`;
  }

  function renderAll() {
    if (state.previewMode) ensurePreviewData();

    const activeEvents = getActiveEvents();
    const activeWeather = getActiveWeather();

    // Preview banners & controls
    $('previewBanner').classList.toggle('hidden', !state.previewMode);
    $('quickScenarioWrap').classList.toggle('hidden', !state.previewMode);
    $('chkPreviewMode').checked = state.previewMode;
    $('previewScenarioBox').classList.toggle('hidden', !state.previewMode);
    $('quickScenario').value = String(state.scenarioIdx);
    $('selScenarioSettings').value = String(state.scenarioIdx);

    // Region cascading selects
    renderRegionPickers();

    // Onboarding 3-Step Guide (shown in normal mode unless dismissed or both weather & schedule are ready)
    const step1Done = state.liveWeather.length > 0;
    const step2Done = state.events.length > 0;
    const step3Done = state.prefsTouched;
    const showGuide = !state.previewMode && !state.guideDismissed && !(step1Done && step2Done);
    $('onboardingSection').classList.toggle('hidden', !showGuide);

    const setStepNum = (id, num, done) => {
      const el = $(id);
      el.classList.toggle('done', done);
      el.innerHTML = done ? SVG.check : String(num);
    };
    setStepNum('guideNum1', 1, step1Done);
    setStepNum('guideNum2', 2, step2Done);
    setStepNum('guideNum3', 3, step3Done);

    // Sync Tab 2 Controls
    const t = state.tolerance;
    $('semStartInput').value = state.semesterStart;
    $('semEndInput').value = state.semesterEnd;
    const semTotalEl = $('semTotalRunsInput');
    if (document.activeElement !== semTotalEl) semTotalEl.value = state.semesterTotalRuns;
    const semCompEl = $('semCompletedInput');
    if (document.activeElement !== semCompEl) semCompEl.value = state.semesterCompletedRuns;
    $('chkAutoWeekCount').checked = state.autoWeekCount;
    $('manualWeekRow').classList.toggle('hidden', state.autoWeekCount);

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

    $('slValidStart').value = state.rules.validStartHour;
    $('valValidStart').textContent = `${pad2(state.rules.validStartHour)}:00`;
    $('slValidEnd').value = state.rules.validEndHour;
    $('valValidEnd').textContent = `${pad2(state.rules.validEndHour)}:00`;
    $('slDuration').value = state.rules.durationMinutes;
    $('valDuration').textContent = `${state.rules.durationMinutes} 分钟`;
    const schoolMaxDay = Math.max(1, Math.min(4, Number(state.rules.schoolMaxRunsPerDay) || 1));
    const desiredMaxDay = Math.max(1, Math.min(4, Number(state.rules.desiredMaxRunsPerDay) || 1));
    $('slSchoolMaxDay').value = schoolMaxDay;
    $('valSchoolMaxDay').textContent = `${schoolMaxDay} 次/天`;
    $('slDesiredMaxDay').value = desiredMaxDay;
    $('valDesiredMaxDay').textContent = desiredMaxDay > schoolMaxDay
      ? `${desiredMaxDay} 次/天（按校规上限 ${schoolMaxDay} 次）`
      : `${desiredMaxDay} 次/天`;
    $('slBuffer').value = state.rules.commuteBufferMinutes;
    $('valBuffer').textContent = `${state.rules.commuteBufferMinutes} 分钟`;
    $('slTargetRuns').value = state.rules.targetRuns;
    $('valTargetRuns').textContent = `${state.rules.targetRuns} 次`;
    $('selPeriod').value = state.rules.preferredPeriod;
    $('chkMeal').checked = state.rules.avoidPostMeal;

    // Activity Run Dates (+1 extra run allowed on those dates)
    $('activityDatesTags').innerHTML = (state.activityRunDates && state.activityRunDates.length)
      ? state.activityRunDates.map((ds) => `
          <span class="tag-item is-tiffany"><span>${ds} 活动跑 +1</span><button class="tag-remove" data-rm-act="${ds}" aria-label="移除">×</button></span>
        `).join('')
      : `<span style="font-size:12px;color:var(--muted);">暂未设置活动跑日期（设置后当天上限自动 +1 次）</span>`;
    document.querySelectorAll('#activityDatesTags .tag-remove').forEach((btn) => {
      btn.onclick = () => {
        state.activityRunDates = state.activityRunDates.filter((d) => d !== btn.dataset.rmAct);
        saveState();
        renderAll();
      };
    });

    // Weekdays
    const weekendEnabled = state.allowedWeekdays.includes(6) || state.allowedWeekdays.includes(0);
    $('toggleWeekendQuickBtn').textContent = weekendEnabled ? '关闭周末' : '恢复全周';
    $('weekdayGrid').innerHTML = WEEKDAY_ORDER.map((wd) => {
      const allowed = state.allowedWeekdays.includes(wd);
      return `<button data-wd="${wd}" class="day-pill ${allowed ? 'allowed' : ''}">${WEEKDAYS[wd]}</button>`;
    }).join('');
    document.querySelectorAll('.day-pill').forEach((btn) => {
      btn.onclick = () => {
        const wd = Number(btn.dataset.wd);
        if (state.allowedWeekdays.includes(wd)) state.allowedWeekdays = state.allowedWeekdays.filter((x) => x !== wd);
        else state.allowedWeekdays.push(wd);
        state.prefsTouched = true;
        saveState();
        renderAll();
      };
    });

    $('excludedDatesTags').innerHTML = state.excludedDates.length
      ? state.excludedDates.map((ds) => `
          <span class="tag-item"><span>${ds} 不跑</span><button class="tag-remove" data-rm-date="${ds}" aria-label="移除">×</button></span>
        `).join('')
      : `<span style="font-size:12px;color:var(--muted);">暂未设置特定排除日期</span>`;
    document.querySelectorAll('#excludedDatesTags .tag-remove').forEach((btn) => {
      btn.onclick = () => {
        state.excludedDates = state.excludedDates.filter((d) => d !== btn.dataset.rmDate);
        saveState();
        renderAll();
      };
    });

    // Compute Two-Tier Plan
    const macro = computeSemesterMacroPlan();
    const plan = planRuns(macro);
    state.lastMacro = macro;
    state.lastPlan = plan;

    $('autoWeekHint').textContent = state.autoWeekCount
      ? `当前已按学期剩余 ${macro.remainingRuns} 次自动分配：本周建议 ${plan.effectiveTarget} 次`
      : '当前为手动模式，下方滑块决定本周计划次数';

    // Topbar & Status
    const curDays = Number(state.forecastDays) === 7 ? 7 : 3;
    $('topbarCity').textContent = getSelectedLocationDisplay();
    $('forecastDaysSelect').value = String(curDays);
    $('refreshWeatherBtn').textContent = `刷新 ${curDays} 天逐小时天气`;
    $('weatherStatus').textContent = state.previewMode
      ? `当前为「预览模式」：${SCENARIOS[state.scenarioIdx]}（72 小时模拟天气）`
      : (state.liveWeather.length
          ? `已接入：${state.liveWeatherLabel}（${getFullLocationDisplay()}，${state.liveWeather.length} 小时预报）`
          : '选完省 / 市 / 区后会自动免费获取未来 3 天逐小时天气，无需注册与 Key。');

    $('kpiSemester').textContent = `${state.semesterCompletedRuns} / ${state.semesterTotalRuns}`;
    $('kpiWeekTarget').textContent = `${plan.effectiveTarget} 次`;
    $('kpiEligible').textContent = activeWeather.length ? `${plan.eligibleCount} / ${plan.candidates.length}` : '--';

    // Home Daily Check-in Big Button Panel
    const today = todayKey();
    const todayDone = getDayDoneCount(today);
    const todaySchoolMax = getDaySchoolMax(today);
    const todayIsActivity = isActivityRunDay(today);
    const todayFinished = todayDone >= todaySchoolMax;
    $('dailyCheckInSub').textContent = todayIsActivity
      ? `今日 ${todayDone} / ${todaySchoolMax} 次 · 含活动跑+1`
      : `今日 ${todayDone} / ${todaySchoolMax} 次`;
    $('toggleTodayActivityBtn').textContent = todayIsActivity ? '取消今日活动跑' : '今日活动跑 +1';
    $('undoTodayCheckInBtn').classList.toggle('hidden', todayDone <= 0);
    const bigBtn = $('dailyCheckInBtn');
    bigBtn.classList.toggle('is-done', todayFinished);
    bigBtn.disabled = todayFinished;
    $('dailyCheckInBtnText').textContent = todayFinished
      ? '今日已跑完，太棒了！！🌟'
      : '今日已跑打卡 +1';

    // Daily Weather Refresh Reminder & Timestamp
    const needDailyRefresh = !state.previewMode && state.lat !== null && state.lon !== null && state.lastWeatherRefreshDate !== today;
    $('weatherRefreshBanner').classList.toggle('hidden', !needDailyRefresh);
    if (needDailyRefresh) {
      $('weatherRefreshBannerText').textContent = state.lastWeatherRefreshDate
        ? `每日天气提醒：上次更新于 ${state.lastWeatherRefreshDate.slice(5)}，建议今天刷新一次保证准确`
        : '每日天气提醒：建议每天刷新一次天气预报，确保降水与气温准确';
    }
    const refreshDayLabel = state.lastWeatherRefreshDate === today
      ? '今日'
      : (state.lastWeatherRefreshDate ? state.lastWeatherRefreshDate.slice(5) : '');
    $('weatherUpdateMeta').textContent = (!state.previewMode && state.lastWeatherRefreshAt && refreshDayLabel)
      ? `· ${refreshDayLabel} ${fmtTime(state.lastWeatherRefreshAt)} 更新`
      : '';

    // Semester Progress Card
    const pct = Math.min(100, Math.round((state.semesterCompletedRuns / Math.max(1, state.semesterTotalRuns)) * 100));
    $('semesterSummaryText').textContent = `本学期共 ${state.semesterTotalRuns} 次 · 已完成 ${state.semesterCompletedRuns} 次（剩余 ${macro.remainingRuns} 次）`;
    $('semesterProgressFill').style.width = `${pct}%`;
    const activeWeeksCount = macro.weeks.filter((w) => !w.isPast).length;
    $('semesterTitle').textContent = `本学期大致排期总览（剩余 ${activeWeeksCount} 周）`;
    $('semesterWeeksList').innerHTML = macro.weeks.filter((w) => !w.isPast).map((wk) => `
      <div class="week-row ${wk.isCurrent ? 'is-current' : ''}">
        <div>
          <div style="font-weight:600;">第 ${wk.weekNo} 周${wk.isCurrent ? '（本周）' : ''}</div>
          <div style="font-size:11.5px;color:var(--muted);">${fmtShortDate(wk.startMs).slice(0, 5)} - ${fmtShortDate(wk.endMs).slice(0, 5)} · 建议 ${wk.plannedCount} 次</div>
        </div>
        <div class="week-dates">
          ${wk.suggestedDates.length
            ? wk.suggestedDates.map((ds) => `<span class="date-chip">${ds}</span>`).join('')
            : `<span style="font-size:11.5px;color:var(--muted);">本周无排期</span>`}
        </div>
      </div>
    `).join('');

    // Presets
    $('presetGrid').innerHTML = Object.values(PRESETS).map((p) => (
      `<button data-preset="${p.id}" class="preset-btn ${state.activePreset === p.id ? 'active' : ''}">${SVG[p.icon]}<span>${p.name}</span></button>`
    )).join('');
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.onclick = () => {
        const p = PRESETS[btn.dataset.preset];
        state.activePreset = p.id;
        state.tolerance = Object.assign({}, p);
        state.prefsTouched = true;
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

    // Weather Chart
    renderChart(plan);

    // Recommendations List (Tiffany Blue Theme!)
    $('resetAutoPickBtn').classList.toggle('hidden', !plan.isManualMode);
    $('recTitle').textContent = plan.isManualMode
      ? `我的自选跑步安排（已选 ${plan.selected.length} 次）`
      : `近期推荐校园跑时间（建议 ${plan.effectiveTarget} 次）`;

    const selectedStartSet = new Set(plan.selected.map((s) => s.startMs));

    if (!activeWeather.length) {
      $('recCards').innerHTML = `<div class="panel-pad" style="text-align:center;color:var(--muted);font-size:12.5px;">获取天气后将自动为你筛选近期最佳校园跑时段。</div>`;
    } else if (!plan.selected.length) {
      $('recCards').innerHTML = todayFinished
        ? `<div class="panel-pad" style="text-align:center;color:var(--primary-dark);font-size:12.5px;font-weight:500;">今日已达每日跑步上限，其余预报日暂无更多待跑安排，好好休息吧！</div>`
        : `<div class="panel-pad" style="text-align:center;color:var(--muted);font-size:12.5px;">暂无符合当前滑块阈值的未过期窗口，可前往「规则偏好」调宽天气滑块或放开日期限制。</div>`;
    } else {
      $('recCards').innerHTML = plan.selected.map((s, idx) => `
        <article class="rec-item">
          <div class="rec-top">
            <div class="rec-main">
              <div class="rec-rank">0${idx + 1}</div>
              <div>
                <div class="rec-time">${s.timeRange}</div>
                <div class="rec-date">
                  <span>${s.dateBadge}</span>
                  ${plan.isManualMode ? '<span class="manual-badge">自选</span>' : ''}
                  ${isActivityRunDay(s.dayKey) ? '<span class="manual-badge">活动跑日</span>' : ''}
                </div>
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
          <div class="rec-foot">
            <div class="chips">
              ${s.breakdown.map((b) => `<span class="chip">${b.k} ${b.v}/${b.m}</span>`).join('')}
            </div>
            <div class="btn-row">
              <button data-done-slot="${s.startMs}" class="btn btn-secondary btn-xs slot-done-btn">${SVG.check}已跑 +1</button>
              <button data-remove-slot="${s.startMs}" class="btn btn-secondary btn-xs slot-rm-btn">移出</button>
            </div>
          </div>
        </article>
      `).join('');
    }

    document.querySelectorAll('.slot-done-btn').forEach((btn) => {
      btn.onclick = () => {
        const ms = Number(btn.dataset.doneSlot);
        recordRunCheckIn(dayKey(ms), ms);
      };
    });
    document.querySelectorAll('.slot-rm-btn').forEach((btn) => {
      btn.onclick = () => {
        const ms = Number(btn.dataset.removeSlot);
        if (!state.manualSelectedStarts.length) {
          state.manualSelectedStarts = plan.autoSelected.map((s) => s.startMs).filter((x) => x !== ms);
        } else {
          state.manualSelectedStarts = state.manualSelectedStarts.filter((x) => x !== ms);
        }
        saveState();
        renderAll();
      };
    });

    // Diagnostics List (Tiffany Blue picked button!)
    $('diagTitle').textContent = activeWeather.length
      ? `全部空闲窗口诊断（共 ${plan.candidates.length} 个 · 可自选）`
      : '全部空闲窗口诊断';
    $('diagList').innerHTML = !activeWeather.length
      ? `<div class="panel-pad" style="font-size:12.5px;color:var(--muted);">获取天气并导入课表后，这里会展示每个空闲窗口的评分与拦截原因。</div>`
      : (plan.candidates.length
          ? plan.candidates.map((c) => {
              const isPicked = selectedStartSet.has(c.startMs);
              return `
                <div class="list-row">
                  <div>
                    <div class="row-title">${c.dateBadge} ${c.timeRange}</div>
                    <div class="row-sub">${c.summaryCondition} · ${c.avgTemp}°C · 降水 ${c.maxPrecipMm}mm/h · ${c.maxWindScale}级</div>
                  </div>
                  <div class="diag-right">
                    ${c.isEligible
                      ? `<span class="status-ok">${c.totalScore} 分</span>
                         <button data-pick="${c.startMs}" class="btn btn-xs ${isPicked ? 'btn-picked' : 'btn-secondary'} diag-pick-btn">${isPicked ? '已选' : '选入'}</button>`
                      : `<div class="status-block">${c.note}</div>`}
                  </div>
                </div>
              `;
            }).join('')
          : `<div class="panel-pad" style="font-size:12.5px;color:var(--muted);">当前预报期内没有可用的空闲窗口。</div>`);

    document.querySelectorAll('.diag-pick-btn').forEach((btn) => {
      btn.onclick = () => {
        const ms = Number(btn.dataset.pick);
        if (!state.manualSelectedStarts.length) {
          const baseSet = new Set(plan.autoSelected.map((s) => s.startMs));
          if (baseSet.has(ms)) baseSet.delete(ms);
          else baseSet.add(ms);
          state.manualSelectedStarts = Array.from(baseSet);
        } else {
          if (state.manualSelectedStarts.includes(ms)) state.manualSelectedStarts = state.manualSelectedStarts.filter((x) => x !== ms);
          else state.manualSelectedStarts.push(ms);
        }
        saveState();
        renderAll();
      };
    });

    // Tab 3: Schedule List
    const nowMs = Date.now() - 3600000;
    const sevenDaysLater = nowMs + 7 * 86400000;
    const displayedEvents = state.schedFilter === 'upcoming'
      ? activeEvents.filter((ev) => ev.endMs >= nowMs && ev.startMs <= sevenDaysLater)
      : activeEvents.slice(0, 80);

    $('schedCountTitle').textContent = state.previewMode
      ? `预览示例课表（共 ${activeEvents.length} 节 · 显示 ${displayedEvents.length} 节）`
      : `整学期共 ${activeEvents.length} 节（当前显示 ${displayedEvents.length} 节）`;
    $('clearEventsBtn').classList.toggle('hidden', state.previewMode);

    $('scheduleList').innerHTML = displayedEvents.length
      ? displayedEvents.map((ev) => {
          const origIdx = state.events.indexOf(ev);
          return `
            <div class="list-row">
              <div>
                <div class="row-title">${ev.title}</div>
                <div class="row-sub">${fmtDate(ev.startMs)} ${fmtRange(ev.startMs, ev.endMs)} · ${ev.location || '-'}</div>
              </div>
              ${!state.previewMode && origIdx >= 0 ? `<button data-del="${origIdx}" class="del-btn del-ev" aria-label="删除">${SVG.trash}</button>` : ''}
            </div>
          `;
        }).join('')
      : `<div class="panel-pad" style="color:var(--muted);font-size:12.5px;">尚未导入课表。可点击上方导入 .ics / .csv 或手动添加课程。</div>`;

    document.querySelectorAll('.del-ev').forEach((btn) => {
      btn.onclick = () => {
        state.events.splice(Number(btn.dataset.del), 1);
        saveState();
        renderAll();
      };
    });

    // Tab: Stats, Deadline Risk, Weather Preference Analytics & Poster
    renderStatsTab();
  }

  // ==================== Stats, Deadline Risk, Weather Pref & Poster ====================
  let pendingBackfillDate = null;

  function showMourningModal(st) {
    const baseMax = Math.max(1, Math.min(4, Number(state.rules.schoolMaxRunsPerDay) || 1));
    $('mourningSub').textContent = `本学期还差 ${st.remainingRuns} 次，但按学校每日最多 ${baseMax} 次的规则，哪怕接下来天天跑满最多也只能再跑 ${st.maxSchoolAbsoluteCapacity} 次……`;
    $('mourningModal').classList.remove('hidden');
  }

  function closeBackfillModal() {
    pendingBackfillDate = null;
    $('backfillModal').classList.add('hidden');
  }

  function openBackfillConfirm(ds) {
    pendingBackfillDate = ds;
    const cur = getDayDoneCount(ds);
    const isToday = ds === todayKey();
    $('bfTitle').textContent = `${isToday ? '今日记录修正' : '历史补卡确认'} · ${ds}`;
    $('bfCurrentBadge').textContent = cur === 0 ? '未打卡' : (cur === 1 ? '已跑 1 次' : `已跑 ${cur} 次`);
    $('bfHint').textContent = cur === 0
      ? '请确认当天确实已跑完校园跑，避免手滑误点导致进度虚高、以为自己跑完了哦～'
      : '修改历史记录会同步更新本学期总进度与死线预警，请确认后再操作：';
    $('bfWeatherSelect').value = '';
    $('bfWeatherWrap').classList.toggle('hidden', cur >= 2);
    $('bfSet1Btn').classList.toggle('hidden', cur === 1);
    $('bfSet2Btn').classList.toggle('hidden', cur === 2);
    $('bfClearBtn').classList.toggle('hidden', cur === 0);
    $('backfillModal').classList.remove('hidden');
  }

  function applyBackfillCount(nextCount) {
    if (!pendingBackfillDate) return;
    const ds = pendingBackfillDate;
    const map = getActiveCheckIns();
    const logs = getActiveWeatherLogs();
    const oldCount = getDayDoneCount(ds);
    const delta = nextCount - oldCount;
    const pickedWeather = $('bfWeatherSelect').value;

    if (nextCount <= 0) delete map[ds];
    else map[ds] = nextCount;

    if (!state.previewMode) {
      state.semesterCompletedRuns = Math.max(0, Math.min(state.semesterTotalRuns, Number(state.semesterCompletedRuns) + delta));
    }

    if (nextCount <= 0) {
      for (let i = logs.length - 1; i >= 0; i--) {
        if (logs[i] && logs[i].date === ds) logs.splice(i, 1);
      }
    } else if (delta > 0 && pickedWeather) {
      for (let i = 0; i < delta; i++) {
        logs.push({ date: ds, bucket: pickedWeather, temp: null, conditionText: pickedWeather });
      }
    } else if (delta < 0) {
      let toRemove = -delta;
      for (let i = logs.length - 1; i >= 0 && toRemove > 0; i--) {
        if (logs[i] && logs[i].date === ds) {
          logs.splice(i, 1);
          toRemove--;
        }
      }
    }

    closeBackfillModal();
    saveState();
    renderAll();
  }

  function computeDeadlineAndStats() {
    const map = getActiveCheckIns();
    const entries = Object.entries(map).filter(([, c]) => Number(c) > 0);
    const checkInSum = entries.reduce((sum, [, c]) => sum + Number(c), 0);
    const totalCompleted = state.previewMode
      ? checkInSum
      : Math.max(0, Number(state.semesterCompletedRuns) || 0);
    const totalRuns = Math.max(1, Number(state.semesterTotalRuns) || 36);
    const totalDays = entries.length;
    const activityDays = entries.filter(([, c]) => Number(c) >= 2).length;

    const todayDt = new Date();
    todayDt.setHours(0, 0, 0, 0);
    const todayMs = todayDt.getTime();
    const todayStr = dayKey(todayMs);

    // Current streak (ending today or yesterday)
    let curStreak = 0;
    let cursorMs = map[todayStr] > 0 ? todayMs : todayMs - 86400000;
    while (map[dayKey(cursorMs)] > 0) {
      curStreak++;
      cursorMs -= 86400000;
    }

    // Best streak
    const sortedDayMs = entries
      .map(([k]) => dateStrToLocalMs(k))
      .filter((ms) => !isNaN(ms))
      .sort((a, b) => a - b);
    let bestStreak = 0, streakRun = 0, prevMs = null;
    for (const ms of sortedDayMs) {
      if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) streakRun++;
      else streakRun = 1;
      if (streakRun > bestStreak) bestStreak = streakRun;
      prevMs = ms;
    }

    // Remaining capacity from today through semesterEnd (inclusive)
    let endMs = dateStrToLocalMs(state.semesterEnd);
    if (isNaN(endMs)) endMs = todayMs + 60 * 86400000;
    const daysLeft = endMs < todayMs ? 0 : Math.floor((endMs - todayMs) / 86400000) + 1;
    let maxPlanCapacity = 0;
    let maxSchoolAbsoluteCapacity = 0;
    for (let dMs = todayMs; dMs <= endMs; dMs += 86400000) {
      const dk = dayKey(dMs);
      const schoolMax = getDaySchoolMax(dk);
      const done = getDayDoneCount(dk);
      const rem = Math.max(0, schoolMax - done);
      maxSchoolAbsoluteCapacity += rem;
      if (isDayAllowed(dMs)) {
        maxPlanCapacity += rem;
      }
    }

    const remainingRuns = Math.max(0, totalRuns - totalCompleted);
    const schoolBase = Math.max(1, Math.min(4, Number(state.rules.schoolMaxRunsPerDay) || 1));
    const slackRuns = maxPlanCapacity - remainingRuns;
    const slackDays = Math.floor(slackRuns / schoolBase);
    const weeksLeft = Math.max(1 / 7, daysLeft / 7);
    const needPerWeek = remainingRuns === 0 ? 0 : Number((remainingRuns / weeksLeft).toFixed(1));
    const isImpossible = remainingRuns > maxSchoolAbsoluteCapacity;

    let level = 'safe'; // done | doomed | danger | warn | safe
    if (remainingRuns === 0) level = 'done';
    else if (isImpossible) level = 'doomed';
    else if (slackRuns < 0 || slackDays <= 2) level = 'danger';
    else if (slackDays <= 6) level = 'warn';

    return {
      totalCompleted, totalRuns, totalDays, activityDays, curStreak, bestStreak,
      daysLeft, remainingRuns, maxPlanCapacity, maxSchoolAbsoluteCapacity,
      slackRuns, slackDays, needPerWeek, isImpossible, level
    };
  }

  function computeWeatherPrefStats() {
    const logs = getActiveWeatherLogs();
    const counts = {};
    let tempSum = 0, tempCount = 0;
    for (const item of logs) {
      if (!item || !item.bucket) continue;
      counts[item.bucket] = (counts[item.bucket] || 0) + 1;
      if (item.temp !== null && item.temp !== undefined && Number.isFinite(Number(item.temp))) {
        tempSum += Number(item.temp);
        tempCount++;
      }
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const items = Object.entries(counts)
      .map(([bucket, count]) => ({
        bucket,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);

    const personaMap = {
      '晴天': '阳光晴天派',
      '多云/阴': '阴天舒适党',
      '微雨/雨天': '雨中浪漫跑者',
      '低温/寒风': '冬季抗冻铁人',
      '大风': '追风少年'
    };
    const top = items[0] || null;
    const persona = top ? (personaMap[top.bucket] || '全天候跑者') : '待积累数据';
    const avgTemp = tempCount > 0 ? Number((tempSum / tempCount).toFixed(1)) : null;

    // Fallback label from user's preference sliders if no check-in logs yet
    const presetName = (PRESETS[state.activePreset] && PRESETS[state.activePreset].name) || '自定义天气';
    return { total, items, top, persona, avgTemp, presetName };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStatsPoster(st, wStats) {
    const canvas = $('posterCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width, H = canvas.height;
    const theme = state.posterStyle || 'minimal';
    const todayStr = todayKey();

    const pal = theme === 'tiffany'
      ? { bg: '#0ABAB5', card: '#FFFFFF', text: '#191919', sub: '#666666', accent: '#0ABAB5', soft: '#EAF9F8', line: '#E5E7EB', headerText: '#FFFFFF', headerSub: 'rgba(255,255,255,0.88)' }
      : (theme === 'dark'
        ? { bg: '#111618', card: '#1B2226', text: '#F3F4F6', sub: '#9CA3AF', accent: '#2DD4BF', soft: 'rgba(45,212,191,0.14)', line: '#2C353B', headerText: '#F9FAFB', headerSub: '#9CA3AF' }
        : { bg: '#EDEDED', card: '#FFFFFF', text: '#191919', sub: '#767676', accent: '#0ABAB5', soft: '#EAF9F8', line: '#E6E6E6', headerText: '#191919', headerSub: '#767676' });

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    // Top Header
    ctx.fillStyle = pal.headerText;
    ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('校园跑学期战报', 44, 76);
    const subName = (state.posterName || '').trim() || (getSelectedLocationDisplay() !== '未选地区' ? `${getSelectedLocationDisplay()} · 校园跑打卡` : '校园跑智能规划助手');
    ctx.fillStyle = pal.headerSub;
    ctx.font = '20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(subName.slice(0, 22), 44, 112);

    // Date Pill
    ctx.fillStyle = theme === 'tiffany' ? 'rgba(255,255,255,0.22)' : pal.soft;
    roundRectPath(ctx, W - 216, 46, 172, 42, 21);
    ctx.fill();
    ctx.fillStyle = theme === 'tiffany' ? '#FFFFFF' : pal.accent;
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(todayStr, W - 130, 73);
    ctx.textAlign = 'left';

    // Main Card (144 .. 1012)
    ctx.fillStyle = pal.card;
    roundRectPath(ctx, 36, 144, W - 72, 868, 22);
    ctx.fill();

    // Progress Ring
    const pct = Math.min(1, st.totalCompleted / Math.max(1, st.totalRuns));
    const cx = 165, cy = 274, r = 74;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 15;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = pal.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(`${Math.round(pct * 100)}%`, cx, cy + 8);
    ctx.fillStyle = pal.sub;
    ctx.font = '17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('学期达成率', cx, cy + 35);
    ctx.textAlign = 'left';

    // Right Metrics
    ctx.fillStyle = pal.sub;
    ctx.font = '19px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('已完成校园跑', 290, 226);
    ctx.fillStyle = pal.accent;
    ctx.font = 'bold 56px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(`${st.totalCompleted}`, 290, 290);
    const numW = ctx.measureText(`${st.totalCompleted}`).width;
    ctx.fillStyle = pal.sub;
    ctx.font = '25px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(`/ ${st.totalRuns} 次`, 290 + numW + 10, 288);

    // Status Pill
    const badgeText = st.level === 'done' ? '已通关 · 满分达成'
      : (st.level === 'doomed' ? '🕯️ 沉痛哀悼 · 校规已无解'
      : (st.level === 'safe' ? `节奏充裕 · 还可摸鱼 ${st.slackDays} 天`
      : (st.level === 'warn' ? `建议提速 · 每周需跑 ${st.needPerWeek} 次`
      : (st.slackRuns < 0 ? '方案跑不完啦 · 赶紧去修改' : '不每天跑就完蛋啦！'))));
    const badgeBg = st.level === 'doomed' ? '#111111'
      : (st.level === 'danger' ? 'rgba(239,68,68,0.14)' : (st.level === 'warn' ? 'rgba(249,115,22,0.14)' : pal.soft));
    const badgeColor = st.level === 'doomed' ? '#FFFFFF'
      : (st.level === 'danger' ? '#DC2626' : (st.level === 'warn' ? '#EA580C' : pal.accent));
    ctx.fillStyle = badgeBg;
    roundRectPath(ctx, 290, 316, 376, 42, 10);
    ctx.fill();
    ctx.fillStyle = badgeColor;
    ctx.font = '600 19px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(badgeText, 308, 344);

    // Divider 1
    ctx.fillStyle = pal.line;
    ctx.fillRect(66, 390, W - 132, 1.5);

    // 3 Mini Stats Row
    const mini = [
      { val: `${st.totalDays} 天`, lbl: '累计打卡日' },
      { val: `${st.bestStreak} 天`, lbl: '最长连续打卡' },
      { val: `${st.activityDays} 天`, lbl: '活动/多跑日' }
    ];
    mini.forEach((m, i) => {
      const x = 66 + i * 212;
      ctx.fillStyle = pal.text;
      ctx.font = 'bold 29px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(m.val, x, 444);
      ctx.fillStyle = pal.sub;
      ctx.font = '17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(m.lbl, x, 474);
    });

    // Divider 2
    ctx.fillStyle = pal.line;
    ctx.fillRect(66, 498, W - 132, 1.5);

    // Weather Preference Section inside Poster
    ctx.fillStyle = pal.text;
    ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('最爱开跑天气统计', 66, 536);

    const wTagText = wStats.top ? `${wStats.persona} · ${wStats.top.bucket} ${wStats.top.pct}%` : `滑块偏好：${wStats.presetName}`;
    ctx.fillStyle = pal.soft;
    const tagW = Math.min(340, Math.max(190, wTagText.length * 16 + 34));
    roundRectPath(ctx, W - 66 - tagW, 512, tagW, 34, 17);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(wTagText, W - 66 - tagW / 2, 535);
    ctx.textAlign = 'left';

    // Stacked weather preference bar
    const barX = 66, barY = 558, barW = W - 132, barH = 16;
    ctx.fillStyle = theme === 'dark' ? '#263036' : '#ECEFEF';
    roundRectPath(ctx, barX, barY, barW, barH, 8);
    ctx.fill();

    const segColors = ['#0ABAB5', '#81D8D0', '#F97316', '#60A5FA', '#94A3B8'];
    if (wStats.total > 0) {
      let curX = barX;
      wStats.items.slice(0, 5).forEach((it, idx) => {
        const segW = idx === wStats.items.slice(0, 5).length - 1
          ? Math.max(0, barX + barW - curX)
          : Math.round((it.count / wStats.total) * barW);
        if (segW > 0) {
          ctx.fillStyle = segColors[idx % segColors.length];
          roundRectPath(ctx, curX, barY, segW, barH, idx === 0 ? 8 : 2);
          ctx.fill();
          curX += segW;
        }
      });
      const summaryParts = wStats.items.slice(0, 3).map((it) => `${it.bucket} ${it.pct}%`);
      if (wStats.avgTemp !== null) summaryParts.push(`均温 ${wStats.avgTemp}°C`);
      ctx.fillStyle = pal.sub;
      ctx.font = '16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(summaryParts.join('  ·  '), 66, 600);
    } else {
      ctx.fillStyle = pal.sub;
      ctx.font = '16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(`理想温度 ${state.tolerance.idealTemp}°C · 降水量上限 ${state.tolerance.maxPrecipMm.toFixed(1)}mm/h（打卡后自动统计实况占比）`, 66, 600);
    }

    // Divider 3
    ctx.fillStyle = pal.line;
    ctx.fillRect(66, 622, W - 132, 1.5);

    // 16-week Mini Heatmap
    ctx.fillStyle = pal.text;
    ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('近 16 周打卡热力图', 66, 658);

    const map = getActiveCheckIns();
    const todayDt = new Date();
    todayDt.setHours(0, 0, 0, 0);
    const dow = todayDt.getDay() === 0 ? 6 : todayDt.getDay() - 1;
    const endSunday = new Date(todayDt.getTime() + (6 - dow) * 86400000);
    const startMonday = new Date(endSunday.getTime() - (16 * 7 - 1) * 86400000);
    const cellSz = 28, gap = 12, startX = 66, startY = 674;
    for (let w = 0; w < 16; w++) {
      for (let row = 0; row < 7; row++) {
        const d = new Date(startMonday.getTime() + (w * 7 + row) * 86400000);
        const cnt = Number(map[dayKey(d.getTime())] || 0);
        const x = startX + w * (cellSz + gap);
        const y = startY + row * (cellSz + 6);
        ctx.fillStyle = cnt === 0
          ? (theme === 'dark' ? '#263036' : '#ECEFEF')
          : (cnt === 1 ? '#0ABAB5' : '#078C88');
        roundRectPath(ctx, x, y, cellSz, cellSz, 5);
        ctx.fill();
        if (cnt >= 2) {
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.arc(x + cellSz - 6, y + 6, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Quote Box inside card (924 .. 988)
    ctx.fillStyle = pal.soft;
    roundRectPath(ctx, 66, 924, W - 132, 64, 12);
    ctx.fill();
    ctx.fillStyle = pal.text;
    ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const q = `「${((state.posterQuote || POSTER_QUOTES[0]).trim()).slice(0, 24)}」`;
    ctx.textAlign = 'center';
    ctx.fillText(q, W / 2, 964);

    // Footer
    ctx.fillStyle = pal.headerSub;
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('校园跑智能规划助手 · 科学规划每一次奔跑', W / 2, H - 28);
    ctx.textAlign = 'left';
  }

  function renderStatsTab() {
    const st = computeDeadlineAndStats();
    const wStats = computeWeatherPrefStats();
    const pct = Math.min(100, Number(((st.totalCompleted / Math.max(1, st.totalRuns)) * 100).toFixed(1)));

    // 1. Deadline Risk Card + Home Compact Strip
    $('statsDoneVal').textContent = `${st.totalCompleted} / ${st.totalRuns}`;
    $('statsNeedWeekVal').textContent = `${st.needPerWeek} 次`;
    $('statsProgressBar').style.width = `${pct}%`;
    $('statsProgressDetail').textContent = st.remainingRuns === 0
      ? '已完成 100%，本学期校园跑圆满收官！'
      : `已完成 ${pct}%，还差 ${st.remainingRuns} 次（剩 ${st.daysLeft} 天）`;
    $('statsCapacityDetail').textContent = `按当前规则最多可再跑 ${st.maxPlanCapacity} 次`;

    const badge = $('statsStatusBadge');
    const box = $('statsCrisisBox');
    const txt = $('statsCrisisText');
    const slackEl = $('statsSlackVal');
    const slackLbl = $('statsSlackLbl');
    const reopenBtn = $('reopenMourningBtn');
    const homeStrip = $('homeDeadlineNotice');
    const homeText = $('homeDeadlineText');
    const homeBtn = $('homeDeadlineActionBtn');

    reopenBtn.classList.toggle('hidden', st.level !== 'doomed');

    if (st.level === 'done') {
      state.mourningShown = false;
      badge.textContent = '已全部达标';
      badge.style.cssText = 'background:var(--primary-soft);color:var(--primary-dark);';
      box.style.cssText = 'background:var(--primary-soft);border-color:var(--primary-border);color:var(--text);';
      slackEl.textContent = '已通关';
      slackEl.style.color = 'var(--primary)';
      slackLbl.textContent = '学期状态';
      txt.textContent = `恭喜！你已经完成本学期全部 ${st.totalRuns} 次校园跑，接下来可以彻底放松或随心情自由开跑～`;
      homeStrip.classList.add('hidden');
    } else if (st.level === 'doomed') {
      badge.textContent = '沉痛哀悼 🕯️';
      badge.style.cssText = 'background:#111111;color:#ffffff;';
      box.style.cssText = 'background:#f4f4f4;border-color:#111111;color:#111111;border-width:1.5px;';
      slackEl.textContent = '无解';
      slackEl.style.color = '#111111';
      slackLbl.textContent = '校规极限判定';
      txt.textContent = '🕯️🕯️让我们为这位跑不完了的同学沉痛哀悼🕯️🕯️';
      homeStrip.className = 'deadline-strip is-doomed';
      homeText.textContent = '🕯️🕯️让我们为这位跑不完了的同学沉痛哀悼🕯️🕯️';
      homeBtn.textContent = '瞻仰哀悼框';
      if (!state.mourningShown) {
        state.mourningShown = true;
        showMourningModal(st);
      }
    } else if (st.level === 'safe') {
      state.mourningShown = false;
      badge.textContent = '节奏充裕';
      badge.style.cssText = 'background:var(--primary-soft);color:var(--primary-dark);';
      box.style.cssText = 'background:var(--primary-soft);border-color:var(--primary-border);color:var(--text);';
      slackEl.textContent = `${st.slackDays} 天`;
      slackEl.style.color = 'var(--primary)';
      slackLbl.textContent = '还可摸鱼天数';
      txt.textContent = `当前进度很稳！按你现在的规则，还有 ${st.slackDays} 天的安全余量，碰到下雨或满课日放心跳过。`;
      homeStrip.classList.add('hidden');
    } else if (st.level === 'warn') {
      state.mourningShown = false;
      badge.textContent = '建议提速';
      badge.style.cssText = 'background:rgba(249,115,22,0.14);color:#C2410C;';
      box.style.cssText = 'background:rgba(249,115,22,0.09);border-color:rgba(249,115,22,0.35);color:var(--text);';
      slackEl.textContent = `${Math.max(0, st.slackDays)} 天`;
      slackEl.style.color = '#f97316';
      slackLbl.textContent = '剩余容错天数';
      txt.textContent = `容错空间不多啦！接下来每周至少要跑 ${st.needPerWeek} 次（仅剩 ${Math.max(0, st.slackDays)} 天可摸鱼），建议优先抓住未来 3 天的晴好窗口。`;
      homeStrip.className = 'deadline-strip is-warn';
      homeText.textContent = `进度提醒：仅剩 ${Math.max(0, st.slackDays)} 天容错，建议每周至少跑 ${st.needPerWeek} 次`;
      homeBtn.textContent = '看统计';
    } else {
      state.mourningShown = false;
      badge.textContent = '死线警报';
      badge.style.cssText = 'background:var(--danger-bg);color:var(--danger-text);';
      box.style.cssText = 'background:var(--danger-bg);border-color:var(--danger-border);color:var(--danger-text);';
      slackEl.textContent = st.slackRuns < 0 ? `缺 ${Math.abs(st.slackRuns)} 次` : `${st.slackDays} 天`;
      slackEl.style.color = 'var(--danger-text)';
      slackLbl.textContent = st.slackRuns < 0 ? '当前规则缺口' : '极限容错';
      const msg = st.slackRuns < 0
        ? '你现在的方案跑不完啦！赶紧去修改吧！'
        : '你用不着看这个网站了，接下来，如果不每天跑，你就完蛋啦！';
      txt.textContent = msg;
      homeStrip.className = 'deadline-strip is-danger';
      homeText.textContent = msg;
      homeBtn.textContent = st.slackRuns < 0 ? '去改规则' : '看统计';
    }

    // 2. Heatmap & Monthly Calendar
    $('statTotalDays').textContent = `${st.totalDays} 天`;
    $('statStreak').textContent = `${st.curStreak} 天`;
    $('statBestStreak').textContent = `${st.bestStreak} 天`;
    $('statActivityDays').textContent = `${st.activityDays} 天`;

    const isHeat = state.statsView !== 'cal';
    $('heatmapPane').classList.toggle('hidden', !isHeat);
    $('calendarPane').classList.toggle('hidden', isHeat);
    $('viewHeatBtn').classList.toggle('active', isHeat);
    $('viewCalBtn').classList.toggle('active', !isHeat);

    const map = getActiveCheckIns();
    const todayDt = new Date();
    todayDt.setHours(0, 0, 0, 0);
    const todayMs = todayDt.getTime();
    const todayStr = dayKey(todayMs);

    // 16-week heatmap
    const dow = todayDt.getDay() === 0 ? 6 : todayDt.getDay() - 1;
    const endSunday = new Date(todayMs + (6 - dow) * 86400000);
    const startMonday = new Date(endSunday.getTime() - (16 * 7 - 1) * 86400000);
    const heatGrid = $('heatGrid');
    heatGrid.innerHTML = '';
    for (let w = 0; w < 16; w++) {
      const col = document.createElement('div');
      col.className = 'heat-col';
      for (let r = 0; r < 7; r++) {
        const d = new Date(startMonday.getTime() + (w * 7 + r) * 86400000);
        const ds = dayKey(d.getTime());
        const cnt = Number(map[ds] || 0);
        const isFuture = d.getTime() > todayMs;
        const cell = document.createElement('button');
        cell.type = 'button';
        const lv = cnt === 0 ? 'heat-lv0' : (cnt === 1 ? 'heat-lv2' : 'heat-lv3');
        cell.className = `heat-cell ${lv} ${ds === todayStr ? 'heat-today' : ''}`;
        if (isFuture) {
          cell.style.opacity = '0.35';
          cell.disabled = true;
          cell.style.cursor = 'default';
        } else {
          cell.onclick = () => openBackfillConfirm(ds);
        }
        cell.title = `${ds}：${cnt === 0 ? '未打卡' : `已跑 ${cnt} 次`}`;
        if (cnt >= 2) {
          const dot = document.createElement('span');
          dot.className = 'heat-act-dot';
          cell.appendChild(dot);
        }
        col.appendChild(cell);
      }
      heatGrid.appendChild(col);
    }

    // Monthly calendar
    const y = state.calYear, m = state.calMonth;
    $('calMonthTitle').textContent = `${y}年${m + 1}月`;
    const first = new Date(y, m, 1);
    const startPad = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const calGrid = $('calGrid');
    calGrid.innerHTML = '';
    for (let i = 0; i < startPad; i++) calGrid.appendChild(document.createElement('div'));
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(y, m, day);
      const ds = dayKey(d.getTime());
      const cnt = Number(map[ds] || 0);
      const isFuture = d.getTime() > todayMs;
      const isToday = ds === todayStr;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cal-day ${cnt >= 2 ? 'is-done2' : (cnt === 1 ? 'is-done1' : '')} ${isToday ? 'is-today' : ''}`;
      if (isFuture) btn.disabled = true;
      else btn.onclick = () => openBackfillConfirm(ds);
      btn.innerHTML = `<span style="font-weight:600;line-height:1;">${day}</span><span style="font-size:10.5px;line-height:1;opacity:0.85;">${cnt >= 2 ? '2次★' : (cnt === 1 ? '✓' : (isToday ? '今天' : '·'))}</span>`;
      calGrid.appendChild(btn);
    }

    // 3. Weather Preference Analytics
    $('weatherPrefBadge').textContent = wStats.persona;
    if (wStats.total > 0) {
      $('weatherPrefSummary').textContent = `已统计 ${wStats.total} 次带天气打卡记录：你最常在「${wStats.top.bucket}」出门开跑（占 ${wStats.top.pct}%）${wStats.avgTemp !== null ? `，平均开跑气温 ${wStats.avgTemp}°C` : ''}。`;
      const barColors = ['#0ABAB5', '#81D8D0', '#F97316', '#60A5FA', '#94A3B8'];
      $('weatherPrefBars').innerHTML = wStats.items.map((it, idx) => `
        <div class="wpref-row">
          <div class="wpref-row-head">
            <span style="font-weight:500;">${it.bucket}</span>
            <span style="color:var(--muted);font-variant-numeric:tabular-nums;">${it.count} 次（${it.pct}%）</span>
          </div>
          <div class="wpref-bar-track">
            <div class="wpref-bar-fill" style="width:${Math.max(4, it.pct)}%;background:${barColors[idx % barColors.length]};"></div>
          </div>
        </div>
      `).join('');
      $('weatherPrefTip').textContent = '已自动同步绘制到下方校园跑战报图中。';
    } else {
      $('weatherPrefSummary').textContent = '每次点击打卡都会自动记下当时实况天气（或在月历补卡时选填天气），累计后这里会自动生成你的跑步天气偏好画像。';
      $('weatherPrefBars').innerHTML = '';
      $('weatherPrefTip').textContent = `当前滑块偏好：${wStats.presetName}（理想温度 ${state.tolerance.idealTemp}°C，降水上限 ${state.tolerance.maxPrecipMm.toFixed(1)}mm/h）。`;
    }

    // 4. Sync Poster Inputs & Draw Canvas
    const nameInput = $('posterNameInput');
    if (document.activeElement !== nameInput) {
      nameInput.value = state.posterName || (getSelectedLocationDisplay() !== '未选地区' ? `${getSelectedLocationDisplay()} · 校园跑` : '');
    }
    const quoteInput = $('posterQuoteInput');
    if (document.activeElement !== quoteInput) {
      quoteInput.value = state.posterQuote || POSTER_QUOTES[0];
    }
    document.querySelectorAll('.poster-style-btn').forEach((b) => {
      const active = b.dataset.style === (state.posterStyle || 'minimal');
      b.classList.toggle('btn-picked', active);
      b.classList.toggle('btn-secondary', !active);
    });
    drawStatsPoster(st, wStats);
  }

  // ==================== Event Wiring ====================
  function initUI() {
    $('schedFilterSelect').value = state.schedFilter;
    $('qwHost').value = state.qwHost;
    $('qwKey').value = state.qwKey;
    $('qwJwt').value = state.qwJwt;

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    $('addStart').value = `${todayStr}T14:00`;
    $('addEnd').value = `${todayStr}T15:40`;
    $('excludeDateInput').value = todayStr;

    // Theme
    if (localStorage.getItem('crp_theme') === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    $('themeToggle').onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('crp_theme', next);
      renderAll();
    };

    // Quick navigation links
    $('topbarLocationBtn').onclick = () => switchTab('settings');
    document.querySelectorAll('.goto-tab-btn').forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.goto);
    });
    $('jumpPreviewHintBtn').onclick = () => {
      switchTab('settings');
      setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 80);
    };
    $('dismissGuideBtn').onclick = () => {
      state.guideDismissed = true;
      saveState();
      renderAll();
    };
    $('showGuideAgainBtn').onclick = () => {
      state.guideDismissed = false;
      state.previewMode = false;
      saveState();
      renderAll();
      switchTab('plan');
    };

    // Preview Mode Toggle (at bottom of 天气设置)
    const setPreviewMode = (on) => {
      state.previewMode = Boolean(on);
      state.manualSelectedStarts = [];
      if (state.previewMode) ensurePreviewData();
      saveState();
      renderAll();
    };
    $('chkPreviewMode').onchange = (e) => setPreviewMode(e.target.checked);
    $('exitPreviewQuickBtn').onclick = () => setPreviewMode(false);

    const switchScenario = (idx) => {
      state.scenarioIdx = Number(idx);
      state.previewWeather = generateMockWeather(state.scenarioIdx);
      state.manualSelectedStarts = [];
      saveState();
      renderAll();
    };
    $('quickScenario').onchange = (e) => switchScenario(e.target.value);
    $('selScenarioSettings').onchange = (e) => switchScenario(e.target.value);

    // Shared Open-Meteo keyless fetch runner
    const runOpenMeteoFetch = async (silent = false, markDailyRefresh = true) => {
      const errBox = $('liveErrorBox');
      errBox.classList.add('hidden');
      $('refreshWeatherBtn').textContent = '正在获取天气...';
      const quickBtn = $('quickRefreshWeatherBtn');
      if (quickBtn) quickBtn.textContent = '刷新中...';
      try {
        const res = await fetchOpenMeteoWeather(!silent);
        state.previewMode = false;
        state.liveWeather = res.weather;
        state.liveWeatherLabel = res.label;
        state.manualSelectedStarts = [];
        if (markDailyRefresh || !silent || !res.fromCache) {
          state.lastWeatherRefreshDate = todayKey();
          state.lastWeatherRefreshAt = Date.now();
        }
        saveState();
        renderAll();
        if (!silent) {
          $('weatherStatus').textContent = `已更新：${res.label}（${getFullLocationDisplay()}，${res.weather.length} 小时）`;
        }
      } catch (err) {
        errBox.textContent = err.message || '获取天气失败，请检查网络连接后重试';
        errBox.classList.remove('hidden');
      } finally {
        const curDays = Number(state.forecastDays) === 7 ? 7 : 3;
        $('refreshWeatherBtn').textContent = `刷新 ${curDays} 天逐小时天气`;
        if (quickBtn) quickBtn.textContent = '刷新今日天气';
      }
    };

    // Home Daily Check-in & Daily Weather Refresh Reminder
    $('dailyCheckInBtn').onclick = () => recordRunCheckIn(todayKey(), null);
    $('undoTodayCheckInBtn').onclick = () => undoDayCheckIn(todayKey());
    $('toggleTodayActivityBtn').onclick = () => {
      const t = todayKey();
      if (!Array.isArray(state.activityRunDates)) state.activityRunDates = [];
      if (state.activityRunDates.includes(t)) {
        state.activityRunDates = state.activityRunDates.filter((d) => d !== t);
      } else {
        state.activityRunDates.push(t);
        state.activityRunDates.sort();
        state.excludedDates = state.excludedDates.filter((d) => d !== t);
      }
      state.prefsTouched = true;
      saveState();
      renderAll();
    };
    $('quickRefreshWeatherBtn').onclick = () => runOpenMeteoFetch(false, true);

    // All-China Province -> City -> District Cascading Handlers (Auto-fetch weather once coords ready!)
    $('selProvince').onchange = (e) => {
      state.provinceName = e.target.value;
      state.cityName = '';
      state.districtName = '';
      $('customDistrictInput').value = '';
      syncCoordsFromRegion();
      saveState();
      renderAll();
    };
    $('selCity').onchange = (e) => {
      state.cityName = e.target.value;
      state.districtName = '';
      $('customDistrictInput').value = '';
      syncCoordsFromRegion();
      saveState();
      renderAll();
      if (state.lat !== null && state.lon !== null) runOpenMeteoFetch(true, true);
    };
    $('selDistrict').onchange = (e) => {
      state.districtName = e.target.value;
      $('customDistrictInput').value = '';
      syncCoordsFromRegion();
      saveState();
      renderAll();
      if (state.lat !== null && state.lon !== null) runOpenMeteoFetch(true, true);
    };

    // Semester & Prefs Controls
    $('semStartInput').onchange = (e) => { state.semesterStart = e.target.value; state.prefsTouched = true; saveState(); renderAll(); };
    $('semEndInput').onchange = (e) => { state.semesterEnd = e.target.value; state.prefsTouched = true; saveState(); renderAll(); };
    const bindIntInput = (id, stateKey, minVal, maxVal, markPrefsTouched) => {
      const el = $(id);
      let justFocused = false;
      el.onfocus = () => {
        justFocused = true;
        setTimeout(() => {
          try { el.setSelectionRange(0, el.value.length); } catch (_) { try { el.select(); } catch (__) { /* ignore */ } }
        }, 0);
      };
      el.onmouseup = (e) => {
        if (justFocused) {
          e.preventDefault();
          justFocused = false;
        }
      };
      el.oninput = (e) => {
        justFocused = false;
        const clean = e.target.value.replace(/\D+/g, '');
        if (e.target.value !== clean) e.target.value = clean;
        if (clean === '') return;
        const n = parseInt(clean, 10);
        if (Number.isFinite(n) && n >= minVal) {
          state[stateKey] = Math.min(maxVal, n);
          if (markPrefsTouched) state.prefsTouched = true;
          saveState();
          renderAll();
        }
      };
      el.onblur = (e) => {
        justFocused = false;
        const clean = e.target.value.replace(/\D+/g, '');
        const n = clean === '' ? minVal : parseInt(clean, 10);
        const finalVal = Number.isFinite(n) ? Math.min(maxVal, Math.max(minVal, n)) : minVal;
        state[stateKey] = finalVal;
        e.target.value = String(finalVal);
        if (markPrefsTouched) state.prefsTouched = true;
        saveState();
        renderAll();
      };
    };
    bindIntInput('semTotalRunsInput', 'semesterTotalRuns', 1, 150, true);
    bindIntInput('semCompletedInput', 'semesterCompletedRuns', 0, 150, false);
    $('chkAutoWeekCount').onchange = (e) => { state.autoWeekCount = e.target.checked; state.prefsTouched = true; saveState(); renderAll(); };
    $('quickCheckInBtn').onclick = () => {
      recordRunCheckIn(todayKey(), null);
    };

    $('toggleWeekendQuickBtn').onclick = () => {
      const weekendEnabled = state.allowedWeekdays.includes(6) || state.allowedWeekdays.includes(0);
      state.allowedWeekdays = weekendEnabled ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 0];
      state.prefsTouched = true;
      saveState();
      renderAll();
    };
    $('addExcludeDateBtn').onclick = () => {
      const val = $('excludeDateInput').value;
      if (!val) return;
      if (!state.excludedDates.includes(val)) {
        state.excludedDates.push(val);
        state.excludedDates.sort();
      }
      state.prefsTouched = true;
      saveState();
      renderAll();
    };

    const bindSlider = (id, field, parseFn) => {
      $(id).oninput = (e) => {
        state.tolerance[field] = parseFn(e.target.value);
        if (field === 'tempMin' && state.tolerance.tempMin >= state.tolerance.tempMax) state.tolerance.tempMax = state.tolerance.tempMin + 2;
        if (field === 'tempMax' && state.tolerance.tempMax <= state.tolerance.tempMin) state.tolerance.tempMin = state.tolerance.tempMax - 2;
        state.activePreset = 'custom';
        state.prefsTouched = true;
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
      state.prefsTouched = true;
      saveState();
      renderAll();
    };

    $('slValidStart').oninput = (e) => {
      state.rules.validStartHour = Number(e.target.value);
      if (state.rules.validStartHour >= state.rules.validEndHour) state.rules.validEndHour = state.rules.validStartHour + 2;
      state.prefsTouched = true; saveState(); renderAll();
    };
    $('slValidEnd').oninput = (e) => {
      state.rules.validEndHour = Number(e.target.value);
      if (state.rules.validEndHour <= state.rules.validStartHour) state.rules.validStartHour = state.rules.validEndHour - 2;
      state.prefsTouched = true; saveState(); renderAll();
    };
    $('slDuration').oninput = (e) => { state.rules.durationMinutes = Number(e.target.value); state.prefsTouched = true; saveState(); renderAll(); };
    $('slSchoolMaxDay').oninput = (e) => {
      state.rules.schoolMaxRunsPerDay = Math.max(1, Math.min(4, Number(e.target.value) || 1));
      state.prefsTouched = true; saveState(); renderAll();
    };
    $('slDesiredMaxDay').oninput = (e) => {
      state.rules.desiredMaxRunsPerDay = Math.max(1, Math.min(4, Number(e.target.value) || 1));
      state.prefsTouched = true; saveState(); renderAll();
    };
    $('addActivityDateBtn').onclick = () => {
      const val = $('activityDateInput').value;
      if (!val) return;
      if (!Array.isArray(state.activityRunDates)) state.activityRunDates = [];
      if (!state.activityRunDates.includes(val)) {
        state.activityRunDates.push(val);
        state.activityRunDates.sort();
      }
      state.excludedDates = state.excludedDates.filter((d) => d !== val);
      state.prefsTouched = true;
      saveState();
      renderAll();
    };
    $('slBuffer').oninput = (e) => { state.rules.commuteBufferMinutes = Number(e.target.value); state.prefsTouched = true; saveState(); renderAll(); };
    $('slTargetRuns').oninput = (e) => { state.rules.targetRuns = Number(e.target.value); state.prefsTouched = true; saveState(); renderAll(); };
    $('selPeriod').onchange = (e) => { state.rules.preferredPeriod = e.target.value; state.prefsTouched = true; saveState(); renderAll(); };
    $('chkMeal').onchange = (e) => { state.rules.avoidPostMeal = e.target.checked; state.prefsTouched = true; saveState(); renderAll(); };

    // Expand / Collapse
    $('toggleDiagBtn').onclick = () => {
      state.diagExpanded = !state.diagExpanded;
      $('diagList').classList.toggle('hidden', !state.diagExpanded);
      $('diagChevron').textContent = state.diagExpanded ? '收起' : '展开';
    };
    $('toggleSemesterBtn').onclick = () => {
      state.semesterExpanded = !state.semesterExpanded;
      $('semesterWeeksList').classList.toggle('hidden', !state.semesterExpanded);
      $('semesterChevron').textContent = state.semesterExpanded ? '收起' : '展开';
    };
    $('resetAutoPickBtn').onclick = () => {
      state.manualSelectedStarts = [];
      saveState();
      renderAll();
    };

    // Tab 3: Schedule Import & Manual Add
    $('schedFilterSelect').onchange = (e) => { state.schedFilter = e.target.value; renderAll(); };
    $('scheduleFileInput').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        const parsed = file.name.toLowerCase().endsWith('.csv') ? parseCsvText(text) : parseIcsTextFullSemester(text);
        const fb = $('importFeedback');
        fb.classList.remove('hidden');
        if (parsed.length) {
          state.events = parsed;
          state.previewMode = false;
          state.manualSelectedStarts = [];
          saveState();
          fb.textContent = `已导入整学期共 ${parsed.length} 节课程，并自动更新排期！`;
          renderAll();
        } else {
          fb.textContent = '未解析到有效课程，请确认 .ics / .csv 文件格式正确。';
        }
      };
      reader.readAsText(file, 'utf-8');
    };
    $('downloadSampleIcsBtn').onclick = () => {
      downloadFile(buildIcsString(generatePreviewSemesterSchedule().slice(0, 40), false), 'sample_semester_schedule.ics', 'text/calendar;charset=utf-8');
    };
    $('clearEventsBtn').onclick = () => { state.events = []; state.manualSelectedStarts = []; saveState(); renderAll(); };
    $('addEventBtn').onclick = () => {
      const title = $('addTitle').value.trim() || '自定义日程';
      const location = $('addLoc').value.trim();
      const s = parseIsoSafe($('addStart').value);
      const e = parseIsoSafe($('addEnd').value);
      if (isNaN(s) || isNaN(e) || e <= s) {
        alert('请选择有效的开始和结束时间（结束时间需晚于开始时间）');
        return;
      }
      if (state.previewMode) state.previewMode = false;
      const repeat = $('addRepeatWeekly').checked;
      const semEndMs = dateStrToLocalMs(state.semesterEnd) + 86400000;
      if (repeat && !isNaN(semEndMs)) {
        const dur = e - s;
        let curS = s, occ = 0;
        while (curS <= semEndMs && occ < 26) {
          state.events.push({ title, location, startMs: curS, endMs: curS + dur });
          curS += 7 * 86400000;
          occ++;
        }
      } else {
        state.events.push({ title, location, startMs: s, endMs: e });
      }
      state.events.sort((a, b) => a.startMs - b.startMs);
      $('addTitle').value = '';
      saveState();
      renderAll();
    };
    $('exportIcsBtn').onclick = () => {
      if (!state.lastPlan || !state.lastPlan.selected.length) {
        alert('当前暂无可导出的跑步安排。');
        return;
      }
      downloadFile(buildIcsString(state.lastPlan.selected, true), 'campus_run_plan.ics', 'text/calendar;charset=utf-8');
    };

    // Tab 4: Open-Meteo Default Fetch, Forecast Days, Optional QWeather Fallback & Backup
    $('refreshWeatherBtn').onclick = () => runOpenMeteoFetch(false, true);
    $('forecastDaysSelect').onchange = (e) => {
      state.forecastDays = Number(e.target.value) === 7 ? 7 : 3;
      state.forecastDaysUserPicked = true;
      saveState();
      renderAll();
      if (state.lat !== null && state.lon !== null && !state.previewMode) {
        runOpenMeteoFetch(false, true);
      }
    };
    $('clearCacheBtn').onclick = () => {
      Object.keys(localStorage).forEach((k) => { if (k.startsWith(WEATHER_CACHE_PREFIX)) localStorage.removeItem(k); });
      state.lastWeatherRefreshDate = '';
      state.lastWeatherRefreshAt = 0;
      saveState();
      renderAll();
      alert('已清除本地天气缓存。');
    };

    $('toggleQWeatherBtn').onclick = () => {
      const panel = $('qweatherPanel');
      const isHidden = panel.classList.toggle('hidden');
      $('toggleQWeatherBtn').textContent = isHidden ? '展开和风配置' : '收起和风配置';
    };
    ['qwHost', 'qwKey', 'qwJwt'].forEach((id) => {
      $(id).oninput = (e) => { state[id] = e.target.value; saveState(); };
    });
    $('fetchQWeatherBtn').onclick = async () => {
      const errBox = $('liveErrorBox');
      errBox.classList.add('hidden');
      $('fetchQWeatherBtn').textContent = '正在拉取和风天气...';
      try {
        const res = await fetchLiveQWeather();
        state.previewMode = false;
        state.liveWeather = res.weather;
        state.liveWeatherLabel = res.label;
        state.manualSelectedStarts = [];
        state.lastWeatherRefreshDate = todayKey();
        state.lastWeatherRefreshAt = Date.now();
        saveState();
        renderAll();
      } catch (err) {
        errBox.textContent = err.message || '请求失败，请检查地区与和风凭据';
        errBox.classList.remove('hidden');
      } finally {
        $('fetchQWeatherBtn').textContent = '使用和风天气拉取';
      }
    };

    // JSON Backup Export & Restore
    $('exportBackupBtn').onclick = () => {
      const stamp = dayKey(Date.now());
      downloadFile(JSON.stringify(buildBackupPayload(), null, 2), `campus_run_backup_${stamp}.json`, 'application/json;charset=utf-8');
    };
    $('importBackupInput').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (!parsed || typeof parsed !== 'object' || !('tolerance' in parsed || 'events' in parsed)) {
            throw new Error('无效的备份文件');
          }
          applySavedPayload(parsed);
          saveState();
          renderAll();
          if (state.lat !== null && state.lon !== null && !state.previewMode) {
            runOpenMeteoFetch(true, true);
          }
          alert(`已成功恢复备份（包含 ${state.events.length} 节课程与全部个人设置）！`);
        } catch (err) {
          alert('恢复备份失败：请确认选择的是本软件导出的 .json 文件。');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    };

    // Stats Tab, Deadline Modals, Poster Controls & Feedback Email Copy
    $('homeDeadlineActionBtn').onclick = () => {
      const st = computeDeadlineAndStats();
      if (st.level === 'doomed') showMourningModal(st);
      else if (st.level === 'danger' && st.slackRuns < 0) switchTab('prefs');
      else switchTab('stats');
    };
    $('reopenMourningBtn').onclick = () => showMourningModal(computeDeadlineAndStats());
    $('closeMourningBtn').onclick = () => $('mourningModal').classList.add('hidden');
    $('mourningModal').onclick = (e) => {
      if (e.target === $('mourningModal')) $('mourningModal').classList.add('hidden');
    };

    $('bfSet1Btn').onclick = () => applyBackfillCount(1);
    $('bfSet2Btn').onclick = () => applyBackfillCount(2);
    $('bfClearBtn').onclick = () => applyBackfillCount(0);
    $('bfCancelBtn').onclick = () => closeBackfillModal();
    $('backfillModal').onclick = (e) => {
      if (e.target === $('backfillModal')) closeBackfillModal();
    };

    $('viewHeatBtn').onclick = () => { state.statsView = 'heat'; renderStatsTab(); };
    $('viewCalBtn').onclick = () => { state.statsView = 'cal'; renderStatsTab(); };
    $('prevMonthBtn').onclick = () => {
      state.calMonth--;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderStatsTab();
    };
    $('nextMonthBtn').onclick = () => {
      state.calMonth++;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      renderStatsTab();
    };

    $('posterNameInput').oninput = (e) => {
      state.posterName = e.target.value;
      saveState();
      drawStatsPoster(computeDeadlineAndStats(), computeWeatherPrefStats());
    };
    $('posterQuoteInput').oninput = (e) => {
      state.posterQuote = e.target.value;
      saveState();
      drawStatsPoster(computeDeadlineAndStats(), computeWeatherPrefStats());
    };
    let quoteIdx = 0;
    $('randomQuoteBtn').onclick = () => {
      quoteIdx = (quoteIdx + 1) % POSTER_QUOTES.length;
      state.posterQuote = POSTER_QUOTES[quoteIdx];
      $('posterQuoteInput').value = state.posterQuote;
      saveState();
      drawStatsPoster(computeDeadlineAndStats(), computeWeatherPrefStats());
    };
    document.querySelectorAll('.poster-style-btn').forEach((btn) => {
      btn.onclick = () => {
        state.posterStyle = btn.dataset.style;
        saveState();
        renderStatsTab();
      };
    });
    $('downloadPosterBtn').onclick = () => {
      const canvas = $('posterCanvas');
      if (!canvas) return;
      const a = document.createElement('a');
      a.download = `校园跑战报_${todayKey()}.png`;
      a.href = canvas.toDataURL('image/png');
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 200);
    };

    $('copyEmailBtn').onclick = () => {
      const email = 'ki1487@qq.com';
      const done = () => {
        $('copyEmailBtn').textContent = '已复制';
        setTimeout(() => { $('copyEmailBtn').textContent = '复制邮箱'; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done).catch(() => {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) { /* ignore */ }
          ta.remove();
          done();
        });
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) { /* ignore */ }
        ta.remove();
        done();
      }
    };

    // 5-Tab Navigation
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });

    // Auto-load weather on boot only if no unexpired weather exists yet (otherwise show daily refresh reminder)
    if (state.lat !== null && state.lon !== null && !state.previewMode) {
      const hasFutureWeather = Array.isArray(state.liveWeather) && state.liveWeather.some((w) => w.timeMs + 3600000 > Date.now());
      if (!hasFutureWeather) {
        setTimeout(() => runOpenMeteoFetch(true, true), 0);
      }
    }

    // Automatically prune expired recommendation cards & roll over daily status every minute / on return
    const refreshTimeSensitiveUI = () => {
      pruneOldCheckInsAndSlots();
      renderAll();
    };
    setInterval(refreshTimeSensitiveUI, 60000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshTimeSensitiveUI();
    });
  }

  // ==================== Discreet Visitor Counter (UV Deduped) ====================
  function initVisitorCounter() {
    const lineEl = $('visitorCounterLine');
    if (!lineEl) return;
    const UV_KEY = 'crp_uv_visited_v1';
    const CACHE_KEY = 'crp_visit_cache_v1';

    const renderCounts = (uv, pv) => {
      if (!Number.isFinite(uv) || !Number.isFinite(pv) || (uv <= 0 && pv <= 0)) return;
      lineEl.textContent = `已有 ${uv} 位同学来过这里 · 累计访问 ${pv} 次`;
    };

    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Number.isFinite(cached.uv) && Number.isFinite(cached.pv)) {
        renderCounts(cached.uv, cached.pv);
      }
    } catch (_) { /* ignore */ }

    if (typeof location === 'undefined' || !/^https?:/.test(location.protocol)) {
      lineEl.textContent = '访客统计仅在线上访问时生效';
      return;
    }

    const canonicalUrl = `${location.origin}${location.pathname}`;
    let visited = false;
    try {
      if (localStorage.getItem(UV_KEY) === '1') visited = true;
    } catch (_) { /* ignore */ }
    if (!visited && typeof document.cookie === 'string') {
      visited = document.cookie.split('; ').some((c) => c === `${UV_KEY}=1`);
    }
    const isNewUv = !visited;
    if (isNewUv) {
      try { localStorage.setItem(UV_KEY, '1'); } catch (_) { /* ignore */ }
      try { document.cookie = `${UV_KEY}=1; path=/; max-age=31536000; samesite=lax`; } catch (_) { /* ignore */ }
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
    fetch('https://events.vercount.one/api/v2/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: canonicalUrl, isNewUv }),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (timer) clearTimeout(timer);
        const data = json && json.data ? json.data : json;
        const uv = Number(data && data.site_uv);
        const pv = Number(data && data.site_pv);
        if (Number.isFinite(uv) && Number.isFinite(pv) && (uv > 0 || pv > 0)) {
          renderCounts(uv, pv);
          try { localStorage.setItem(CACHE_KEY, JSON.stringify({ uv, pv, at: Date.now() })); } catch (_) { /* ignore */ }
        }
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        if (lineEl.textContent.includes('加载中')) {
          lineEl.textContent = '访客统计暂不可用';
        }
      });
  }

  // ==================== Boot ====================
  loadState();
  initUI();
  renderAll();
  initVisitorCounter();
})();
