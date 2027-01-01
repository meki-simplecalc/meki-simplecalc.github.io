(function (global) {
  'use strict';

    const STATS = [
      { id: 'atkFlat',      name: '공격력 +',              unit: '',  isFlat: true  },
      { id: 'mainStatFlat', name: '주스탯 +',              unit: '',  isFlat: true  },
      { id: 'mainStatPct',  name: '주스탯 %',             unit: '%', isFlat: false },
      { id: 'atkSpeed',     name: '공격 속도 %',          unit: '%', isFlat: false },
      { id: 'critRate',     name: '크리티컬 확률 %',       unit: '%', isFlat: false },
      { id: 'critDmg',      name: '크리티컬 데미지 %',    unit: '%', isFlat: false },
      { id: 'dmg',          name: '데미지 %',            unit: '%', isFlat: false },
      { id: 'dmgAmp',       name: '데미지 증폭 %',        unit: '%', isFlat: false },
      { id: 'basicDmg',     name: '기본 공격 데미지 %',   unit: '%', isFlat: false },
      { id: 'skillDmg',     name: '스킬 데미지 %',        unit: '%', isFlat: false },
      { id: 'defPen',       name: '방어관통력 %',         unit: '%', isFlat: false },
      { id: 'bossDmg',      name: '보스 몬스터 데미지 %', unit: '%', isFlat: false },
      { id: 'normalDmg',    name: '일반 몬스터 데미지 %', unit: '%', isFlat: false },
      { id: 'minDmg',       name: '최소 데미지 배율 %',   unit: '%', isFlat: false },
      { id: 'maxDmg',       name: '최대 데미지 배율 %',   unit: '%', isFlat: false },
      { id: 'skill4thLevel', name: '4차 스킬 레벨', unit: '', isFlat: true },
      { id: 'mainStatPerLevel', name: '1레벨당 주스탯 +', unit: '', isFlat: true, isUniquePotential: true, baseStat: 'mainStatFlat' },
      { id: 'mainStatPctPer4Levels', name: '4레벨당 주스탯 %', unit: '%', isFlat: false, isUniquePotential: true, baseStat: 'mainStatPct' },
      { id: 'allSkillLevel', name: '모든 스킬 레벨', unit: '', isFlat: true, isUniquePotential: true },
      { id: 'finalDmg',     name: '최종 데미지 %',        unit: '%', isFlat: false },
    ];

    const STAT_MAP = Object.fromEntries(STATS.map(s => [s.id, s]));

    const CURRENT_FIELD_META = {
      atkFlat:        { label: '현재 공격력 +',              unit: '',  isFlat: true,  placeholder: '' },
      mainStatFlat:   { label: '현재 주스탯 +',              unit: '',  isFlat: true,  placeholder: '' },
      mainStatPct:    { label: '현재 주스탯 %',             unit: '%', isFlat: false, placeholder: '' },
      atkSpeed:       { label: '현재 공격 속도 %',          unit: '%', isFlat: false, placeholder: '0 ~ 149.99' },
      critRate:       { label: '현재 크리티컬 확률 %',       unit: '%', isFlat: false, placeholder: '' },
      critDmg:        { label: '현재 크리티컬 데미지 %',    unit: '%', isFlat: false, placeholder: '' },
      dmg:            { label: '현재 데미지 %',            unit: '%', isFlat: false, placeholder: '' },
      dmgAmp:         { label: '현재 데미지 증폭 %',        unit: '%', isFlat: false, placeholder: '' },
      basicDmg:       { label: '현재 기본 공격 데미지 %',   unit: '%', isFlat: false, placeholder: '' },
      skillDmg:       { label: '현재 스킬 데미지 %',        unit: '%', isFlat: false, placeholder: '' },
      defPen:         { label: '현재 방어관통력 %',         unit: '%', isFlat: false, placeholder: '0 ~ 99.99' },
      monsterDefense: { label: '몬스터 방어력',             unit: '',  isFlat: true,  placeholder: '' },
      bossDmg:        { label: '현재 보스 몬스터 데미지 %', unit: '%', isFlat: false, placeholder: '' },
      normalDmg:      { label: '현재 일반 몬스터 데미지 %', unit: '%', isFlat: false, placeholder: '' },
      minDmg:         { label: '현재 최소 데미지 배율 %',   unit: '%', isFlat: false, placeholder: '' },
      maxDmg:         { label: '현재 최대 데미지 배율 %',   unit: '%', isFlat: false, placeholder: '' },
      skill4thLevel:  { label: '현재 4차 스킬 레벨', unit: '', isFlat: true, placeholder: '' },
      allSkillLevel:  { label: '현재 모든 스킬 레벨', unit: '', isFlat: true, placeholder: '' },
    };

    const REF_DISPLAY_NAMES = {
      dmg:          '데미지',
      critRate:     '크리티컬 확률',
      critDmg:      '크리티컬 데미지',
      bossDmg:      '보스 몬스터 데미지',
      normalDmg:    '일반 몬스터 데미지',
      dmgAmp:       '데미지 증폭',
      basicDmg:     '기본 공격 데미지',
      skillDmg:     '스킬 데미지',
      maxDmg:       '최대 데미지 배율',
      minDmg:       '최소 데미지 배율',
      atkFlat:      '공격력(+)',
      mainStatPct:  '주스탯(%)',
      mainStatFlat: '주스탯(+)',
      atkSpeed:     '공격 속도',
      defPen:       '방어관통력',
      finalDmg:     '최종 데미지',
      skill4thLevel: '4차 스킬 레벨',
      allSkillLevel: '모든 스킬 레벨',
    };

    const ASPD_APPROX_WEIGHT = 0.8;
    const MAIN_STAT_APPROX_WEIGHT = 0.975;
    const DEFAULT_INTERVAL_DELTAS = Object.freeze({
      atkFlat: 10000,
      mainStatFlat: 1000,
      mainStatPct: 10,
      atkSpeed: 10,
      critRate: 10,
      critDmg: 10,
      dmg: 10,
      dmgAmp: 10,
      basicDmg: 10,
      skillDmg: 10,
      defPen: 10,
      bossDmg: 10,
      normalDmg: 10,
      minDmg: 10,
      maxDmg: 10,
      finalDmg: 10,
      mainStatPerLevel: 1,
      mainStatPctPer4Levels: 1,
      skill4thLevel: 1,
      allSkillLevel: 1,
    });

    /**
     * 4차 스킬레벨(s4) / 모든 스킬레벨(m) 통합 DPS 배율 근사 모델 (M10)
     * - 구조: 구간 기울기 평활화 1D 곡선 + 레벨 희석 보정(alphaS, alphaM) + 단조 시너지 k(L)
     */
    const SKILL_LEVEL_MODEL_M10 = {
      s4X: [0, 25, 50, 75, 100, 135, 175, 225],
      s4Y: [1.0, 1.12007, 1.2369, 1.34669, 1.45262, 1.60251, 1.78171, 2.00785],
      slopeS: 0.004479,
      mX: [0, 15, 30, 50, 75, 105],
      mY: [1.0, 1.11508, 1.2361, 1.39931, 1.60965, 1.86807],
      slopeM: 0.008267,
      kLevels: [105, 110, 115, 120, 125, 130, 135],
      kValues: [0.0, 0.000539, 0.001172, 0.001905, 0.002737, 0.003575, 0.004512],
      alphaS: -0.043751,
      alphaM: -0.03636,
    };

    function eval1DLinear(xs, ys, slopeHi, x) {
      if (x <= xs[0]) return ys[0];
      const last = xs.length - 1;
      if (x >= xs[last]) return ys[last] + slopeHi * (x - xs[last]);
      for (let i = 0; i < last; i++) {
        if (x >= xs[i] && x <= xs[i + 1]) {
          const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
          return ys[i] + t * (ys[i + 1] - ys[i]);
        }
      }
      return ys[last];
    }

    function interpClamp(xs, ys, x) {
      if (x <= xs[0]) return { val: ys[0], clamped: x < xs[0] };
      const last = xs.length - 1;
      if (x >= xs[last]) return { val: ys[last], clamped: x > xs[last] };
      for (let i = 0; i < last; i++) {
        if (x >= xs[i] && x <= xs[i + 1]) {
          const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
          return { val: ys[i] + t * (ys[i + 1] - ys[i]), clamped: false };
        }
      }
      return { val: ys[last], clamped: true };
    }

    /**
     * (level, s4, m) 기준 정규화 배율 반환 (레벨 클램프: 105~135)
     */
    function getSkillLevelMultiplier(level, s4, m, model = SKILL_LEVEL_MODEL_M10) {
      const safeS4 = Math.max(0, s4);
      const safeM = Math.max(0, m);

      const minLv = model.kLevels[0];
      const maxLv = model.kLevels[model.kLevels.length - 1];
      const clampedLv = Math.min(Math.max(level, minLv), maxLv);
      const dL = (clampedLv - 120) / 10;

      const scaleS = 1 + model.alphaS * dL;
      const scaleM = 1 + model.alphaM * dL;

      const fSM = 1 + scaleS * (eval1DLinear(model.s4X, model.s4Y, model.slopeS, safeS4 + safeM) - 1);
      const fMS = 1 + scaleS * (eval1DLinear(model.s4X, model.s4Y, model.slopeS, safeM) - 1);
      const fM = 1 + scaleM * (eval1DLinear(model.mX, model.mY, model.slopeM, safeM) - 1);
      const { val: k, clamped: clampedLevel } = interpClamp(model.kLevels, model.kValues, level);

      return {
        mult: fSM + (fM - fMS) + k * safeM * (fSM - fMS),
        clampedLevel,
        extrapolatedSkill:
          safeS4 + safeM > model.s4X[model.s4X.length - 1] ||
          safeM > model.mX[model.mX.length - 1],
      };
    }

    /**
     * 현재 (level, s4, m)에서 (ds4, dm) 변화 시 DPS 변화율(%) 산출
     */
    function estimateSkillLevelDeltaPct(level, s4, m, ds4 = 0, dm = 0, model = SKILL_LEVEL_MODEL_M10) {
      if (![level, s4, m, ds4, dm].every(Number.isFinite)) {
        return { deltaPct: 0, ratio: 1, clampedLevel: false, extrapolatedSkill: false };
      }
      const curS4 = Math.max(0, s4);
      const curM = Math.max(0, m);
      const nxtS4 = Math.max(0, curS4 + ds4);
      const nxtM = Math.max(0, curM + dm);

      const base = getSkillLevelMultiplier(level, curS4, curM, model);
      const next = getSkillLevelMultiplier(level, nxtS4, nxtM, model);
      const ratio = base.mult > 0 ? next.mult / base.mult : 1;

      return {
        deltaPct: (ratio - 1) * 100,
        ratio,
        clampedLevel: base.clampedLevel || next.clampedLevel,
        extrapolatedSkill: base.extrapolatedSkill || next.extrapolatedSkill,
      };
    }

    const RELICS = [
      {
        id: 'hexNecklace',
        name: '육각 수정 목걸이',
        shortName: '육각 목걸이',
        img: './images/relics/hex_crystal_necklace.png',
        fallback: '💎',
        maxStar: 5,
        summaryFn: n => `뎀% 0~3스택 (×1 ~ ×${fmtNum(1 + 3 * (15 + 3 * n) / 100)})`,
      },
      {
        id: 'ancientBook',
        name: '고대의 책',
        shortName: '고대의 책',
        img: './images/relics/ancient_book.png',
        fallback: '📖',
        maxStar: 8,
        summaryFn: n => `크확→크뎀 +${fmtNum(30 + 6 * n)}%`,
      },
      {
        id: 'ringOfCycle',
        name: '순환의 고리',
        shortName: '순환의 고리',
        img: './images/relics/ring_of_cycle.png',
        fallback: '💍',
        maxStar: 8,
        summaryFn: n => `<100% 크확+${fmtNum(30 + 6 * n)}% · ≥100% 스뎀+${fmtNum(40 + 8 * n)}%·기공뎀`,
      },
      {
        id: 'bottleOfEmotion',
        name: '감정의 물병',
        shortName: '감정의 물병',
        img: './images/relics/bottle_of_emotion.png',
        fallback: '🧪',
        maxStar: 8,
        summaryFn: n => `공속>60% 3%당 최뎀 +${fmtNum(0.5 + 0.1 * n)}% (최대 ${fmtNum(10 + 2 * n)}%)`,
      },
      {
        id: 'helenaGloves',
        name: '헬레나의 오래된 장갑',
        shortName: '헬레나 장갑',
        img: './images/relics/helena_gloves.png',
        fallback: '🧤',
        maxStar: 5,
        summaryFn: n => `공속→최대뎀 +${fmtNum(25 + 5 * n)}%`,
      },
    ];

    const RELIC_MAP = Object.fromEntries(RELICS.map(r => [r.id, r]));

    function getDefaultRelicsState() {
      const obj = {};
      for (const r of RELICS) {
        obj[r.id] = { equipped: false, star: 0 };
      }
      return obj;
    }

    function getRelevantRelicIds(statIds, currentState) {
      const ids = new Set(statIds || []);
      const under100 = Boolean(currentState && currentState.critRateUnder100);
      const relevant = new Set();
      if (ids.has('atkSpeed')) {
        relevant.add('helenaGloves');
        relevant.add('bottleOfEmotion');
      }
      if (ids.has('critRate') || (ids.has('critDmg') && under100)) {
        relevant.add('ancientBook');
        relevant.add('ringOfCycle');
      }
      if (ids.has('basicDmg') || ids.has('skillDmg')) relevant.add('ringOfCycle');
      if (ids.has('dmg')) relevant.add('hexNecklace');
      return RELICS.map(relic => relic.id).filter(id => relevant.has(id));
    }

    function getHelenaRatio(star) {
      return (25 + 5 * star) / 100;
    }

    function getBookRatio(star) {
      return (30 + 6 * star) / 100;
    }

    function getBottlePerStack(star) {
      return 0.5 + 0.1 * star;
    }

    function getBottleStacks(aspd) {
      if (!Number.isFinite(aspd) || aspd < 60) return 0;
      return Math.min(20, Math.max(0, Math.floor((aspd - 60) / 3 + 1e-11)));
    }

    function getRingEffect(cr, star, equipped) {
      if (!equipped || !Number.isFinite(cr)) {
        return { crBonus: 0, skillBonus: 0, basicStacks: 0, basicBonus: 0 };
      }
      if (cr < 100) {
        return { crBonus: 30 + 6 * star, skillBonus: 0, basicStacks: 0, basicBonus: 0 };
      }
      const stacks = Math.min(10, Math.max(0, Math.floor((cr - 100) / 10 + 1e-11)));
      return {
        crBonus: 0,
        skillBonus: 40 + 8 * star,
        basicStacks: stacks,
        basicBonus: stacks * (6 + 1.2 * star),
      };
    }

    function getNecklaceMult(star, stack, equipped) {
      if (!equipped || !stack) return 1;
      return 1 + stack * ((15 + 3 * star) / 100);
    }

    /* =========================================================================
       2. 애플리케이션 상태 관리
    ========================================================================= */
    function parseNum(str) {
      if (str === null || str === undefined) return NaN;
      const cleaned = String(str).replace(/,/g, '').trim();
      if (cleaned === '' || cleaned === '-' || cleaned === '.') return NaN;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : NaN;
    }

    function isMissingCurrentResult(result) {
      return result.status === 'missing' || result.status === 'uncalculable';
    }

    function formatCommaInput(rawStr) {
      const cleaned = String(rawStr).replace(/[^0-9.]/g, '');
      if (!cleaned) return '';
      const parts = cleaned.split('.');
      const intPart = parts[0].replace(/^0+(?=\d)/, '');
      const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      if (parts.length > 1) {
        return formattedInt + '.' + parts[1];
      }
      return formattedInt;
    }

    function sanitizeDecimalInput(rawStr) {
      const cleaned = String(rawStr).replace(/[^0-9.]/g, '');
      const firstDot = cleaned.indexOf('.');
      if (firstDot === -1) return cleaned;
      return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
    }

    function fmtNum(val) {
      if (!Number.isFinite(val)) return '-';
      const abs = Math.abs(val);
      if (abs >= 1000 && Number.isInteger(Math.round(val * 100) / 100)) {
        return Math.round(val).toLocaleString('ko-KR');
      }
      const rounded = Math.round(val * 10000) / 10000;
      return rounded.toLocaleString('ko-KR', { maximumFractionDigits: 4 });
    }

    function formatPercent(val, showPlus = true) {
      if (!Number.isFinite(val)) return '-';
      if (Math.abs(val) < 1e-12) return '0.00%';
      const sign = val > 0 ? (showPlus ? '+' : '') : '-';
      const abs = Math.abs(val);

      if (abs >= 0.005) {
        return sign + abs.toFixed(2) + '%';
      }
      const exp = Math.floor(Math.log10(abs));
      const decimals = Math.min(8, Math.max(2, -exp));
      return sign + abs.toFixed(decimals) + '%';
    }

    function formatRefValue(val) {
      if (!Number.isFinite(val)) return '-';
      const abs = Math.abs(val);
      if (abs === 0) return '0';
      if (abs < 0.01) {
        const exp = Math.floor(Math.log10(abs));
        const decimals = Math.min(8, Math.max(2, -exp));
        return val.toFixed(decimals);
      }
      const rounded = Math.round(val * 100) / 100;
      return rounded.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
    }

    function formatStatWithVal(statId, valNum) {
      const label = REF_DISPLAY_NAMES[statId] || (STAT_MAP[statId] ? STAT_MAP[statId].name : '');
      const unit = STAT_MAP[statId] ? STAT_MAP[statId].unit : '';
      return `${label} ${formatRefValue(valNum)}${unit}`;
    }

    function formatPercentRange(r0, r3, showPlus = true) {
      if (Math.abs(r0 - r3) < 1e-9) return formatPercent(r0, showPlus);
      return `${formatPercent(r0, showPlus)} ~ ${formatPercent(r3, showPlus)}`;
    }

    function formatValueRange(v0, v3, unit = '') {
      if (Math.abs(v0 - v3) < 1e-9) return `${formatRefValue(v0)}${unit}`;
      const lo = Math.min(v0, v3);
      const hi = Math.max(v0, v3);
      return `${formatRefValue(lo)}${unit} ~ ${formatRefValue(hi)}${unit}`;
    }

    /* =========================================================================
       4. 필수 현재 스탯 자동 인식 (유물 연동 필드 포함)
    ========================================================================= */
    function calculateScenario(removedRows, addedRows, currentState, mode = 'default', options = {}) {
      const necklaceStack = options.necklaceStack || 0;
      let totalMult = 1;
      const steps = [];
      const notices = [];
      const appliedRelicSet = new Set();
      const validRemoved = [];
      const validAdded = [];

      for (const r of removedRows) {
        if (!r || !r.statId || !STAT_MAP[r.statId]) continue;
        const v = parseNum(r.value);
        if (!Number.isNaN(v)) {
          if (v < 0) return { status: 'error', message: `${STAT_MAP[r.statId].name} 수치는 0 이상이어야 합니다.` };
          validRemoved.push({ statId: r.statId, val: v });
        }
      }

      for (const r of addedRows) {
        if (!r || !r.statId || !STAT_MAP[r.statId]) continue;
        const v = parseNum(r.value);
        if (!Number.isNaN(v)) {
          if (v < 0) return { status: 'error', message: `${STAT_MAP[r.statId].name} 수치는 0 이상이어야 합니다.` };
          validAdded.push({ statId: r.statId, val: v });
        }
      }

      if (validRemoved.length === 0 && validAdded.length === 0) {
        return { status: 'uncalculable', message: '현재 스탯 또는 계산 대상을 입력해 주세요.' };
      }

      const skillLevelSelected = [...validRemoved, ...validAdded].some(row =>
        row.statId === 'skill4thLevel' || row.statId === 'allSkillLevel'
      );
      const characterLevel = parseNum(currentState.charLevel);
      if (skillLevelSelected && Number.isInteger(characterLevel) && (characterLevel < 100 || characterLevel > 140)) {
        return { status: 'error', message: '현재 레벨에서는 4스렙, 모스렙 계산이 지원되지 않습니다.' };
      }

      const uniqueRows = [...validRemoved, ...validAdded].filter(row => Boolean(STAT_MAP[row.statId].baseStat));
      if (uniqueRows.length) {
        const level = Number(currentState.charLevel);
        if (!Number.isInteger(level) || level <= 0 ||
            (uniqueRows.some(row => row.statId === 'mainStatPctPer4Levels') && level < 4)) {
          return { status: 'uncalculable', missing: ['캐릭터 레벨'], message: '캐릭터 레벨을 확인해 주세요.' };
        }
        for (const row of uniqueRows) {
          row.val *= row.statId === 'mainStatPerLevel' ? level : Math.floor(level / 4);
          row.statId = STAT_MAP[row.statId].baseStat;
        }
      }

      const cur = currentState.stats;
      const rel = currentState.relics || getDefaultRelicsState();
      const missingFields = [];

      function requireCur(key) {
        const v = parseNum(cur[key]);
        if (Number.isNaN(v)) {
          missingFields.push(CURRENT_FIELD_META[key].label);
          return NaN;
        }
        return v;
      }

      function netDelta(statId) {
        let sum = 0;
        for (const r of validAdded) if (r.statId === statId) sum += r.val;
        for (const r of validRemoved) if (r.statId === statId) sum -= r.val;
        return sum;
      }

      function hasStat(statId) {
        return validAdded.some(r => r.statId === statId) || validRemoved.some(r => r.statId === statId);
      }

      if (hasStat('skill4thLevel') || hasStat('allSkillLevel')) {
        const level = parseNum(currentState.charLevel);
        if (!Number.isInteger(level)) missingFields.push('캐릭터 레벨');
        else if (level < 100 || level > 140) {
          return { status: 'error', message: '현재 레벨에서는 4스렙, 모스렙 계산이 지원되지 않습니다.' };
        }
        const currS4 = requireCur('skill4thLevel');
        const currM = requireCur('allSkillLevel');
        const ds4 = netDelta('skill4thLevel');
        const dm = netDelta('allSkillLevel');
        if ((Number.isFinite(currS4) && (currS4 < 0 || currS4 + ds4 < 0)) ||
            (Number.isFinite(currM) && (currM < 0 || currM + dm < 0))) {
          return { status: 'error', message: '현재 또는 변경 후 스킬 레벨은 0 이상이어야 합니다.' };
        }
        if (Number.isInteger(level) && Number.isFinite(currS4) && Number.isFinite(currM)) {
          const result = estimateSkillLevelDeltaPct(level, currS4, currM, ds4, dm);
          totalMult *= result.ratio;
          steps.push(`스킬 레벨 M10 근사 (Lv.${level}, 4차 ${fmtNum(currS4)} → ${fmtNum(currS4 + ds4)}, 전체 ${fmtNum(currM)} → ${fmtNum(currM + dm)}): ×${result.ratio.toFixed(5)} (${formatPercent(result.deltaPct)})`);
          if (result.clampedLevel || result.extrapolatedSkill) {
            notices.push('※ Lv.105~135 범위 외 레벨 또는 스킬 레벨이 매우 높은 구간은 근사 정확도가 떨어질 수 있습니다.');
          }
        }
      }

      // 1) 일반 합연산 % 스탯 (데미지 % + 육각 수정 목걸이 / 데미지 증폭 %)
      if (hasStat('dmg')) {
        const delta = netDelta('dmg');
        const curr = requireCur('dmg');
        if (!Number.isNaN(curr)) {
          const neckEq = rel.hexNecklace.equipped;
          const neckStar = rel.hexNecklace.star;
          const neckMult = getNecklaceMult(neckStar, necklaceStack, neckEq);
          const beforeDmg = 100 + neckMult * curr;
          const afterDmg = 100 + neckMult * (curr + delta);
          if (beforeDmg <= 0) {
            return { status: 'error', message: `${CURRENT_FIELD_META.dmg.label} 값이 올바르지 않습니다.` };
          }
          if (afterDmg <= 0) {
            return { status: 'error', message: '데미지 % 제거 후 수치가 -100% 이하가 되어 계산할 수 없습니다.' };
          }
          const mult = afterDmg / beforeDmg;
          totalMult *= mult;
          if (neckEq) {
            appliedRelicSet.add('hexNecklace');
            steps.push(`데미지 % [육각 수정 목걸이 ⭐${neckStar} · ${necklaceStack}스택(×${fmtNum(neckMult)})]: (100 + ${fmtNum(neckMult)} × (${fmtNum(curr)} ${delta >= 0 ? '+' : '-'} ${fmtNum(Math.abs(delta))})) ÷ (100 + ${fmtNum(neckMult)} × ${fmtNum(curr)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          } else {
            steps.push(`데미지 %: (100 + ${fmtNum(curr)} ${delta >= 0 ? '+' : '-'} ${fmtNum(Math.abs(delta))}) ÷ (100 + ${fmtNum(curr)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          }
        }
      }

      if (hasStat('dmgAmp')) {
        const delta = netDelta('dmgAmp');
        const curr = requireCur('dmgAmp');
        if (!Number.isNaN(curr)) {
          if (100 + curr <= 0) {
            return { status: 'error', message: `${CURRENT_FIELD_META.dmgAmp.label} 값이 올바르지 않습니다.` };
          }
          if (100 + curr + delta <= 0) {
            return { status: 'error', message: '데미지 증폭 % 제거 후 수치가 -100% 이하가 되어 계산할 수 없습니다.' };
          }
          const mult = (100 + curr + delta) / (100 + curr);
          totalMult *= mult;
          steps.push(`데미지 증폭 %: (100 + ${fmtNum(curr)} ${delta >= 0 ? '+' : '-'} ${fmtNum(Math.abs(delta))}) ÷ (100 + ${fmtNum(curr)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      // 2) 공격 속도 % (상한 150%) + 감정의 물병 + 헬레나의 오래된 장갑 연동
      let deltaMaxFromGloves = 0;
      const asAdded = validAdded.filter(r => r.statId === 'atkSpeed');
      const asRemoved = validRemoved.filter(r => r.statId === 'atkSpeed');
      if (asAdded.length > 0 || asRemoved.length > 0) {
        const currAspd = requireCur('atkSpeed');
        if (!Number.isNaN(currAspd)) {
          if (currAspd < 0 || currAspd >= 150) {
            return { status: 'error', message: '현재 공격 속도 %는 0 이상 150 미만이어야 합니다.' };
          }

          let rem = 150 - currAspd;
          for (const r of asRemoved) {
            if (r.val >= 150) return { status: 'error', message: '공격 속도 % 수치는 150 미만이어야 합니다.' };
            rem = rem / (1 - r.val / 150);
            if (rem > 150.0001) {
              return { status: 'error', message: '제거하려는 공격 속도가 현재 보유 수치보다 큽니다.' };
            }
          }
          for (const r of asAdded) {
            if (r.val >= 150) return { status: 'error', message: '공격 속도 % 수치는 150 미만이어야 합니다.' };
            rem = rem * (1 - r.val / 150);
          }

          const newAspd = Math.min(150, Math.max(0, 150 - rem));
          const deltaAspd = newAspd - currAspd;
          const rawMult = (100 + newAspd) / (100 + currAspd);
          const mult = 1 + (rawMult - 1) * ASPD_APPROX_WEIGHT;
          totalMult *= mult;
          steps.push(`공격 속도 % (공격속도 근사 가중치 ×${ASPD_APPROX_WEIGHT}): ${fmtNum(currAspd)}% → ${fmtNum(newAspd)}%, 1 + ((100 + ${fmtNum(newAspd)}) ÷ (100 + ${fmtNum(currAspd)}) - 1) × ${ASPD_APPROX_WEIGHT} = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);

          // 감정의 물병: 60% 초과 공속 3%마다 최종 데미지 +(0.5+0.1n)% (최대 20스택, 공속 120% 상한)
          if (rel.bottleOfEmotion.equipped) {
            const bStar = rel.bottleOfEmotion.star;
            const perStack = getBottlePerStack(bStar);
            const k0 = getBottleStacks(currAspd);
            const k1 = getBottleStacks(newAspd);
            if (k0 !== k1) {
              appliedRelicSet.add('bottleOfEmotion');
              const fd0 = k0 * perStack;
              const fd1 = k1 * perStack;
              const bMult = (100 + fd1) / (100 + fd0);
              totalMult *= bMult;
              steps.push(`유물 [감정의 물병 ⭐${bStar}]: 공속 ${fmtNum(currAspd)}%(${k0}스택, +${fmtNum(fd0)}%) → ${fmtNum(newAspd)}%(${k1}스택, +${fmtNum(fd1)}%), 최종 데미지 (100 + ${fmtNum(fd1)}) ÷ (100 + ${fmtNum(fd0)}) = ×${bMult.toFixed(5)} (${formatPercent((bMult - 1) * 100)})`);
            } else {
              steps.push(`유물 [감정의 물병 ⭐${bStar}]: ${k0}스택(+${fmtNum(k0 * perStack)}%) 유지 (변동 없음)`);
            }
          }

          // 헬레나의 오래된 장갑: 실제 공속 변화량의 (25+5n)%만큼 최대 데미지 배율 연동
          if (rel.helenaGloves.equipped) {
            const gStar = rel.helenaGloves.star;
            deltaMaxFromGloves = deltaAspd * getHelenaRatio(gStar);
            if (Math.abs(deltaMaxFromGloves) > 1e-12) {
              appliedRelicSet.add('helenaGloves');
            }
          }
        }
      }

      // 3) 크리티컬 확률 % / 크리티컬 데미지 % + 고대의 책 + 순환의 고리 통합 계산
      const hasCR = hasStat('critRate');
      const hasCD = hasStat('critDmg');
      const bookEq = rel.ancientBook.equipped;
      const bookStar = rel.ancientBook.star;
      const bookRatio = bookEq ? getBookRatio(bookStar) : 0;
      const ringEq = rel.ringOfCycle.equipped;
      const ringStar = rel.ringOfCycle.star;

      const needCRForCrit = hasCR || (hasCD && Boolean(currentState.critRateUnder100));
      const needCRForRing = ringEq && (hasStat('basicDmg') || hasStat('skillDmg'));
      const needCR = needCRForCrit || needCRForRing;

      let currCR = NaN;
      let nextCR = NaN;
      let ring0 = { crBonus: 0, skillBonus: 0, basicStacks: 0, basicBonus: 0 };
      let ring1 = { crBonus: 0, skillBonus: 0, basicStacks: 0, basicBonus: 0 };

      if (needCR) {
        currCR = requireCur('critRate');
        if (!Number.isNaN(currCR)) {
          if (currCR < 0) {
            return { status: 'error', message: '현재 크리티컬 확률 %는 0 이상이어야 합니다.' };
          }
          const deltaCR = hasCR ? netDelta('critRate') : 0;
          nextCR = currCR + deltaCR;
          if (nextCR < 0) {
            return { status: 'error', message: '변경 후 크리티컬 확률 %가 0 미만입니다.' };
          }
          ring0 = getRingEffect(currCR, ringStar, ringEq);
          ring1 = getRingEffect(nextCR, ringStar, ringEq);
        }
      }

      if (hasCR || hasCD) {
        const deltaCR = hasCR ? netDelta('critRate') : 0;
        const deltaCD = hasCD ? netDelta('critDmg') : 0;
        const currCD = requireCur('critDmg');

        if (!needCR) {
          // 크확 100% 이상 전제 (순환의 고리 크확 버프 미적용 구간)
          if (!Number.isNaN(currCD)) {
            if (100 + currCD <= 0) {
              return { status: 'error', message: `${CURRENT_FIELD_META.critDmg.label} 값이 올바르지 않습니다.` };
            }
            if (100 + currCD + deltaCD <= 0) {
              return { status: 'error', message: '크리티컬 데미지 % 제거 후 수치가 -100% 이하가 되어 계산할 수 없습니다.' };
            }
            const mult = (100 + currCD + deltaCD) / (100 + currCD);
            totalMult *= mult;
            steps.push(`크리티컬 데미지 % (크확 100% 전제): (100 + ${fmtNum(currCD)} ${deltaCD >= 0 ? '+' : '-'} ${fmtNum(Math.abs(deltaCD))}) ÷ (100 + ${fmtNum(currCD)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          }
        } else if (!Number.isNaN(currCR) && !Number.isNaN(currCD)) {
          const combatCR0 = currCR + ring0.crBonus;
          const combatCR1 = nextCR + ring1.crBonus;
          const p0 = Math.min(100, Math.max(0, combatCR0)) / 100;
          const p1 = Math.min(100, Math.max(0, combatCR1)) / 100;

          // 고대의 책: 프리셋 크뎀에는 이미 프리셋 크확(currCR) 분이 반영됨.
          // 전투 중 순환의 고리 크확 보너스 및 크확 변동분은 (combatCR - currCR) × bookRatio 로 정확히 연동
          const bookBonus0 = bookEq ? ring0.crBonus * bookRatio : 0;
          const bookDeltaFromPreset = bookEq ? (combatCR1 - currCR) * bookRatio : 0;
          const combatCD0 = currCD + bookBonus0;
          const combatCD1 = currCD + deltaCD + bookDeltaFromPreset;
          const bookNetDelta = combatCD1 - combatCD0 - deltaCD;

          const beforeExp = 100 + p0 * combatCD0;
          const afterExp = 100 + p1 * combatCD1;

          if (beforeExp <= 0 || afterExp <= 0) {
            return { status: 'error', message: '크리티컬 데미지 % 수치가 올바르지 않습니다.' };
          }

          if (hasCR) {
            if (ringEq && currCR < 100 && nextCR >= 100) {
              notices.push(`순환의 고리 ⭐${ringStar} 경계 전환: 프리셋 크확 ${fmtNum(currCR)}% → ${fmtNum(nextCR)}%로 100% 이상에 도달하여 전투 중 [크확 +${fmtNum(ring0.crBonus)}%]가 해제되고 [스킬 데미지 +${fmtNum(ring1.skillBonus)}%${ring1.basicBonus > 0 ? ` · 기공뎀 +${fmtNum(ring1.basicBonus)}%` : ''}]로 전환됩니다.${bookEq ? ' (고대의 책 크뎀도 전투 크확 변화에 맞춰 연동 반영)' : ''}`);
            } else if (ringEq && currCR >= 100 && nextCR < 100) {
              notices.push(`순환의 고리 ⭐${ringStar} 경계 전환: 프리셋 크확 ${fmtNum(currCR)}% → ${fmtNum(nextCR)}%로 100% 미만이 되어 [스킬 데미지 +${fmtNum(ring0.skillBonus)}%${ring0.basicBonus > 0 ? ` · 기공뎀 +${fmtNum(ring0.basicBonus)}%` : ''}]가 해제되고 [크확 +${fmtNum(ring1.crBonus)}%]로 전환됩니다.${bookEq ? ' (고대의 책 크뎀도 전투 크확 변화에 맞춰 연동 반영)' : ''}`);
            } else if (!bookEq && !ringEq) {
              if (currCR >= 100 && deltaCR > 0) {
                notices.push(`현재 크리티컬 확률(${fmtNum(currCR)}%)이 이미 100% 이상이어서 추가 크리티컬 확률의 DPS 효율은 0.00%입니다.`);
              } else if (currCR < 100 && nextCR > 100) {
                notices.push(`변경 후 크리티컬 확률(${fmtNum(nextCR)}%)이 100%를 초과하여(초과분 ${fmtNum(nextCR - 100)}%) 100%까지만 반영되었습니다.`);
              } else if (currCR >= 100 && deltaCR < 0 && nextCR >= 100) {
                notices.push(`변경 후에도 크리티컬 확률(${fmtNum(nextCR)}%)이 100% 이상으로 유지되어 크리티컬 확률 감소에 따른 DPS 손실이 없습니다.`);
              } else if (currCR > 100 && deltaCR < 0 && nextCR < 100) {
                notices.push(`현재 크리티컬 확률(${fmtNum(currCR)}%)의 100% 초과분(${fmtNum(currCR - 100)}%)을 제외한 100% → ${fmtNum(nextCR)}% 구간만 DPS 감소에 반영되었습니다.`);
              }
            } else if (combatCR0 >= 100 && combatCR1 >= 100) {
              const activeNames = [];
              if (bookEq) activeNames.push(`고대의 책 ⭐${bookStar}(크뎀 연동)`);
              if (ringEq) activeNames.push(`순환의 고리 ⭐${ringStar}`);
              notices.push(`전투 크리티컬 확률이 이미 100% 상한에 도달한 구간이며, ${activeNames.join(' · ')} 연동 효과만 반영되었습니다.`);
            }
          } else if (hasCD && p0 === 0) {
            notices.push('현재 전투 크리티컬 확률이 0%여서 크리티컬 데미지 변동의 DPS 효율은 0.00%입니다.');
          }

          const mult = afterExp / beforeExp;
          totalMult *= mult;

          const relicTags = [];
          if (ringEq && (ring0.crBonus > 0 || ring1.crBonus > 0)) {
            appliedRelicSet.add('ringOfCycle');
            relicTags.push(`순환의 고리 ⭐${ringStar} 전투 크확 ${fmtNum(combatCR0)}%→${fmtNum(combatCR1)}%`);
          }
          if (bookEq && (Math.abs(bookNetDelta) > 1e-9 || bookBonus0 > 0)) {
            appliedRelicSet.add('ancientBook');
            relicTags.push(`고대의 책 ⭐${bookStar} 크뎀 ${bookNetDelta >= 0 ? '+' : '-'}${fmtNum(Math.abs(bookNetDelta))}% 연동`);
          }
          const tagStr = relicTags.length > 0 ? ` [${relicTags.join(' · ')}]` : '';
          steps.push(`크리티컬${tagStr} (적용 확률 ${fmtNum(p0 * 100)}%→${fmtNum(p1 * 100)}%, 전투 크뎀 ${fmtNum(combatCD0)}%→${fmtNum(combatCD1)}%): (100 + ${p1.toFixed(4)} × ${fmtNum(combatCD1)}) ÷ (100 + ${p0.toFixed(4)} × ${fmtNum(combatCD0)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      // 4) 보스 / 일반 몬스터 데미지 %
      if (hasStat('bossDmg') && mode !== 'normal') {
        const delta = netDelta('bossDmg');
        const curr = requireCur('bossDmg');
        if (!Number.isNaN(curr)) {
          if (100 + curr <= 0 || 100 + curr + delta <= 0) {
            return { status: 'error', message: '보스 몬스터 데미지 % 수치가 올바르지 않습니다.' };
          }
          const mult = (100 + curr + delta) / (100 + curr);
          totalMult *= mult;
          steps.push(`보스 몬스터 데미지 %: (100 + ${fmtNum(curr)} ${delta >= 0 ? '+' : '-'} ${fmtNum(Math.abs(delta))}) ÷ (100 + ${fmtNum(curr)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      if (hasStat('normalDmg') && mode !== 'boss') {
        const delta = netDelta('normalDmg');
        const curr = requireCur('normalDmg');
        if (!Number.isNaN(curr)) {
          if (100 + curr <= 0 || 100 + curr + delta <= 0) {
            return { status: 'error', message: '일반 몬스터 데미지 % 수치가 올바르지 않습니다.' };
          }
          const mult = (100 + curr + delta) / (100 + curr);
          totalMult *= mult;
          steps.push(`일반 몬스터 데미지 %: (100 + ${fmtNum(curr)} ${delta >= 0 ? '+' : '-'} ${fmtNum(Math.abs(delta))}) ÷ (100 + ${fmtNum(curr)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      // 5) 최소 / 최대 데미지 배율 % (최소 > 최대 시 최대 배율 고정 + 헬레나의 오래된 장갑 연동)
      const hasGlovesLink = Math.abs(deltaMaxFromGloves) > 1e-12;
      if (hasStat('minDmg') || hasStat('maxDmg') || hasGlovesLink) {
        const netMin = netDelta('minDmg');
        const netMaxDirect = netDelta('maxDmg');
        const netMax = netMaxDirect + deltaMaxFromGloves;
        const currMin = requireCur('minDmg');
        const currMax = requireCur('maxDmg');
        if (!Number.isNaN(currMin) && !Number.isNaN(currMax)) {
          const nextMin = currMin + netMin;
          const nextMax = currMax + netMax;
          if (currMax <= 0) return { status: 'error', message: '현재 최대 데미지 배율 %는 0보다 커야 합니다.' };
          if (nextMax <= 0) return { status: 'error', message: '변경 후 최대 데미지 배율 %가 0 이하입니다.' };
          if (nextMin < 0) return { status: 'error', message: '변경 후 최소 데미지 배율 %가 0 미만입니다.' };

          const before = Math.min(currMin + currMax, 2 * currMax);
          const after = Math.min(nextMin + nextMax, 2 * nextMax);
          if (before <= 0) return { status: 'error', message: '현재 최소/최대 데미지 배율 유효 합은 0보다 커야 합니다.' };
          if (after <= 0) return { status: 'error', message: '변경 후 최소/최대 데미지 배율 유효 합이 0 이하입니다.' };

          if (currMin > currMax && nextMin <= nextMax) {
            const detailMsg = nextMax > currMax
              ? '최대 배율이 최소 배율을 따라잡기 전까지는 2배 효율로, 넘어선 구간부터는 일반 평균 효율로 반영됩니다.'
              : `기존 초과분(${fmtNum(currMin - currMax)}%)까지는 감소 손실이 0%이며, 그 이후 감소분만 반영됩니다.`;
            notices.push(`현재는 최소 배율(${fmtNum(currMin)}%)이 최대 배율(${fmtNum(currMax)}%)을 ${fmtNum(currMin - currMax)}% 초과해 최대 배율로 고정 적용 중이나, 변경 후(최소 ${fmtNum(nextMin)}% · 최대 ${fmtNum(nextMax)}%) 정상 평균 배율로 전환됩니다. (${detailMsg})`);
          } else if (currMin > currMax && nextMin > nextMax) {
            notices.push(`현재(${fmtNum(currMin)}% > ${fmtNum(currMax)}%)와 변경 후(${fmtNum(nextMin)}% > ${fmtNum(nextMax)}%) 모두 최소 데미지 배율이 최대 데미지 배율을 초과하여 항상 최대 배율로 고정 적용됩니다. (초과분만큼 손해 · 최소 배율 추가 효율 0%)`);
          } else if (nextMin > nextMax) {
            notices.push(`변경 후 최소 데미지 배율(${fmtNum(nextMin)}%)이 최대 데미지 배율(${fmtNum(nextMax)}%)을 ${fmtNum(nextMin - nextMax)}% 초과하여 항상 최대 배율로 고정 적용됩니다. (초과분만큼 손해)`);
          }

          const mult = after / before;
          totalMult *= mult;
          const glovesTag = hasGlovesLink
            ? ` [헬레나의 오래된 장갑 ⭐${rel.helenaGloves.star} 연동 최대배율 ${deltaMaxFromGloves >= 0 ? '+' : '-'}${fmtNum(Math.abs(deltaMaxFromGloves))}%]`
            : '';
          if (currMin > currMax || nextMin > nextMax) {
            steps.push(`최소/최대 데미지 배율 %${glovesTag} (최소>최대 고정 적용): min(${fmtNum(nextMin)}+${fmtNum(nextMax)}, 2×${fmtNum(nextMax)}) ÷ min(${fmtNum(currMin)}+${fmtNum(currMax)}, 2×${fmtNum(currMax)}) = ${fmtNum(after)} ÷ ${fmtNum(before)} = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          } else {
            steps.push(`최소/최대 데미지 배율 %${glovesTag}: (${fmtNum(nextMin)} + ${fmtNum(nextMax)}) ÷ (${fmtNum(currMin)} + ${fmtNum(currMax)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          }
        }
      }

      // 6) 기본 공격 / 스킬 데미지 % (+ 순환의 고리 전투 중 버프 연동)
      const ringBasicChanged = Math.abs(ring1.basicBonus - ring0.basicBonus) > 1e-12;
      const ringSkillChanged = Math.abs(ring1.skillBonus - ring0.skillBonus) > 1e-12;
      const needBasic = hasStat('basicDmg') || ringBasicChanged;
      const needSkill = hasStat('skillDmg') || ringSkillChanged;

      if (needBasic || needSkill) {
        const netBasic = netDelta('basicDmg');
        const netSkill = netDelta('skillDmg');
        const currBasic = needBasic ? requireCur('basicDmg') : 0;
        const currSkill = needSkill ? requireCur('skillDmg') : 0;
        const bRatio = parseNum(currentState.basicRatio);

        if (Number.isNaN(bRatio) || bRatio < 0 || bRatio > 100) {
          missingFields.push('기본 공격 : 스킬 딜 비중');
        } else if (!Number.isNaN(currBasic) && !Number.isNaN(currSkill) && (!needCR || !Number.isNaN(currCR))) {
          const wBasic = bRatio / 100;
          const wSkill = 1 - wBasic;
          let mBasic = 1;
          let mSkill = 1;

          if (needBasic) {
            const baseB = currBasic + ring0.basicBonus;
            const afterB = currBasic + netBasic + ring1.basicBonus;
            if (100 + baseB <= 0 || 100 + afterB <= 0) {
              return { status: 'error', message: '기본 공격 데미지 % 수치가 올바르지 않습니다.' };
            }
            mBasic = (100 + afterB) / (100 + baseB);
          }
          if (needSkill) {
            const baseS = currSkill + ring0.skillBonus;
            const afterS = currSkill + netSkill + ring1.skillBonus;
            if (100 + baseS <= 0 || 100 + afterS <= 0) {
              return { status: 'error', message: '스킬 데미지 % 수치가 올바르지 않습니다.' };
            }
            mSkill = (100 + afterS) / (100 + baseS);
          }

          const mult = wBasic * mBasic + wSkill * mSkill;
          totalMult *= mult;

          const ringDetailParts = [];
          if (ringEq && (ring0.skillBonus > 0 || ring1.skillBonus > 0) && needSkill) {
            appliedRelicSet.add('ringOfCycle');
            ringDetailParts.push(`스뎀 +${fmtNum(ring0.skillBonus)}%→+${fmtNum(ring1.skillBonus)}%`);
          }
          if (ringEq && (ring0.basicBonus > 0 || ring1.basicBonus > 0) && needBasic) {
            appliedRelicSet.add('ringOfCycle');
            ringDetailParts.push(`기공뎀 ${ring0.basicStacks}스택(+${fmtNum(ring0.basicBonus)}%)→${ring1.basicStacks}스택(+${fmtNum(ring1.basicBonus)}%)`);
          }
          const ringTag = ringDetailParts.length > 0 ? ` [순환의 고리 ⭐${ringStar}: ${ringDetailParts.join(' · ')}]` : '';
          steps.push(`기본 공격/스킬 데미지 %${ringTag} (비중 ${fmtNum(bRatio)}%:${fmtNum(100 - bRatio)}%): (${wBasic.toFixed(2)} × ${mBasic.toFixed(5)}) + (${wSkill.toFixed(2)} × ${mSkill.toFixed(5)}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      // 7) 공격력 + / 주스탯 + / 주스탯 %
      const hasAtk = hasStat('atkFlat');
      const hasMainFlat = hasStat('mainStatFlat');
      const hasMainPct = hasStat('mainStatPct');

      if (hasAtk || hasMainFlat || hasMainPct) {
        const netAtkPlus = netDelta('atkFlat');
        const netStatPlus = netDelta('mainStatFlat');
        const netStatPct = netDelta('mainStatPct');

        if (!hasMainFlat && !hasMainPct) {
          const currAtkPlus = requireCur('atkFlat');
          if (!Number.isNaN(currAtkPlus)) {
            if (currAtkPlus <= 0) return { status: 'error', message: '현재 공격력 +는 0보다 커야 합니다.' };
            const atk1 = currAtkPlus + netAtkPlus;
            if (atk1 <= 0) return { status: 'error', message: '변경 후 공격력 +가 0 이하입니다.' };
            const mult = atk1 / currAtkPlus;
            totalMult *= mult;
            steps.push(`공격력 +: ${fmtNum(atk1)} ÷ ${fmtNum(currAtkPlus)} = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
          }
        } else {
          const currAtkPlus = requireCur('atkFlat');
          const currStatPlus = requireCur('mainStatFlat');
          const currStatPct = requireCur('mainStatPct');
          if (!Number.isNaN(currAtkPlus) && !Number.isNaN(currStatPlus) && !Number.isNaN(currStatPct)) {
            if (currAtkPlus <= 0) return { status: 'error', message: '현재 공격력 +는 0보다 커야 합니다.' };
            if (currStatPlus < 0) return { status: 'error', message: '현재 주스탯 +는 0 이상이어야 합니다.' };
            const nextStatPlus = currStatPlus + netStatPlus;
            const nextStatPct = currStatPct + netStatPct;
            if (nextStatPlus < 0) return { status: 'error', message: '변경 후 주스탯 +가 0 미만입니다.' };

            const S0 = currStatPlus * (1 + currStatPct / 100);
            const S1 = nextStatPlus * (1 + nextStatPct / 100);
            const AtkAfterAtk = currAtkPlus + netAtkPlus;
            const Atk1 = AtkAfterAtk + (S1 - S0);

            if (10000 + S0 <= 0 || 10000 + S1 <= 0) return { status: 'error', message: '주스탯 계산 값이 올바르지 않습니다.' };
            if (Atk1 <= 0) return { status: 'error', message: '변경 후 공격력이 0 이하입니다.' };

            if (Math.abs(netAtkPlus) <= 1e-12) {
              const rawMult = ((10000 + S1) * Atk1) / ((10000 + S0) * currAtkPlus);
              const mult = 1 + (rawMult - 1) * MAIN_STAT_APPROX_WEIGHT;
              totalMult *= mult;
              steps.push(`주스탯/공격력 연동 (주스탯 근사 가중치 ×${MAIN_STAT_APPROX_WEIGHT}): 1 + (((10,000 + ${fmtNum(S1)}) × ${fmtNum(Atk1)}) ÷ ((10,000 + ${fmtNum(S0)}) × ${fmtNum(currAtkPlus)}) - 1) × ${MAIN_STAT_APPROX_WEIGHT} = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
            } else if (AtkAfterAtk > 0) {
              const atkMult = AtkAfterAtk / currAtkPlus;
              totalMult *= atkMult;
              steps.push(`공격력 +: ${fmtNum(AtkAfterAtk)} ÷ ${fmtNum(currAtkPlus)} = ×${atkMult.toFixed(5)} (${formatPercent((atkMult - 1) * 100)})`);

              if (Math.abs(S1 - S0) > 1e-12) {
                const statRawMult = ((10000 + S1) * Atk1) / ((10000 + S0) * AtkAfterAtk);
                const statMult = 1 + (statRawMult - 1) * MAIN_STAT_APPROX_WEIGHT;
                totalMult *= statMult;
                steps.push(`주스탯/공격력 연동 (주스탯 근사 가중치 ×${MAIN_STAT_APPROX_WEIGHT}): 1 + (((10,000 + ${fmtNum(S1)}) × ${fmtNum(Atk1)}) ÷ ((10,000 + ${fmtNum(S0)}) × ${fmtNum(AtkAfterAtk)}) - 1) × ${MAIN_STAT_APPROX_WEIGHT} = ×${statMult.toFixed(5)} (${formatPercent((statMult - 1) * 100)})`);
              }
            } else {
              return { status: 'error', message: '변경 후 공격력 +가 0 이하입니다.' };
            }
          }
        }
      }

      // 8) 최종 데미지 %
      const fdAdded = validAdded.filter(r => r.statId === 'finalDmg');
      const fdRemoved = validRemoved.filter(r => r.statId === 'finalDmg');
      if (fdAdded.length > 0 || fdRemoved.length > 0) {
        let mult = 1;
        const parts = [];
        for (const r of fdAdded) {
          mult *= (1 + r.val / 100);
          parts.push(`×(1 + ${fmtNum(r.val)}%)`);
        }
        for (const r of fdRemoved) {
          mult /= (1 + r.val / 100);
          parts.push(`÷(1 + ${fmtNum(r.val)}%)`);
        }
        totalMult *= mult;
        steps.push(`최종 데미지 %: 1 ${parts.join(' ')} = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
      }

      // 9) 방어관통력 % (상한 100%, 상수 6000)
      const dpAdded = validAdded.filter(r => r.statId === 'defPen');
      const dpRemoved = validRemoved.filter(r => r.statId === 'defPen');
      if (dpAdded.length > 0 || dpRemoved.length > 0) {
        const currPen = requireCur('defPen');
        const D = requireCur('monsterDefense');
        if (!Number.isNaN(currPen) && !Number.isNaN(D)) {
          if (currPen < 0 || currPen >= 100) {
            return { status: 'error', message: '현재 방어관통력 %는 0 이상 100 미만이어야 합니다.' };
          }
          if (D < 0) {
            return { status: 'error', message: '몬스터 방어력은 0 이상이어야 합니다.' };
          }

          let rem = 100 - currPen;
          for (const r of dpRemoved) {
            if (r.val >= 100) return { status: 'error', message: '방어관통력 % 수치는 100 미만이어야 합니다.' };
            rem = rem / (1 - r.val / 100);
            if (rem > 100.0001) {
              return { status: 'error', message: '제거하려는 방어관통력이 현재 보유 수치보다 큽니다.' };
            }
          }
          for (const r of dpAdded) {
            if (r.val >= 100) return { status: 'error', message: '방어관통력 % 수치는 100 미만이어야 합니다.' };
            rem = rem * (1 - r.val / 100);
          }

          const newPen = Math.min(100, Math.max(0, 100 - rem));
          const mult = (6000 + D * (1 - currPen / 100)) / (6000 + D * (1 - newPen / 100));
          totalMult *= mult;
          steps.push(`방어관통력 % (방어력 ${fmtNum(D)}): ${fmtNum(currPen)}% → ${fmtNum(newPen)}%, (6,000 + ${fmtNum(D * (1 - currPen / 100))}) ÷ (6,000 + ${fmtNum(D * (1 - newPen / 100))}) = ×${mult.toFixed(5)} (${formatPercent((mult - 1) * 100)})`);
        }
      }

      if (missingFields.length > 0) {
        const uniqueMissing = [...new Set(missingFields)];
        return {
          status: 'uncalculable',
          missing: uniqueMissing,
          message: '현재 스탯 또는 계산 대상을 입력해 주세요.',
        };
      }

      return {
        status: 'ok',
        mult: totalMult,
        ratePct: (totalMult - 1) * 100,
        steps,
        notices,
        appliedRelics: RELICS.map(r => r.id).filter(id => appliedRelicSet.has(id)),
      };
    }

    /**
     * 육각 수정 목걸이 장착 + 데미지 % 포함 시 0스택 & 3스택 쌍 계산
     */
    function evalScenarioPair(removedRows, addedRows, currentState, mode = 'default') {
      const neckEq = currentState.relics && currentState.relics.hexNecklace.equipped;
      const hasDmg = [...removedRows, ...addedRows].some(r => r && r.statId === 'dmg' && parseNum(r.value) > 0);
      const r0 = calculateScenario(removedRows, addedRows, currentState, mode, { necklaceStack: 0 });
      if (!neckEq || !hasDmg) {
        return { isRange: false, r0, r3: r0, appliedRelics: r0.appliedRelics || [] };
      }
      const r3 = calculateScenario(removedRows, addedRows, currentState, mode, { necklaceStack: 3 });
      const isRange = r0.status === 'ok' && r3.status === 'ok' && Math.abs(r0.ratePct - r3.ratePct) > 1e-12;
      const merged = new Set([...(r0.appliedRelics || []), ...(r3.appliedRelics || [])]);
      const appliedRelics = RELICS.map(r => r.id).filter(id => merged.has(id));
      return { isRange, r0, r3, appliedRelics };
    }

    function scaleCompositeRows(rows, multiplier) {
      return rows.map(row => {
        if (!row || !STAT_MAP[row.statId]) return null;
        const value = parseNum(row.value);
        if (Number.isNaN(value)) return null;
        let scaled;
        if (row.statId === 'finalDmg') {
          scaled = ((1 + value / 100) ** multiplier - 1) * 100;
        } else if (row.statId === 'atkSpeed') {
          scaled = Math.min(150 - 1e-10, 150 * (1 - (1 - value / 150) ** multiplier));
        } else if (row.statId === 'defPen') {
          scaled = Math.min(100 - 1e-10, 100 * (1 - (1 - value / 100) ** multiplier));
        } else {
          scaled = value * multiplier;
        }
        return { ...row, value: String(scaled) };
      }).filter(Boolean);
    }

    function calcCompositeConversion(leftRows, rightRows, currentState, mode = 'default', options = {}) {
      const validLeft = leftRows.filter(row =>
        row && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value))
      );
      const validRight = rightRows.filter(row =>
        row && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value))
      );
      if (!validLeft.length || !validRight.length) {
        return { status: 'uncalculable', reason: '현재 스탯 또는 계산 대상을 입력해 주세요.' };
      }

      const left = calculateScenario([], validLeft, currentState, mode, options);
      if (left.status !== 'ok') return { status: left.status, reason: left.message, missing: left.missing };
      const rightOnce = calculateScenario([], validRight, currentState, mode, options);
      if (rightOnce.status !== 'ok') {
        return { status: rightOnce.status, reason: rightOnce.message, missing: rightOnce.missing };
      }
      const target = left.mult;
      const evalAt = n => {
        if (n <= 1e-14) return { status: 'ok', mult: 1, ratePct: 0, steps: [], notices: [], appliedRelics: [] };
        const scaledRows = scaleCompositeRows(validRight, n);
        const result = calculateScenario([], scaledRows, currentState, mode, options);
        if (result.status === 'error') {
          let reason = '';
          if (result.message.includes('공격 속도 % 수치는 150 미만')) reason = '공격 속도 상한(150%)에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          else if (result.message.includes('방어관통력 % 수치는 100 미만')) reason = '방어관통력 상한(100%)에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          if (reason) return { ...result, status: 'unavail', message: reason, reason };
        }
        return result;
      };

      const rightCritRate = validRight
        .filter(row => row.statId === 'critRate')
        .reduce((sum, row) => sum + parseNum(row.value), 0);
      const ringBreak = currentState.relics?.ringOfCycle?.equipped &&
        rightCritRate > 0 && parseNum(currentState.stats.critRate) < 100
        ? (100 - parseNum(currentState.stats.critRate)) / rightCritRate
        : null;

      function findInInterval(start, end) {
        let lo = start;
        let hi = end;
        const endResult = evalAt(hi);
        if (endResult.status !== 'ok') return { status: endResult.status, reason: endResult.message };
        if (endResult.mult < target - 1e-12) return null;
        for (let i = 0; i < 70; i++) {
          const mid = (lo + hi) / 2;
          const result = evalAt(mid);
          if (result.status !== 'ok') return { status: result.status, reason: result.message };
          if (result.mult >= target) hi = mid;
          else lo = mid;
        }
        return { status: 'ok', value: hi };
      }

      let ratio = null;
      if (ringBreak !== null && ringBreak > 0) {
        const below = findInInterval(0, ringBreak * (1 - 1e-12));
        if (below?.status === 'ok') ratio = below.value;
        else {
          const atBoundary = evalAt(ringBreak);
          if (atBoundary.status !== 'ok') return { status: atBoundary.status, reason: atBoundary.message };
          if (Math.abs(atBoundary.mult - target) <= 1e-10) ratio = ringBreak;
          else if (atBoundary.mult > target) {
            return {
              status: 'unavail',
              reason: '순환의 고리 100% 경계 전환으로 평가할 옵션과 정확히 일치하는 기준 옵션 배수가 존재하지 않습니다.',
            };
          }
          else {
            let hi = Math.max(ringBreak + 1, ringBreak * 2);
            while (hi < 1e12) {
              const result = evalAt(hi);
              if (result.status !== 'ok') return { status: result.status, reason: result.message };
              if (result.mult >= target - 1e-12) break;
              hi *= 2;
            }
            if (hi >= 1e12) {
              return { status: 'unavail', reason: '기준 옵션의 크리티컬 확률이 상한에 도달해 평가할 옵션 배율에 도달할 수 없습니다.' };
            }
            const found = findInInterval(ringBreak, hi);
            if (!found) return { status: 'unavail', reason: '기준 옵션의 크리티컬 확률이 상한에 도달해 평가할 옵션 배율에 도달할 수 없습니다.' };
            if (found.status !== 'ok') return found;
            ratio = found.value;
          }
        }
      } else {
        let hi = 1;
        while (hi < 1e12) {
          const result = evalAt(hi);
          if (result.status !== 'ok') return { status: result.status, reason: result.message };
          if (result.mult >= target - 1e-12) break;
          hi *= 2;
        }
        if (hi >= 1e12) {
          let reason = '기준 옵션의 상한에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          if (validRight.some(row => row.statId === 'critRate')) reason = '크리티컬 확률 상한에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          else if (validRight.some(row => row.statId === 'atkSpeed')) reason = '공격 속도 상한(150%)에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          else if (validRight.some(row => row.statId === 'defPen')) reason = '방어관통력 상한(100%)에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          else if (validRight.some(row => row.statId === 'minDmg')) reason = '최소 데미지 배율이 최대 데미지 배율에 도달해 평가할 옵션 배율에 도달할 수 없습니다.';
          return { status: 'unavail', reason };
        }
        const found = findInInterval(0, hi);
        if (!found) return { status: 'unavail', reason: '기준 옵션의 상한에 도달해 평가할 옵션 배율에 도달할 수 없습니다.' };
        if (found.status !== 'ok') return found;
        ratio = found.value;
      }

      return {
        status: 'ok',
        ratio,
        targetMult: target,
        leftRatePct: left.ratePct,
        rightAtRatio: evalAt(ratio),
        left,
      };
    }

    function computePostSwapStats(removedRows, addedRows, currentState) {
      const cur = currentState.stats;
      const rel = currentState.relics || getDefaultRelicsState();
      const delta = {};
      let hasFinalDmg = false;
      for (const [rows, sign] of [[removedRows, -1], [addedRows, 1]]) {
        for (const row of rows) {
          if (!row || !STAT_MAP[row.statId]) continue;
          const value = parseNum(row.value);
          if (Number.isNaN(value) || value <= 0) continue;
          if (row.statId === 'finalDmg') {
            hasFinalDmg = true;
            continue;
          }
          const stat = STAT_MAP[row.statId];
          let statId = row.statId;
          let convertedValue = value;
          if (stat.baseStat) {
            const level = Number(currentState.charLevel);
            const factor = statId === 'mainStatPerLevel' ? level : Math.floor(level / 4);
            if (!Number.isInteger(level) || level <= 0 || factor <= 0) {
              return { status: 'missing', message: '캐릭터 레벨을 확인해 주세요.' };
            }
            statId = stat.baseStat;
            convertedValue *= factor;
          }
          delta[statId] = (delta[statId] || 0) + sign * convertedValue;
        }
      }

      const before = {};
      for (const statId of Object.keys(delta)) {
        before[statId] = parseNum(cur[statId]);
        if (Number.isNaN(before[statId])) {
          return { status: 'missing', message: `${CURRENT_FIELD_META[statId]?.label || STAT_MAP[statId].name} 현재 수치가 필요합니다.` };
        }
      }

      let nextAspd = before.atkSpeed;
      if (Object.hasOwn(delta, 'atkSpeed')) {
        nextAspd = before.atkSpeed;
        let rem = 150 - nextAspd;
        for (const row of removedRows.filter(item => item?.statId === 'atkSpeed')) {
          const value = parseNum(row.value);
          if (Number.isFinite(value) && value < 150) rem /= 1 - value / 150;
        }
        for (const row of addedRows.filter(item => item?.statId === 'atkSpeed')) {
          const value = parseNum(row.value);
          if (Number.isFinite(value) && value < 150) rem *= 1 - value / 150;
        }
        nextAspd = Math.min(150, Math.max(0, 150 - rem));
      }

      let nextPen = before.defPen;
      if (Object.hasOwn(delta, 'defPen')) {
        nextPen = before.defPen;
        let rem = 100 - nextPen;
        for (const row of removedRows.filter(item => item?.statId === 'defPen')) {
          const value = parseNum(row.value);
          if (Number.isFinite(value) && value < 100) rem /= 1 - value / 100;
        }
        for (const row of addedRows.filter(item => item?.statId === 'defPen')) {
          const value = parseNum(row.value);
          if (Number.isFinite(value) && value < 100) rem *= 1 - value / 100;
        }
        nextPen = Math.min(100, Math.max(0, 100 - rem));
      }

      const entries = [];
      const put = (statId, rawAfter, links = []) => {
        const current = before[statId] ?? parseNum(cur[statId]);
        if (!Number.isFinite(current) || !Number.isFinite(rawAfter)) return;
        const rounded = ['atkFlat', 'mainStatFlat', 'skill4thLevel', 'allSkillLevel'].includes(statId)
          ? Math.round(rawAfter)
          : Math.round(rawAfter * 10) / 10;
        if (Math.abs(rounded - current) < 1e-12) return;
        entries.push({ statId, before: current, after: rounded, links });
      };

      for (const statId of Object.keys(delta)) {
        if (statId === 'atkSpeed') put(statId, nextAspd);
        else if (statId === 'defPen') put(statId, nextPen);
        else if (statId !== 'mainStatFlat' && statId !== 'mainStatPct' && statId !== 'atkFlat' && statId !== 'critRate' && statId !== 'critDmg' && statId !== 'maxDmg') {
          put(statId, before[statId] + delta[statId]);
        }
      }

      if (Object.hasOwn(delta, 'critRate')) put('critRate', before.critRate + delta.critRate);
      if (Object.hasOwn(delta, 'mainStatFlat') || Object.hasOwn(delta, 'mainStatPct')) {
        const mainFlat = parseNum(cur.mainStatFlat);
        const mainPct = parseNum(cur.mainStatPct);
        const atkFlat = parseNum(cur.atkFlat);
        if (![mainFlat, mainPct, atkFlat].every(Number.isFinite)) {
          return { status: 'missing', message: '주스탯 연동 계산에 현재 주스탯 +, 현재 주스탯 %, 현재 공격력 + 수치가 모두 필요합니다.' };
        }
        const afterFlat = mainFlat + (delta.mainStatFlat || 0);
        const afterPct = mainPct + (delta.mainStatPct || 0);
        const linkedAtk = (afterFlat * (1 + afterPct / 100)) - (mainFlat * (1 + mainPct / 100));
        if (Object.hasOwn(delta, 'mainStatFlat')) put('mainStatFlat', afterFlat);
        if (Object.hasOwn(delta, 'mainStatPct')) put('mainStatPct', afterPct);
        put('atkFlat', atkFlat + (delta.atkFlat || 0) + linkedAtk,
          linkedAtk ? ['주스탯 연동'] : []);
      } else if (Object.hasOwn(delta, 'atkFlat')) {
        put('atkFlat', before.atkFlat + delta.atkFlat);
      }

      if (Object.hasOwn(delta, 'atkSpeed') || Object.hasOwn(delta, 'maxDmg')) {
        const speedDelta = Object.hasOwn(delta, 'atkSpeed') ? nextAspd - before.atkSpeed : 0;
        const gloveLink = rel.helenaGloves.equipped ? speedDelta * getHelenaRatio(rel.helenaGloves.star) : 0;
        const maxDelta = (delta.maxDmg || 0) + gloveLink;
        if (Math.abs(maxDelta) > 1e-12) {
          const currMax = parseNum(cur.maxDmg);
          if (Number.isNaN(currMax)) return { status: 'missing', message: '최대 데미지 배율 현재 수치가 필요합니다.' };
          put('maxDmg', currMax + maxDelta, gloveLink ? ['헬레나 장갑 연동'] : []);
        }
      }

      if (Object.hasOwn(delta, 'critRate') || Object.hasOwn(delta, 'critDmg')) {
        const critRateDelta = Object.hasOwn(delta, 'critRate') ? before.critRate + delta.critRate - before.critRate : 0;
        const bookLink = rel.ancientBook.equipped
          ? critRateDelta * getBookRatio(rel.ancientBook.star)
          : 0;
        const totalCritDmgDelta = (delta.critDmg || 0) + bookLink;
        if (totalCritDmgDelta) {
          const currCritDmg = parseNum(cur.critDmg);
          if (Number.isNaN(currCritDmg)) return { status: 'missing', message: '크리티컬 데미지 현재 수치가 필요합니다.' };
          put('critDmg', currCritDmg + totalCritDmgDelta, bookLink ? ['고대의 책 연동'] : []);
        }
      }

      return { status: 'ok', changes: entries, hasFinalDmg };
    }

    /* =========================================================================
       5-2. 역산 엔진: 임의 목표 상승률(targetRate = mult - 1) 달성에 필요한 단일 스탯 수치
            (유물 연동 · 계단식 불연속 스택 · 2구간 탐색 포함)
    ========================================================================= */
    function calcStatForTargetRate(statId, targetRate, currentState, options = {}) {
      const necklaceStack = options.necklaceStack || 0;
      const stat = STAT_MAP[statId];
      if (!stat) return { status: 'invalid' };
      const label = REF_DISPLAY_NAMES[statId] || stat.name;
      const unit = stat.unit;
      const cur = currentState.stats;
      const rel = currentState.relics || getDefaultRelicsState();

      if (stat.baseStat) {
        const level = Number(currentState.charLevel);
        const factor = statId === 'mainStatPerLevel' ? level : Math.floor(level / 4);
        if (!Number.isInteger(level) || level <= 0 || factor <= 0) {
          return { status: 'missing', label, missing: ['캐릭터 레벨'] };
        }
        const result = calcStatForTargetRate(stat.baseStat, targetRate, currentState, options);
        return result.status === 'ok' ? { ...result, label, unit, value: result.value / factor } : { ...result, label };
      }

      if (statId === 'skill4thLevel' || statId === 'allSkillLevel') {
        const level = parseNum(currentState.charLevel);
        const currS4 = parseNum(cur.skill4thLevel);
        const currM = parseNum(cur.allSkillLevel);
        const missing = [];
        if (!Number.isInteger(level)) missing.push('캐릭터 레벨');
        else if (level < 100 || level > 140) {
          return { status: 'error', label, reason: '현재 레벨에서는 4스렙, 모스렙 계산이 지원되지 않습니다.' };
        }
        if (Number.isNaN(currS4)) missing.push(CURRENT_FIELD_META.skill4thLevel.label);
        if (Number.isNaN(currM)) missing.push(CURRENT_FIELD_META.allSkillLevel.label);
        if (missing.length) return { status: 'missing', label, missing };
        if (currS4 < 0 || currM < 0) return { status: 'error', label, reason: '현재 스킬 레벨은 0 이상이어야 합니다.' };
        if (targetRate <= 0) return { status: 'ok', label, value: 0, unit };
        const ratioAt = value => statId === 'skill4thLevel'
          ? estimateSkillLevelDeltaPct(level, currS4, currM, value, 0).ratio
          : estimateSkillLevelDeltaPct(level, currS4, currM, 0, value).ratio;
        let high = 1;
        while (high < 1e12 && ratioAt(high) < 1 + targetRate) high *= 2;
        if (ratioAt(high) < 1 + targetRate) return { status: 'unavail', label, reason: '목표 상승률에 도달할 수 없습니다.' };
        let low = 0;
        for (let iteration = 0; iteration < 70; iteration++) {
          const mid = (low + high) / 2;
          if (ratioAt(mid) < 1 + targetRate) low = mid;
          else high = mid;
        }
        return { status: 'ok', label, value: (low + high) / 2, unit };
      }

      if (targetRate <= 0) {
        return { status: 'ok', label, value: 0, unit };
      }

      if (statId === 'finalDmg') {
        return { status: 'ok', label, value: targetRate * 100, unit: '%' };
      }

      if (statId === 'dmg') {
        const curr = parseNum(cur.dmg);
        if (Number.isNaN(curr)) {
          return { status: 'missing', label, missing: [CURRENT_FIELD_META.dmg.label] };
        }
        const neckMult = getNecklaceMult(rel.hexNecklace.star, necklaceStack, rel.hexNecklace.equipped);
        if (100 + neckMult * curr <= 0) {
          return { status: 'error', label, reason: `${CURRENT_FIELD_META.dmg.label} 값이 올바르지 않습니다.` };
        }
        return { status: 'ok', label, value: (targetRate * (100 + neckMult * curr)) / neckMult, unit: '%' };
      }

      if (['bossDmg', 'normalDmg', 'dmgAmp'].includes(statId)) {
        const curr = parseNum(cur[statId]);
        if (Number.isNaN(curr)) {
          return { status: 'missing', label, missing: [CURRENT_FIELD_META[statId].label] };
        }
        if (100 + curr <= 0) return { status: 'error', label, reason: `${CURRENT_FIELD_META[statId].label} 값이 올바르지 않습니다.` };
        return { status: 'ok', label, value: targetRate * (100 + curr), unit: '%' };
      }

      if (statId === 'critDmg') {
        const missing = [];
        const currCD = parseNum(cur.critDmg);
        if (Number.isNaN(currCD)) missing.push(CURRENT_FIELD_META.critDmg.label);

        if (currentState.critRateUnder100) {
          const currCR = parseNum(cur.critRate);
          if (Number.isNaN(currCR)) missing.push(CURRENT_FIELD_META.critRate.label);
          if (missing.length > 0) return { status: 'missing', label, missing };
          if (currCR < 0) return { status: 'error', label, reason: '현재 크리티컬 확률 %는 0 이상이어야 합니다.' };

          const ring0 = getRingEffect(currCR, rel.ringOfCycle.star, rel.ringOfCycle.equipped);
          const combatCR0 = currCR + ring0.crBonus;
          const p = Math.min(100, Math.max(0, combatCR0)) / 100;
          if (p <= 0) return { status: 'unavail', label, reason: '현재 전투 크리티컬 확률이 0%여서 상승 불가' };

          const bookBonus0 = rel.ancientBook.equipped ? ring0.crBonus * getBookRatio(rel.ancientBook.star) : 0;
          const baseExp = 100 + p * (currCD + bookBonus0);
          if (baseExp <= 0) return { status: 'error', label, reason: '현재 크리티컬 데미지 % 값이 올바르지 않습니다.' };
          return { status: 'ok', label, value: (targetRate * baseExp) / p, unit: '%' };
        }

        if (missing.length > 0) return { status: 'missing', label, missing };
        if (100 + currCD <= 0) return { status: 'error', label, reason: '현재 크리티컬 데미지 % 값이 올바르지 않습니다.' };
        return { status: 'ok', label, value: targetRate * (100 + currCD), unit: '%' };
      }

      if (statId === 'critRate') {
        const missing = [];
        const currCR = parseNum(cur.critRate);
        const currCD = parseNum(cur.critDmg);
        if (Number.isNaN(currCR)) missing.push(CURRENT_FIELD_META.critRate.label);
        if (Number.isNaN(currCD)) missing.push(CURRENT_FIELD_META.critDmg.label);
        if (missing.length > 0) return { status: 'missing', label, missing };
        if (currCR < 0) return { status: 'error', label, reason: '현재 크리티컬 확률 %는 0 이상이어야 합니다.' };

        const bookEq = rel.ancientBook.equipped;
        const ringEq = rel.ringOfCycle.equipped;

        if (!bookEq && !ringEq) {
          if (currCD <= 0) return { status: 'unavail', label, reason: '현재 크리티컬 데미지가 0% 이하여서 상승 불가' };
          if (currCR >= 100) {
            return { status: 'cap', label, reason: '현재 크리티컬 확률이 이미 100% 이상이어서 추가 효율 없음 (0.00%)' };
          }
          const p0 = currCR / 100;
          const baseExp = 100 + p0 * currCD;
          const maxRate = (100 + currCD) / baseExp - 1;
          if (targetRate > maxRate + 1e-12) {
            return {
              status: 'cap',
              label,
              reason: `상한(100%)까지 올려도 도달 불가 (최대 ${formatPercent(maxRate * 100)}까지 가능)`,
            };
          }
          const neededCR = (100 * targetRate * baseExp) / currCD;
          return { status: 'ok', label, value: neededCR, unit: '%' };
        }

        // 유물(고대의 책 / 순환의 고리) 장착 시 정밀 구간 탐색
        const targetMult = 1 + targetRate;
        const evalCR = x => calculateScenario([], [{ statId: 'critRate', value: String(x) }], currentState, 'default', options);

        // 1구간: currCR < 100 일 때 [currCR, 100) 구간 탐색
        let bestRateSeg1 = 0;
        if (currCR < 100) {
          const capSeg1 = Math.max(0, 100 - currCR - 1e-7);
          if (capSeg1 > 0) {
            const seg1MaxRes = evalCR(capSeg1);
            if (seg1MaxRes.status === 'error') return { status: 'error', label, reason: seg1MaxRes.message };
            if (isMissingCurrentResult(seg1MaxRes)) return { status: 'missing', label, missing: seg1MaxRes.missing };
            if (seg1MaxRes.status === 'ok') {
              bestRateSeg1 = Math.max(0, seg1MaxRes.mult - 1);
              if (seg1MaxRes.mult >= targetMult - 1e-12) {
                let lo = 0;
                let hi = capSeg1;
                for (let i = 0; i < 70; i++) {
                  const mid = (lo + hi) / 2;
                  const r = evalCR(mid);
                  if (r.status !== 'ok') {
                    if (isMissingCurrentResult(r)) return { status: 'missing', label, missing: r.missing };
                    return { status: 'error', label, reason: r.message || '계산 오류' };
                  }
                  if (r.mult >= targetMult) hi = mid;
                  else lo = mid;
                }
                return { status: 'ok', label, value: hi, unit: '%' };
              }
            }
          }
        }

        // 2구간: nextCR >= 100 구간 (단조 비감소)
        const startX = Math.max(0, 100 - currCR);
        if (startX > 0) {
          const at100 = evalCR(startX);
          if (isMissingCurrentResult(at100)) return { status: 'missing', label, missing: at100.missing };
          if (at100.status === 'error') return { status: 'error', label, reason: at100.message };
          if (at100.status === 'ok' && at100.mult >= targetMult - 1e-12) {
            return { status: 'ok', label, value: startX, unit: '%' };
          }
        }

        let lo = startX;
        let hi;
        if (bookEq) {
          // 고대의 책 장착 시 크확 100% 초과도 크뎀 무한 연동
          hi = Math.max(startX + 1, 10);
          while (hi < 1e9) {
            const chk = evalCR(hi);
            if (isMissingCurrentResult(chk)) return { status: 'missing', label, missing: chk.missing };
            if (chk.status === 'error') return { status: 'error', label, reason: chk.message };
            if (chk.mult >= targetMult) break;
            hi *= 2;
          }
          const finalChk = evalCR(hi);
          if (isMissingCurrentResult(finalChk)) return { status: 'missing', label, missing: finalChk.missing };
          if (finalChk.status !== 'ok' || finalChk.mult < targetMult) {
            return { status: 'unavail', label, reason: '현재 조건에서 도달 불가' };
          }
        } else {
          // 순환의 고리 단독 장착 시 크확 200%(기공뎀 10스택) 상한
          const cap200 = Math.max(0, 200 - currCR);
          const at200 = cap200 > 0 ? evalCR(cap200) : { status: 'ok', mult: 1 };
          if (isMissingCurrentResult(at200)) return { status: 'missing', label, missing: at200.missing };
          if (at200.status === 'error') return { status: 'error', label, reason: at200.message };
          const maxRate = Math.max(bestRateSeg1, at200.mult - 1);
          if (at200.mult < targetMult - 1e-12) {
            return {
              status: 'cap',
              label,
              reason: `크확 200%(순환의 고리 최대 스택)까지 올려도 도달 불가 (최대 ${formatPercent(maxRate * 100)}까지 가능)`,
            };
          }
          hi = cap200;
        }

        for (let i = 0; i < 70; i++) {
          const mid = (lo + hi) / 2;
          const r = evalCR(mid);
          if (isMissingCurrentResult(r)) return { status: 'missing', label, missing: r.missing };
          if (r.status !== 'ok') return { status: 'error', label, reason: r.message || '계산 오류' };
          if (r.mult >= targetMult) hi = mid;
          else lo = mid;
        }
        return { status: 'ok', label, value: hi, unit: '%' };
      }

      if (statId === 'basicDmg' || statId === 'skillDmg') {
        const missing = [];
        const curr = parseNum(cur[statId]);
        const bRatio = parseNum(currentState.basicRatio);
        if (Number.isNaN(curr)) missing.push(CURRENT_FIELD_META[statId].label);
        if (Number.isNaN(bRatio) || bRatio < 0 || bRatio > 100) missing.push('기본 공격 : 스킬 딜 비중');

        let ringBonus = 0;
        if (rel.ringOfCycle.equipped) {
          const currCR = parseNum(cur.critRate);
          if (Number.isNaN(currCR)) {
            missing.push(CURRENT_FIELD_META.critRate.label);
          } else if (currCR < 0) {
            return { status: 'error', label, reason: '현재 크리티컬 확률 %는 0 이상이어야 합니다.' };
          } else {
            const r0 = getRingEffect(currCR, rel.ringOfCycle.star, true);
            ringBonus = statId === 'basicDmg' ? r0.basicBonus : r0.skillBonus;
          }
        }

        if (missing.length > 0) return { status: 'missing', label, missing };
        if (100 + curr + ringBonus <= 0) {
          return { status: 'error', label, reason: `${CURRENT_FIELD_META[statId].label} 값이 올바르지 않습니다.` };
        }

        const w = statId === 'basicDmg' ? (bRatio / 100) : (1 - bRatio / 100);
        if (w <= 0) {
          return { status: 'unavail', label, reason: '딜 비중 0%로 상승 불가' };
        }
        return { status: 'ok', label, value: (targetRate * (100 + curr + ringBonus)) / w, unit: '%' };
      }

      if (statId === 'maxDmg' || statId === 'minDmg') {
        const missing = [];
        const currMin = parseNum(cur.minDmg);
        const currMax = parseNum(cur.maxDmg);
        if (Number.isNaN(currMin)) missing.push(CURRENT_FIELD_META.minDmg.label);
        if (Number.isNaN(currMax)) missing.push(CURRENT_FIELD_META.maxDmg.label);
        if (missing.length > 0) return { status: 'missing', label, missing };
        if (currMax <= 0) return { status: 'error', label, reason: '현재 최대 데미지 배율 %는 0보다 커야 합니다.' };

        const E0 = Math.min(currMin + currMax, 2 * currMax);
        if (E0 <= 0) return { status: 'error', label, reason: '현재 최소/최대 데미지 배율 유효 합은 0보다 커야 합니다.' };
        const E1 = E0 * (1 + targetRate);

        if (statId === 'minDmg') {
          if (currMin >= currMax) {
            return { status: 'cap', label, reason: '최소 배율이 최대 배율 이상이어서 추가 효율 없음 (0.00%)' };
          }
          const maxRate = (2 * currMax) / E0 - 1;
          if (targetRate > maxRate + 1e-12) {
            return {
              status: 'cap',
              label,
              reason: `최대 배율(${fmtNum(currMax)}%) 상한 도달로 달성 불가 (최대 ${formatPercent(maxRate * 100)}까지 가능)`,
            };
          }
          return { status: 'ok', label, value: E1 - E0, unit: '%' };
        }

        // statId === 'maxDmg'
        let deltaMax;
        if (currMin <= currMax) {
          deltaMax = E1 - E0;
        } else if (E1 <= 2 * currMin) {
          deltaMax = E1 / 2 - currMax;
        } else {
          deltaMax = E1 - currMin - currMax;
        }
        return { status: 'ok', label, value: deltaMax, unit: '%' };
      }

      if (statId === 'atkFlat') {
        const currAtk = parseNum(cur.atkFlat);
        if (Number.isNaN(currAtk)) return { status: 'missing', label, missing: [CURRENT_FIELD_META.atkFlat.label] };
        if (currAtk <= 0) return { status: 'error', label, reason: '현재 공격력 +는 0보다 커야 합니다.' };
        return { status: 'ok', label, value: targetRate * currAtk, unit: '' };
      }

      if (statId === 'mainStatFlat' || statId === 'mainStatPct') {
        const missing = [];
        const currAtk = parseNum(cur.atkFlat);
        const currStatFlat = parseNum(cur.mainStatFlat);
        const currStatPct = parseNum(cur.mainStatPct);
        if (Number.isNaN(currAtk)) missing.push(CURRENT_FIELD_META.atkFlat.label);
        if (Number.isNaN(currStatFlat)) missing.push(CURRENT_FIELD_META.mainStatFlat.label);
        if (Number.isNaN(currStatPct)) missing.push(CURRENT_FIELD_META.mainStatPct.label);
        if (missing.length > 0) return { status: 'missing', label, missing };
        if (currAtk <= 0 || currStatFlat < 0 || 1 + currStatPct / 100 <= 0) {
          return { status: 'error', label, reason: '현재 공격력 +/주스탯 수치가 올바르지 않습니다.' };
        }

        const S0 = currStatFlat * (1 + currStatPct / 100);
        const B = 10000 + S0;
        const A = currAtk;
        const rawTargetRate = targetRate / MAIN_STAT_APPROX_WEIGHT;
        const x = (-(A + B) + Math.sqrt((A + B) * (A + B) + 4 * rawTargetRate * A * B)) / 2;

        if (statId === 'mainStatFlat') {
          return { status: 'ok', label, value: x / (1 + currStatPct / 100), unit: '' };
        }
        if (currStatFlat <= 0) {
          return { status: 'unavail', label, reason: '현재 주스탯 +가 0이어서 상승 불가' };
        }
        return { status: 'ok', label, value: (100 * x) / currStatFlat, unit: '%' };
      }

      if (statId === 'atkSpeed') {
        const currV = parseNum(cur.atkSpeed);
        if (Number.isNaN(currV)) return { status: 'missing', label, missing: [CURRENT_FIELD_META.atkSpeed.label] };
        if (currV < 0 || currV >= 150) return { status: 'error', label, reason: '현재 공격 속도 %는 0 이상 150 미만이어야 합니다.' };

        const hasAspdRelic = rel.helenaGloves.equipped || rel.bottleOfEmotion.equipped;
        if (!hasAspdRelic) {
          const rawTargetRate = targetRate / ASPD_APPROX_WEIGHT;
          const maxRatePct = ((250 / (100 + currV)) - 1) * ASPD_APPROX_WEIGHT * 100;
          if ((150 - currV) <= rawTargetRate * (100 + currV)) {
            return {
              status: 'cap',
              label,
              reason: `상한(150%)까지 올려도 도달 불가 (최대 ${formatPercent(maxRatePct)}까지 가능)`,
            };
          }
          return { status: 'ok', label, value: (150 * rawTargetRate * (100 + currV)) / (150 - currV), unit: '%' };
        }

        // 헬레나의 오래된 장갑 / 감정의 물병 연동 시 단조 증가 이분 탐색
        const targetMult = 1 + targetRate;
        const evalAS = x => calculateScenario([], [{ statId: 'atkSpeed', value: String(x) }], currentState, 'default', options);
        const capVal = 149.999999;
        const capRes = evalAS(capVal);
        if (isMissingCurrentResult(capRes)) return { status: 'missing', label, missing: capRes.missing };
        if (capRes.status === 'error') return { status: 'error', label, reason: capRes.message };
        if (capRes.mult < targetMult - 1e-12) {
          return {
            status: 'cap',
            label,
            reason: `상한(150%)까지 올려도 도달 불가 (최대 ${formatPercent(capRes.ratePct)}까지 가능)`,
          };
        }

        let lo = 0;
        let hi = capVal;
        for (let i = 0; i < 70; i++) {
          const mid = (lo + hi) / 2;
          const r = evalAS(mid);
          if (r.status !== 'ok') {
            if (isMissingCurrentResult(r)) return { status: 'missing', label, missing: r.missing };
            return { status: 'error', label, reason: r.message || '계산 오류' };
          }
          if (r.mult >= targetMult) hi = mid;
          else lo = mid;
        }
        return { status: 'ok', label, value: hi, unit: '%' };
      }

      if (statId === 'defPen') {
        const missing = [];
        const currPen = parseNum(cur.defPen);
        const D = parseNum(cur.monsterDefense);
        if (Number.isNaN(currPen)) missing.push(CURRENT_FIELD_META.defPen.label);
        if (Number.isNaN(D)) missing.push(CURRENT_FIELD_META.monsterDefense.label);
        if (missing.length > 0) return { status: 'missing', label, missing };
        if (currPen < 0 || currPen >= 100) {
          return { status: 'error', label, reason: '현재 방어관통력 %는 0 이상 100 미만이어야 합니다.' };
        }
        if (D < 0) {
          return { status: 'error', label, reason: '몬스터 방어력은 0 이상이어야 합니다.' };
        }
        if (D === 0) {
          return { status: 'unavail', label, reason: '몬스터 방어력이 0이어서 상승 불가' };
        }

        const R = D * (1 - currPen / 100);
        const maxRate = R / 6000;
        if (targetRate >= maxRate - 1e-12) {
          return {
            status: 'cap',
            label,
            reason: `상한(100%)까지 올려도 도달 불가 (최대 ${formatPercent(maxRate * 100)}까지 가능)`,
          };
        }
        const neededPen = (100 * (6000 + R) * targetRate) / (R * (1 + targetRate));
        return { status: 'ok', label, value: neededPen, unit: '%' };
      }

      return { status: 'invalid' };
    }

    function calcOnePctNeeded(statId, currentState, options = {}) {
      const res = calcStatForTargetRate(statId, 0.01, currentState, options);
      if (res.status === 'ok') {
        return { ok: true, label: res.label, value: res.value, unit: res.unit };
      }
      if (res.status === 'cap' || res.status === 'unavail') {
        return { ok: false, label: res.label, reason: res.reason };
      }
      return null;
    }

    function isBossNormalPair(statIdA, statIdB) {
      return (statIdA === 'bossDmg' && statIdB === 'normalDmg') ||
             (statIdA === 'normalDmg' && statIdB === 'bossDmg');
    }

    function calcOneToOneRatioSingle(statIdA, statIdB, currentState, necklaceStack = 0) {
      if (!statIdA || !statIdB || statIdA === statIdB) return null;
      if (isBossNormalPair(statIdA, statIdB)) return null;

      const resA = calcOnePctNeeded(statIdA, currentState, { necklaceStack });
      const resB = calcOnePctNeeded(statIdB, currentState, { necklaceStack });
      if (!resA || !resA.ok || !resB || !resB.ok) return null;

      const isFlatA = STAT_MAP[statIdA].isFlat;
      const isFlatB = STAT_MAP[statIdB].isFlat;

      let leftRes = resA;
      let rightRes = resB;
      if (isFlatA && !isFlatB) {
        leftRes = resB;
        rightRes = resA;
      }

      const ratio = rightRes.value / leftRes.value;
      if (!Number.isFinite(ratio) || ratio <= 0) return null;

      return {
        leftLabel: leftRes.label,
        leftUnit: leftRes.unit,
        rightLabel: rightRes.label,
        rightUnit: rightRes.unit,
        ratio,
      };
    }

    function calcOneToOneRatio(statIdA, statIdB, currentState) {
      const neckEq = currentState.relics.hexNecklace.equipped;
      const r0 = calcOneToOneRatioSingle(statIdA, statIdB, currentState, 0);
      if (!r0) return null;
      if (neckEq && (statIdA === 'dmg' || statIdB === 'dmg')) {
        const r3 = calcOneToOneRatioSingle(statIdA, statIdB, currentState, 3);
        if (r3 && Math.abs(r0.ratio - r3.ratio) > 1e-9) {
          return { ...r0, ratio3: r3.ratio, isRange: true };
        }
      }
      return { ...r0, ratio3: r0.ratio, isRange: false };
    }

    function calcBreakEvenSingle(remRow, addStatId, currentState, necklaceStack = 0) {
      if (!remRow || !remRow.statId || !addStatId) return null;
      if (remRow.statId === addStatId || isBossNormalPair(remRow.statId, addStatId)) return null;

      const remVal = parseNum(remRow.value);
      if (Number.isNaN(remVal) || remVal <= 0) return null;

      const opts = { necklaceStack };
      const res0 = calculateScenario([remRow], [], currentState, 'default', opts);
      if (res0.status !== 'ok') return null;

      const remLabel = REF_DISPLAY_NAMES[remRow.statId] || STAT_MAP[remRow.statId].name;
      const remUnit = STAT_MAP[remRow.statId].unit;
      const addLabel = REF_DISPLAY_NAMES[addStatId] || STAT_MAP[addStatId].name;
      const addUnit = STAT_MAP[addStatId].unit;

      if (res0.mult >= 1 - 1e-12) {
        return { ok: true, value: 0, remLabel, remVal, remUnit, addLabel, addUnit };
      }

      const probe = calculateScenario([remRow], [{ statId: addStatId, value: '0.0001' }], currentState, 'default', opts);
      if (probe.status !== 'ok') return null;

      function evalMult(x) {
        return calculateScenario([remRow], [{ statId: addStatId, value: String(x) }], currentState, 'default', opts);
      }

      const rel = currentState.relics || getDefaultRelicsState();
      let lo = 0;
      let hi = 1;

      if (addStatId === 'defPen') {
        const maxRes = evalMult(99.999999);
        if (maxRes.status !== 'ok' || maxRes.mult < 1) {
          return { ok: false, reason: '방어관통력 상한(100%) 도달로 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
        }
        hi = 99.999999;
      } else if (addStatId === 'atkSpeed') {
        const maxRes = evalMult(149.999999);
        if (maxRes.status !== 'ok' || maxRes.mult < 1) {
          return { ok: false, reason: '공격 속도 상한(150%) 도달로 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
        }
        hi = 149.999999;
      } else if (addStatId === 'critRate') {
        const currCR = parseNum(currentState.stats.critRate);
        if (Number.isNaN(currCR)) return null;
        const bookEq = rel.ancientBook.equipped;
        const ringEq = rel.ringOfCycle.equipped;

        if (!bookEq && !ringEq) {
          if (currCR >= 100) {
            return { ok: false, reason: '크리티컬 확률 상한(100%) 도달로 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
          }
          const capAdd = 100 - currCR;
          const maxRes = evalMult(capAdd);
          if (maxRes.status !== 'ok' || maxRes.mult < 1) {
            return { ok: false, reason: '크리티컬 확률 상한(100%) 도달로 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
          }
          hi = capAdd;
        } else {
          // 1구간: currCR < 100 -> [0, 100 - currCR)
          if (currCR < 100) {
            const cap1 = Math.max(0, 100 - currCR - 1e-7);
            if (cap1 > 0) {
              const r1 = evalMult(cap1);
              if (r1.status === 'ok' && r1.mult >= 1 - 1e-12) {
                lo = 0;
                hi = cap1;
                for (let i = 0; i < 70; i++) {
                  const mid = (lo + hi) / 2;
                  const mr = evalMult(mid);
                  if (mr.status !== 'ok') return null;
                  if (mr.mult >= 1) hi = mid;
                  else lo = mid;
                }
                return { ok: true, value: hi, remLabel, remVal, remUnit, addLabel, addUnit };
              }
            }
          }
          // 2구간: nextCR >= 100
          const startX = Math.max(0, 100 - currCR);
          if (startX > 0) {
            const r100 = evalMult(startX);
            if (r100.status !== 'ok') return null;
            if (r100.mult >= 1 - 1e-12) {
              return { ok: true, value: startX, remLabel, remVal, remUnit, addLabel, addUnit };
            }
          }
          lo = startX;
          if (bookEq) {
            hi = Math.max(startX + 1, 10);
            while (hi < 1e9) {
              const chk = evalMult(hi);
              if (chk.status !== 'ok') return null;
              if (chk.mult >= 1) break;
              hi *= 2;
            }
            const fChk = evalMult(hi);
            if (fChk.status !== 'ok' || fChk.mult < 1) {
              return { ok: false, reason: '현재 조건에서 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
            }
          } else {
            const cap200 = Math.max(0, 200 - currCR);
            const r200 = cap200 > 0 ? evalMult(cap200) : res0;
            if (r200.status !== 'ok' || r200.mult < 1 - 1e-12) {
              return { ok: false, reason: '크확 200%(순환의 고리 최대 스택) 도달로 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
            }
            hi = cap200;
          }
        }
      } else if (addStatId === 'minDmg') {
        const currMin = parseNum(currentState.stats.minDmg);
        const currMax = parseNum(currentState.stats.maxDmg);
        if (Number.isNaN(currMin) || Number.isNaN(currMax)) return null;
        let nextMax = remRow.statId === 'maxDmg' ? currMax - remVal : currMax;
        if (remRow.statId === 'atkSpeed' && rel.helenaGloves.equipped) {
          const currAspd = parseNum(currentState.stats.atkSpeed);
          if (!Number.isNaN(currAspd) && remVal < 150) {
            const remDist = (150 - currAspd) / (1 - remVal / 150);
            const nextAspd = Math.max(0, 150 - remDist);
            nextMax += (nextAspd - currAspd) * getHelenaRatio(rel.helenaGloves.star);
          }
        }
        if (currMin >= nextMax) {
          return { ok: false, reason: '최소 배율이 최대 배율 상한 이상이어서 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
        }
        const capAdd = nextMax - currMin;
        const maxRes = evalMult(capAdd);
        if (maxRes.status !== 'ok' || maxRes.mult < 1) {
          return { ok: false, reason: '최소 배율이 최대 배율 상한에 도달하여 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
        }
        hi = capAdd;
      } else {
        while (hi < 1e15) {
          const check = evalMult(hi);
          if (check.status !== 'ok') return null;
          if (check.mult >= 1) break;
          hi *= 2;
        }
        const finalCheck = evalMult(hi);
        if (finalCheck.status !== 'ok' || finalCheck.mult < 1) {
          return { ok: false, reason: '현재 조건에서 상쇄 불가', remLabel, remVal, remUnit, addLabel, addUnit };
        }
      }

      for (let i = 0; i < 70; i++) {
        const mid = (lo + hi) / 2;
        const midRes = evalMult(mid);
        if (midRes.status !== 'ok') return null;
        if (midRes.mult >= 1) hi = mid;
        else lo = mid;
      }

      return { ok: true, value: hi, remLabel, remVal, remUnit, addLabel, addUnit };
    }

    function calcBreakEven(remRow, addStatId, currentState) {
      const neckEq = currentState.relics.hexNecklace.equipped;
      const b0 = calcBreakEvenSingle(remRow, addStatId, currentState, 0);
      if (!b0) return null;
      if (neckEq && (remRow.statId === 'dmg' || addStatId === 'dmg')) {
        const b3 = calcBreakEvenSingle(remRow, addStatId, currentState, 3);
        if (b3 && b0.ok && b3.ok && Math.abs(b0.value - b3.value) > 1e-9) {
          return { ...b0, value3: b3.value, isRange: true };
        }
      }
      return { ...b0, value3: b0.value, isRange: false };
    }


    global.CalcEngine = Object.freeze({
      STATS,
      STAT_MAP,
      CURRENT_FIELD_META,
      REF_DISPLAY_NAMES,
      ASPD_APPROX_WEIGHT,
      MAIN_STAT_APPROX_WEIGHT,
      DEFAULT_INTERVAL_DELTAS,
      RELICS,
      RELIC_MAP,
      getDefaultRelicsState,
      getRelevantRelicIds,
      getHelenaRatio,
      getBookRatio,
      getBottlePerStack,
      getBottleStacks,
      getRingEffect,
      getNecklaceMult,
      parseNum,
      formatCommaInput,
      sanitizeDecimalInput,
      fmtNum,
      formatPercent,
      formatRefValue,
      formatStatWithVal,
      formatPercentRange,
      formatValueRange,
      calculateScenario,
      evalScenarioPair,
      calcCompositeConversion,
      computePostSwapStats,
      calcStatForTargetRate,
      calcOnePctNeeded,
      isBossNormalPair,
      calcOneToOneRatioSingle,
      calcOneToOneRatio,
      calcBreakEvenSingle,
      calcBreakEven,
    });
})(window);
