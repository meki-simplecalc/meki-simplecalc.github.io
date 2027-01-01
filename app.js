
    'use strict';

    const APP_VERSION = 'v2.0';

    const { STATS, STAT_MAP, CURRENT_FIELD_META, REF_DISPLAY_NAMES, ASPD_APPROX_WEIGHT, MAIN_STAT_APPROX_WEIGHT, DEFAULT_INTERVAL_DELTAS: ENGINE_INTERVAL_DELTAS, RELICS, RELIC_MAP, getDefaultRelicsState, getRelevantRelicIds, getHelenaRatio, getBookRatio, getBottlePerStack, getBottleStacks, getRingEffect, getNecklaceMult, parseNum, formatCommaInput, sanitizeDecimalInput, fmtNum, formatPercent, formatRefValue, formatStatWithVal, formatPercentRange, formatValueRange, calculateScenario, evalScenarioPair, calcCompositeConversion, computePostSwapStats, calcStatForTargetRate, calcOnePctNeeded, isBossNormalPair, calcOneToOneRatioSingle, calcOneToOneRatio, calcBreakEvenSingle, calcBreakEven } = window.CalcEngine;
    const DEFAULT_INTERVAL_DELTAS = Object.freeze({ ...ENGINE_INTERVAL_DELTAS, dmg: 20, skill4thLevel: 10, allSkillLevel: 10 });

    /* =========================================================================
       1. 스탯 정의 (고정 순서 16종) & 탭별 안내 문구
    ========================================================================= */
    const TAB_GUIDES = {
      A: {
        desc: '개별 스탯의 효율을 비교하거나 복수 스탯으로 구성된 옵션들을 합산해 순위를 계산합니다.',
        usage: '스탯 하나씩 효율 비교 또는 잠재능력·어빌리티 옵션 묶음별 효율 비교',
      },
      B: {
        desc: '두 선택지(옵션 A vs 옵션 B) 중 어느 쪽이 더 강한지 비교하며, 스탯을 추가(<span class="inline-op">+</span>)해 합산 묶음끼리 비교할 수 있습니다.',
        usage: '새로 추가할 스탯(들)의 효율 비교',
      },
      C: {
        desc: '빠질 스탯(<span class="inline-op">+</span>)과 추가될 스탯(<span class="inline-op">+</span>)을 입력해 교체 시 최종 이득·손해를 계산합니다.',
        usage: '장비·잠재능력·유물 잠재능력·어빌리티 교체 시 효율 비교("왼 vs 오 뭐가 좋냐?")',
      },
      D: {
        desc: '기준 스탯과 동일한 최종 DPS 상승률을 내는 다른 스탯 수치를 역산하거나, 복수 스탯 옵션끼리 배수를 환산합니다.',
        usage: '주문의 흔적 작에서 데미지 증폭 ↔ 공격력 ↔ 주스탯 변환 등',
      },
    };

    const STORAGE_KEY_STATS = 'maple_raise_dps_current_stats_v1';
    const STORAGE_KEY_PRESETS = 'maple_raise_dps_presets_v1';
    const STORAGE_KEY_THEME = 'maple_raise_dps_theme_v1';
    const STORAGE_KEY_BANNER = 'maple_raise_dps_banner_collapsed_v1';
    const STORAGE_KEY_INTERVAL_DELTAS = 'maple_raise_dps_interval_deltas_v1';
    const STORAGE_KEY_STEP1 = 'maple_raise_dps_step1_v1';
    const CURRENT_STAT_KEYS = Object.keys(CURRENT_FIELD_META);
    const RELIC_CODEC_ORDER = ['helenaGloves', 'ancientBook', 'bottleOfEmotion', 'ringOfCycle', 'hexNecklace'];
    const LEGACY_CURRENT_STAT_COUNT = CURRENT_STAT_KEYS.indexOf('skill4thLevel');

    const PRESET_NAME_OPTIONS = [
      '챕터 보스',
      '챕터 도전',
      '월드 보스',
      '길드 토벌전',
      '일반몹 컨텐츠',
    ];
    const MAX_PRESETS = 6;
    const EXAMPLE_SCENARIOS = [
      {
        tab: 'A', title: '개별 스탯 1개 — 단순 스탯 효율 확인',
        description: '현재 스탯 기준, 특정 스탯 하나를 올렸을 때 최종 DPS가 몇 % 오르는지 빠르게 확인합니다.',
      },
      {
        tab: 'A', title: '개별 스탯 복수 개 — 어빌리티 효율 줄세우기',
        description: '여러 어빌리티 옵션을 한 번에 넣고 DPS 상승률이 높은 순으로 비교합니다.',
      },
      {
        tab: 'A', title: '종합 옵션 — 잠재옵션 DPS 기여도 계산',
        description: '특정 부위 잠재의 전체 스탯을 한데 묶어 종합 효율을 계산합니다.',
      },
      {
        tab: 'C', title: '장비 · 잠재 옵션 교체 비교 (왼쪽 vs 오른쪽)',
        description: '기존 옵션(제거)과 새 옵션(추가)을 나란히 넣어 교체 시 최종 DPS 증감을 바로 확인합니다.',
      },
      {
        tab: 'D', title: '개별 스탯 환산 — 주스탯 + ↔ 데미지 증폭',
        description: '현재 스펙 기준 두 스탯이 서로 몇 대 몇 가치인지 직관적으로 환산합니다.',
      },
      {
        tab: 'D', title: '종합 옵션 환산 — 15% 주문서 몇 작 급?',
        description: '현재 주문서 강화 옵션을 우측 15% 주문서 1회분과 비교해 몇 작 급 효율인지 계산합니다.',
      },
    ];

    const GUIDE_SLIDES = [
      // A탭 · 단일 스탯 (3p)
      {
        id: 'a-single-step1',
        tab: 'A',
        variant: 'single',
        step: 1,
        title: 'Step 1. 계산할 스탯 입력',
        body: '효율을 확인하고 싶은 스탯과 증가 수치를 입력합니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/a-single-step1.png',
      },
      {
        id: 'a-single-step2',
        tab: 'A',
        variant: 'single',
        step: 2,
        title: 'Step 2. 현재 스탯·유물 입력',
        body: '선택한 스탯 계산에 꼭 필요한 현재 스탯과 유물에 대해서만 입력 창이 표시됩니다. 현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요. 입력한 값은 프리셋에 자동 저장되어 추후 중복 입력할 필요가 없습니다.',
        image: 'images/guide/a-single-step2.png',
      },
      {
        id: 'a-single-step3',
        tab: 'A',
        variant: 'single',
        step: 3,
        title: 'Step 3. 최종 DPS 상승률 확인',
        body: '최종 DPS 상승률 계산 결과를 확인하세요. 상단 버튼으로 결과를 텍스트·링크·이미지로 간편하게 공유해 보세요.',
        image: 'images/guide/a-single-step3.png',
      },
      // A탭 · 여러 스탯 비교 (3p)
      {
        id: 'a-multi-step1',
        tab: 'A',
        variant: 'multi',
        step: 1,
        title: 'Step 1. 비교할 여러 스탯 추가',
        body: '*+ 스탯 추가*를 눌러 비교할 스탯들(예: 어빌리티, 잠재 능력 등)을 나란히 입력합니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/a-multi-step1.png',
      },
      {
        id: 'a-multi-step2',
        tab: 'A',
        variant: 'multi',
        step: 2,
        title: 'Step 2. 필요 스탯과 관련 유물 설정',
        body: '추가한 스탯들의 계산에 필요한 현재 스탯과 유물 입력 창이 표시됩니다. 현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요.',
        image: 'images/guide/a-multi-step2.png',
      },
      {
        id: 'a-multi-step3',
        tab: 'A',
        variant: 'multi',
        step: 3,
        title: 'Step 3. 효율 순위 한눈에 비교',
        body: '최종 DPS 상승률이 높은 순서대로 자동 정렬됩니다. 계산 과정에 유물 효과가 포함된 항목은 결과 옆에 유물 아이콘을 함께 표시합니다.',
        image: 'images/guide/a-multi-step3.png',
      },
      // A탭 · 종합 옵션 (3p)
      {
        id: 'a-combo-step1',
        tab: 'A',
        variant: 'combo',
        step: 1,
        title: 'Step 1. 묶음 옵션(잠재·장비) 입력',
        body: '*종합 옵션*을 선택하고 포함된 스탯들을 *+ 스탯 추가*로 묶어 입력합니다. 옵션의 이름도 변경할 수 있습니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/a-combo-step1.png',
      },
      {
        id: 'a-combo-step2',
        tab: 'A',
        variant: 'combo',
        step: 2,
        title: 'Step 2. 레벨·현재 스탯 입력',
        body: '묶음 옵션 전체의 합산 효율을 계산하기 위해, 현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요.',
        image: 'images/guide/a-combo-step2.png',
      },
      {
        id: 'a-combo-step3',
        tab: 'A',
        variant: 'combo',
        step: 3,
        title: 'Step 3. 종합 옵션 합산 효율 확인',
        body: '여러 스탯이 동시에 적용됐을 때의 총 DPS 상승률을 한눈에 보여줍니다. *+ 옵션 추가*로 다른 잠재나 장비 후보를 추가해 순위를 비교할 수도 있습니다.',
        image: 'images/guide/a-combo-step3.png',
      },
      // C탭 · 옵션 교체 (3p)
      {
        id: 'c-replace-step1',
        tab: 'C',
        variant: 'replace',
        step: 1,
        title: 'Step 1. 빠질 옵션과 추가될 옵션 입력',
        body: '왼쪽(빨간 박스)에 현재 빠질 옵션을, 오른쪽(초록 박스)에 새로 들어올 옵션을 입력합니다. 여러 줄 교체도 한 번에 비교할 수 있습니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/c-replace-step1.png',
      },
      {
        id: 'c-replace-step2',
        tab: 'C',
        variant: 'replace',
        step: 2,
        title: 'Step 2. 레벨·현재 스탯 입력',
        body: '교체 후 DPS 변동 계산에 필요한 현재 스탯·유물 입력 창만 표시됩니다. 현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요.',
        image: 'images/guide/c-replace-step2.png',
      },
      {
        id: 'c-replace-step3',
        tab: 'C',
        variant: 'replace',
        step: 3,
        title: 'Step 3. 교체 후 DPS 변동 확인 및 즉시 반영',
        body: '옵션 교체 시 최종 DPS가 얼마나 오르거나 내리는지 바로 확인할 수 있습니다. 실제로 교체를 결정했다면 우하단 *교체 후 수치 프리셋에 적용* 버튼으로 내 프리셋에 원클릭 반영해 보세요.\n상단 버튼으로 결과를 텍스트·링크·이미지로 공유해 보세요.',
        image: 'images/guide/c-replace-step3.png',
      },
      // D탭 · 개별 스탯 환산 (3p)
      {
        id: 'd-single-step1',
        tab: 'D',
        variant: 'single',
        step: 1,
        title: 'Step 1. 기준 스탯과 환산 대상 선택',
        body: '왼쪽에 기준이 될 스탯과 수치를, 오른쪽에 환산 대상 스탯을 선택합니다. 좌우 여러 개 스탯들을 선택하여 각 조합을 독립적으로 환산할 수도 있습니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/d-single-step1.png',
      },
      {
        id: 'd-single-step2',
        tab: 'D',
        variant: 'single',
        step: 2,
        title: 'Step 2. 현재 스탯 입력',
        body: '옵션 환산에 필요한 현재 스탯·유물 입력 창만 표시됩니다. 현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요.',
        image: 'images/guide/d-single-step2.png',
      },
      {
        id: 'd-single-step3',
        tab: 'D',
        variant: 'single',
        step: 3,
        title: 'Step 3. 동일 효율 수치로 환산 결과 확인',
        body: '기준 스탯과 동일한 효율을 내기 위해 환산 대상 스탯이 얼마나 필요한지 표시하여, 서로 다른 스탯의 가치를 직관적으로 비교할 수 있습니다.\n상단 버튼으로 결과를 텍스트·링크·이미지로 공유해 보세요.',
        image: 'images/guide/d-single-step3.png',
      },
      // D탭 · 종합 옵션 환산 (3p)
      {
        id: 'd-combo-step1',
        tab: 'D',
        variant: 'combo',
        step: 1,
        title: 'Step 1. 평가할 옵션과 기준 옵션 입력',
        body: '*종합 옵션*을 선택해 왼쪽(파란 박스)에 가치를 평가할 묶음 옵션을, 오른쪽(초록 박스)에 기준이 될 묶음 옵션을 입력합니다.\n처음부터 다시 입력하고 싶을 때는 우상단 *입력 초기화* 버튼을 눌러 주세요.',
        image: 'images/guide/d-combo-step1.png',
      },
      {
        id: 'd-combo-step2',
        tab: 'D',
        variant: 'combo',
        step: 2,
        title: 'Step 2. 현재 스탯 입력',
        body: '현재 스탯, 장착 유물 및 각성을 확인하여 입력해 주세요. 현재 캐릭터 스탯을 기준으로 두 묶음 옵션의 효율을 각각 산출하여 환산합니다.',
        image: 'images/guide/d-combo-step2.png',
      },
      {
        id: 'd-combo-step3',
        tab: 'D',
        variant: 'combo',
        step: 3,
        title: 'Step 3. 기준 옵션 대비 배수 확인',
        body: '평가 옵션이 기준 옵션의 몇 배 가치인지와 각각의 DPS 상승률을 함께 보여줍니다.\n상단 버튼으로 결과를 텍스트·링크·이미지로 공유해 보세요.',
        image: 'images/guide/d-combo-step3.png',
      },
    ];

    let rowIdSeq = 1;
    let optionIdSeq = 2;
    function createRow(statId = '', value = '') {
      return { uid: 'row_' + (rowIdSeq++), statId, value };
    }
    function getCompositeOptionDefaultName(index) {
      let n = index + 1;
      let name = '';
      while (n > 0) {
        n -= 1;
        name = String.fromCharCode(65 + n % 26) + name;
        n = Math.floor(n / 26);
      }
      return `옵션 ${name}`;
    }

    function getDefaultCurrentState() {
      return {
        stats: {
          dmg: '',
          critRate: '',
          critDmg: '',
          bossDmg: '',
          normalDmg: '',
          dmgAmp: '',
          basicDmg: '',
          skillDmg: '',
          minDmg: '',
          maxDmg: '',
          atkFlat: '',
          mainStatFlat: '',
          mainStatPct: '',
          atkSpeed: '',
          defPen: '',
          monsterDefense: '',
          skill4thLevel: '',
          allSkillLevel: '',
        },
        charLevel: '',
        basicRatio: '50',
        ratioIsUnknown: false,
        critRateUnder100: false,
        relics: getDefaultRelicsState(),
      };
    }

    function normalizeCurrentState(parsed) {
      const def = getDefaultCurrentState();
      if (!parsed || typeof parsed !== 'object') return def;
      const mergedRelics = getDefaultRelicsState();
      if (parsed.relics && typeof parsed.relics === 'object') {
        for (const r of RELICS) {
          const saved = parsed.relics[r.id];
          if (saved && typeof saved === 'object') {
            const s = Math.min(r.maxStar, Math.max(0, parseInt(saved.star, 10) || 0));
            mergedRelics[r.id] = { equipped: Boolean(saved.equipped), star: s };
          }
        }
      }
      return {
        stats: { ...def.stats, ...(parsed.stats || {}) },
        charLevel: parsed.charLevel !== undefined && parsed.charLevel !== null ? String(parsed.charLevel) : '',
        basicRatio: parsed.ratioIsUnknown ? '50' : parsed.basicRatio !== undefined ? String(parsed.basicRatio) : '50',
        ratioIsUnknown: Boolean(parsed.ratioIsUnknown),
        critRateUnder100: Boolean(parsed.critRateUnder100),
        relics: mergedRelics,
      };
    }

    function cloneCurrentState(src) {
      return normalizeCurrentState(JSON.parse(JSON.stringify(src)));
    }

    let intervalStorageError = '';
    function loadIntervalDeltas() {
      let saved = {};
      try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY_INTERVAL_DELTAS) || '{}');
      } catch (error) {
        intervalStorageError = '기준 단위 저장값을 읽지 못해 기본값을 사용합니다.';
      }
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
      return Object.fromEntries(STATS.map(stat => {
        const value = Number(saved[stat.id]);
        return [stat.id, Number.isFinite(value) && value > 0 ? value : DEFAULT_INTERVAL_DELTAS[stat.id]];
      }));
    }

    let intervalDeltas = loadIntervalDeltas();
    let intervalDeltaInputs = Object.fromEntries(STATS.map(stat => [stat.id, String(intervalDeltas[stat.id])]));
    let presetIntervalSort = 'default';
    let presetCodeInputText = '';
    let presetCodeStatus = '';
    let presetCodeStatusError = false;
    let presetCodeStatusTimer = null;
    let sharedViewSnapshot = null;
    let presetManagementReturnFocus = null;
    let presetManagementRenaming = false;
    let presetManagementNameAccordionOpen = false;
    let activeExampleGuideTab = 'A';
    let pendingModeSliderTransition = null;

    let presetIdSeq = 1;
    function createPreset(name, data) {
      return {
        id: 'preset_' + (presetIdSeq++),
        name: name || '프리셋',
        data: normalizeCurrentState(data),
      };
    }

    function getDefaultPresetsBundle() {
      const p1 = createPreset('프리셋 1', getDefaultCurrentState());
      return {
        activePresetId: p1.id,
        presets: [p1],
      };
    }

    function loadPresetsBundle() {
      try {
        const rawPresets = localStorage.getItem(STORAGE_KEY_PRESETS);
        if (rawPresets) {
          const parsed = JSON.parse(rawPresets);
          if (parsed && Array.isArray(parsed.presets) && parsed.presets.length > 0) {
            const presets = parsed.presets.slice(0, MAX_PRESETS).map((p, idx) => ({
              id: p.id || ('preset_' + (presetIdSeq++)),
              name: (p.name && String(p.name).trim()) ? String(p.name).trim() : `프리셋 ${idx + 1}`,
              data: normalizeCurrentState(p.data),
            }));
            // 기존 ID와 충돌하지 않도록 시퀀스 보정
            for (const p of presets) {
              const m = /^preset_(\d+)$/.exec(p.id);
              if (m) presetIdSeq = Math.max(presetIdSeq, parseInt(m[1], 10) + 1);
            }
            const activeExists = presets.some(p => p.id === parsed.activePresetId);
            return {
              activePresetId: activeExists ? parsed.activePresetId : presets[0].id,
              presets,
            };
          }
        }
        // 기존 v1.4 단일 저장 데이터 자동 마이그레이션 -> 프리셋 1
        const legacyRaw = localStorage.getItem(STORAGE_KEY_STATS);
        const bundle = getDefaultPresetsBundle();
        if (legacyRaw) {
          bundle.presets[0].data = normalizeCurrentState(JSON.parse(legacyRaw));
        }
        return bundle;
      } catch (e) {
        return getDefaultPresetsBundle();
      }
    }

    const initialPresetBundle = loadPresetsBundle();

    const appState = {
      activeTab: 'A',
      openAccordionUid: null,
      formulaOpen: false,
      step2Collapsed: false,
      presetPanelMode: null, // null | 'rename' | 'copy'
      presetNameAccordionOpen: false,
      presetToastMsg: '',
      pendingResetMode: 'current', // 'current' | 'all'
      sharedView: false,
      presetManagementSection: 'stats',
      tabA: {
        mode: 'individual',
        sortMode: 'boss',
        rows: [createRow('', '')],
        options: [
          { uid: 'opt_a', name: '옵션 A', rows: [createRow('', '')] },
        ],
      },
      tabB: {
        optionA: [createRow('', '')],
        optionB: [createRow('', '')],
      },
      tabC: {
        removed: [createRow('', '')],
        added: [createRow('', '')],
      },
      tabD: {
        mode: 'individual',
        baseRows: [createRow('', '')],
        targetRows: [createRow('', '')],
        compositeLeft: [createRow('', '')],
        compositeRight: [createRow('', '')],
      },
      presets: initialPresetBundle.presets,
      activePresetId: initialPresetBundle.activePresetId,
      current: initialPresetBundle.presets.find(p => p.id === initialPresetBundle.activePresetId).data,
    };

    function loadStep1State() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_STEP1));
        if (!saved || typeof saved !== 'object') return;
        const restoreRows = (rows, fallback, allowEmpty = false) => {
          if (!Array.isArray(rows) || (!allowEmpty && !rows.length)) return fallback;
          return rows.map(row => {
            const statId = row && typeof row.statId === 'string' && Object.hasOwn(STAT_MAP, row.statId) ? row.statId : '';
            const value = typeof row?.value === 'string' ? row.value : '';
            return createRow(statId, STAT_MAP[statId]?.isFlat ? formatCommaInput(value) : sanitizeDecimalInput(value));
          });
        };
        if (saved.tabA && typeof saved.tabA === 'object') {
          const tab = saved.tabA;
          appState.tabA.mode = tab.mode === 'composite' ? 'composite' : 'individual';
          appState.tabA.sortMode = tab.sortMode === 'normal' ? 'normal' : 'boss';
          appState.tabA.rows = restoreRows(tab.rows, appState.tabA.rows);
          if (Array.isArray(tab.options) && tab.options.length) {
            appState.tabA.options = tab.options.map((option, index) => ({
              uid: `opt_${optionIdSeq++}`,
              name: typeof option?.name === 'string' ? option.name.slice(0, 18) : getCompositeOptionDefaultName(index),
              rows: restoreRows(option?.rows, [createRow('', '')], true),
            }));
          }
        }
        if (saved.tabC && typeof saved.tabC === 'object') {
          appState.tabC.removed = restoreRows(saved.tabC.removed, appState.tabC.removed, true);
          appState.tabC.added = restoreRows(saved.tabC.added, appState.tabC.added, true);
        }
        if (saved.tabD && typeof saved.tabD === 'object') {
          appState.tabD.mode = saved.tabD.mode === 'composite' ? 'composite' : 'individual';
          for (const key of ['baseRows', 'targetRows', 'compositeLeft', 'compositeRight']) {
            appState.tabD[key] = restoreRows(saved.tabD[key], appState.tabD[key], key !== 'baseRows');
          }
        }
        if (['A', 'C', 'D'].includes(saved.activeTab)) appState.activeTab = saved.activeTab;
      } catch (error) {}
    }

    function saveStep1State() {
      if (appState.sharedView || location.hash.startsWith('#s=')) return;
      try {
        localStorage.setItem(STORAGE_KEY_STEP1, JSON.stringify({
          activeTab: appState.activeTab,
          tabA: appState.tabA,
          tabC: appState.tabC,
          tabD: appState.tabD,
        }));
      } catch (error) {}
    }

    loadStep1State();

    function getActivePreset() {
      return appState.presets.find(p => p.id === appState.activePresetId) || appState.presets[0];
    }

    function saveCurrentState() {
      if (appState.sharedView) return;
      try {
        localStorage.setItem(STORAGE_KEY_PRESETS, JSON.stringify({
          activePresetId: appState.activePresetId,
          presets: appState.presets,
        }));
      } catch (e) {
        // localStorage 사용 불가 환경 무시
      }
    }

    function renameActivePreset(value) {
      const name = String(value || '').trim();
      if (!name || appState.sharedView) return false;
      getActivePreset().name = name;
      saveCurrentState();
      renderPresetBar();
      return true;
    }

    let presetToastTimer = null;
    function showPresetToast(msg) {
      appState.presetToastMsg = msg;
      renderPresetBar();
      if (presetToastTimer) clearTimeout(presetToastTimer);
      presetToastTimer = setTimeout(() => {
        appState.presetToastMsg = '';
        renderPresetBar();
      }, 2400);
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function encodeUtf8Base64Url(value) {
      const bytes = new TextEncoder().encode(value);
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }

    function decodeUtf8Base64Url(value) {
      if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('인코딩 문자가 올바르지 않습니다.');
      const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    }

    function encodePresetCode(name, state) {
      const statValues = CURRENT_STAT_KEYS.map(key => String(state.stats[key] ?? ''));
      while (statValues.length > LEGACY_CURRENT_STAT_COUNT && statValues[statValues.length - 1] === '') statValues.pop();
      const payload = [
        1,
        String(name || '프리셋').slice(0, 40),
        statValues,
        String(state.basicRatio ?? '50'),
        state.ratioIsUnknown ? 1 : 0,
        state.critRateUnder100 ? 1 : 0,
        RELIC_CODEC_ORDER.map(id => {
          const value = state.relics[id] || { equipped: false, star: 0 };
          return [value.equipped ? 1 : 0, value.star];
        }),
      ];
      if (state.charLevel !== '' && state.charLevel !== null && state.charLevel !== undefined) payload.push(String(state.charLevel));
      return `MP2.${encodeUtf8Base64Url(JSON.stringify(payload))}`;
    }

    function decodePresetCode(code) {
      const source = String(code || '').trim();
      if (!source.startsWith('MP2.') || source.length > 12000) throw new Error('프리셋 코드 형식이 올바르지 않습니다.');
      const payload = JSON.parse(decodeUtf8Base64Url(source.slice(4)));
      if (!Array.isArray(payload) || (payload.length !== 7 && payload.length !== 8) || payload[0] !== 1 ||
          typeof payload[1] !== 'string' || !Array.isArray(payload[2]) ||
          payload[2].length < LEGACY_CURRENT_STAT_COUNT || payload[2].length > CURRENT_STAT_KEYS.length || !Array.isArray(payload[6]) ||
          payload[6].length !== RELIC_CODEC_ORDER.length || (payload[4] !== 0 && payload[4] !== 1) ||
          (payload[5] !== 0 && payload[5] !== 1)) {
        throw new Error('지원하지 않는 프리셋 코드입니다.');
      }
      const basicRatio = String(payload[3] ?? '50');
      const charLevel = String(payload[7] ?? '');
      if (charLevel && !/^\d+$/.test(charLevel)) throw new Error('프리셋 코드의 캐릭터 레벨이 올바르지 않습니다.');
      if (!Number.isFinite(parseNum(basicRatio)) || parseNum(basicRatio) < 0 || parseNum(basicRatio) > 100) {
        throw new Error('프리셋 코드의 딜 비중이 올바르지 않습니다.');
      }
      const stats = {};
      CURRENT_STAT_KEYS.forEach((key, index) => {
        const value = String(payload[2][index] ?? '');
        if (value && !Number.isFinite(parseNum(value))) throw new Error('프리셋 코드에 올바르지 않은 스탯 값이 있습니다.');
        stats[key] = value;
      });
      const relics = getDefaultRelicsState();
      RELIC_CODEC_ORDER.forEach((id, index) => {
        const relic = RELIC_MAP[id];
        const entry = payload[6][index];
        if (!Array.isArray(entry) || (entry[0] !== 0 && entry[0] !== 1) || !Number.isFinite(Number(entry[1]))) {
          throw new Error('프리셋 코드의 유물 정보가 올바르지 않습니다.');
        }
        relics[relic.id] = {
          equipped: entry[0] === 1,
          star: Math.min(relic.maxStar, Math.max(0, Math.round(Number(entry[1])))),
        };
      });
      return {
        name: payload[1].trim().slice(0, 40) || '가져온 프리셋',
        data: normalizeCurrentState({
          stats,
          charLevel,
          basicRatio,
          ratioIsUnknown: payload[4] === 1,
          critRateUnder100: payload[5] === 1,
          relics,
        }),
      };
    }

    function serializeLinkRows(rows) {
      return rows
        .filter(row => row && STAT_MAP[row.statId])
        .map(row => [row.statId, String(row.value ?? '')]);
    }

    function buildShareLinkPayload() {
      const payload = { v: 1, t: appState.activeTab, x: null, s: [], r: null, c: appState.current.critRateUnder100 ? 1 : 0, l: [] };
      if (appState.current.charLevel !== '' && appState.current.charLevel !== null && appState.current.charLevel !== undefined) payload.charLevel = String(appState.current.charLevel);
      if (appState.activeTab === 'A') {
        payload.m = appState.tabA.mode === 'composite' ? 'c' : 'i';
        payload.q = appState.tabA.sortMode === 'normal' ? 'n' : 'b';
        payload.x = payload.m === 'c'
          ? appState.tabA.options.map(option => [option.name, serializeLinkRows(option.rows)])
          : serializeLinkRows(appState.tabA.rows);
      } else if (appState.activeTab === 'C') {
        payload.x = [serializeLinkRows(appState.tabC.removed), serializeLinkRows(appState.tabC.added)];
      } else if (appState.activeTab === 'D') {
        payload.m = appState.tabD.mode === 'composite' ? 'c' : 'i';
        payload.x = payload.m === 'c'
          ? [serializeLinkRows(appState.tabD.compositeLeft), serializeLinkRows(appState.tabD.compositeRight)]
          : [serializeLinkRows(appState.tabD.baseRows), serializeLinkRows(appState.tabD.targetRows)];
      }

      const activeRows = getActiveRowsForCurrentTab();
      const requirements = getRequiredCurrentFields(activeRows);
      payload.s = requirements.fields
        .filter(key => String(appState.current.stats[key] ?? '').trim() !== '')
        .map(key => [CURRENT_STAT_KEYS.indexOf(key), String(appState.current.stats[key])]);
      if (requirements.needRatio) {
        payload.r = [String(appState.current.basicRatio ?? '50'), appState.current.ratioIsUnknown ? 1 : 0];
      }
      const relevantIds = getRelevantRelicIds(
        activeRows.filter(row => row && STAT_MAP[row.statId]).map(row => row.statId),
        getEffectiveCurrentState()
      );
      payload.l = relevantIds.map(id => {
        const relic = appState.current.relics[id] || { equipped: false, star: 0 };
        return [RELIC_CODEC_ORDER.indexOf(id), relic.equipped ? 1 : 0, relic.star];
      });
      return payload;
    }

    function decodeShareLinkPayload(encoded) {
      if (encoded.length > 24000) throw new Error('공유 링크 데이터가 너무 큽니다.');
      const payload = JSON.parse(decodeUtf8Base64Url(encoded));
      if (!payload || payload.v !== 1 || !['A', 'C', 'D'].includes(payload.t)) {
        throw new Error('공유 링크 형식이 올바르지 않습니다.');
      }
      const decodeRows = (rows, allowEmpty = false) => {
        if (!Array.isArray(rows) || rows.length > 80) throw new Error('공유 링크의 스탯 목록이 올바르지 않습니다.');
        return rows.map(entry => {
          if (!Array.isArray(entry) || !STAT_MAP[entry[0]]) throw new Error('공유 링크의 스탯 정보가 올바르지 않습니다.');
          const value = String(entry[1] ?? '');
          if (value && !Number.isFinite(parseNum(value))) throw new Error('공유 링크의 수치가 올바르지 않습니다.');
          if (value && parseNum(value) < 0) throw new Error('공유 링크의 수치는 0 이상이어야 합니다.');
          return createRow(entry[0], value);
        });
      };

      if (payload.t === 'A') {
        if (!['i', 'c'].includes(payload.m)) throw new Error('효율 모드 정보가 올바르지 않습니다.');
        appState.tabA.mode = payload.m === 'c' ? 'composite' : 'individual';
        appState.tabA.sortMode = payload.q === 'n' ? 'normal' : 'boss';
        if (payload.m === 'c') {
          if (!Array.isArray(payload.x) || payload.x.length > 40) throw new Error('종합 옵션 목록이 올바르지 않습니다.');
          appState.tabA.options = payload.x.map((entry, index) => {
            if (!Array.isArray(entry) || typeof entry[0] !== 'string') throw new Error('종합 옵션 정보가 올바르지 않습니다.');
            const rows = decodeRows(entry[1]);
            return {
              uid: `shared_opt_${index}`,
              name: entry[0].trim().slice(0, 18) || getCompositeOptionDefaultName(index),
              rows: rows.length ? rows : [createRow('', '')],
            };
          });
          if (!appState.tabA.options.length) {
            appState.tabA.options = [{ uid: 'shared_opt_0', name: '옵션 A', rows: [createRow('', '')] }];
          }
        } else {
          const rows = decodeRows(payload.x);
          appState.tabA.rows = rows.length ? rows : [createRow('', '')];
        }
      } else if (payload.t === 'C') {
        if (!Array.isArray(payload.x) || payload.x.length !== 2) throw new Error('옵션 교체 데이터가 올바르지 않습니다.');
        appState.tabC.removed = decodeRows(payload.x[0]);
        appState.tabC.added = decodeRows(payload.x[1]);
      } else {
        if (!['i', 'c'].includes(payload.m) || !Array.isArray(payload.x) || payload.x.length !== 2) {
          throw new Error('옵션 환산 데이터가 올바르지 않습니다.');
        }
        appState.tabD.mode = payload.m === 'c' ? 'composite' : 'individual';
        if (payload.m === 'c') {
          const left = decodeRows(payload.x[0]);
          const right = decodeRows(payload.x[1]);
          appState.tabD.compositeLeft = left.length ? left : [createRow('', '')];
          appState.tabD.compositeRight = right.length ? right : [createRow('', '')];
        } else {
          const base = decodeRows(payload.x[0]);
          const target = decodeRows(payload.x[1], true);
          appState.tabD.baseRows = base.length ? base : [createRow('', '')];
          appState.tabD.targetRows = target.length ? target : [createRow('', '')];
        }
      }

      const stats = {};
      if (!Array.isArray(payload.s) || payload.s.length > CURRENT_STAT_KEYS.length) throw new Error('현재 스탯 데이터가 올바르지 않습니다.');
      for (const entry of payload.s) {
        if (!Array.isArray(entry) || !Number.isInteger(entry[0]) || !CURRENT_STAT_KEYS[entry[0]]) {
          throw new Error('현재 스탯 데이터가 올바르지 않습니다.');
        }
        const key = CURRENT_STAT_KEYS[entry[0]];
        const value = String(entry[1] ?? '');
        if (value && !Number.isFinite(parseNum(value))) throw new Error('현재 스탯 수치가 올바르지 않습니다.');
        stats[key] = value;
      }
      const relics = getDefaultRelicsState();
      if (!Array.isArray(payload.l) || payload.l.length > RELIC_CODEC_ORDER.length) throw new Error('유물 정보가 올바르지 않습니다.');
      for (const entry of payload.l) {
        if (!Array.isArray(entry) || !Number.isInteger(entry[0]) || !RELIC_CODEC_ORDER[entry[0]] ||
            (entry[1] !== 0 && entry[1] !== 1) || !Number.isFinite(Number(entry[2]))) {
          throw new Error('유물 정보가 올바르지 않습니다.');
        }
        const relic = RELIC_MAP[RELIC_CODEC_ORDER[entry[0]]];
        relics[relic.id] = {
          equipped: entry[1] === 1,
          star: Math.min(relic.maxStar, Math.max(0, Math.round(Number(entry[2])))),
        };
      }
      const ratio = payload.r;
      const charLevel = String(payload.charLevel ?? '');
      if (charLevel && !/^\d+$/.test(charLevel)) throw new Error('캐릭터 레벨이 올바르지 않습니다.');
      const basicRatio = Array.isArray(ratio) ? String(ratio[0]) : '50';
      if (basicRatio && (!Number.isFinite(parseNum(basicRatio)) || parseNum(basicRatio) < 0 || parseNum(basicRatio) > 100)) {
        throw new Error('딜 비중이 올바르지 않습니다.');
      }
      appState.current = normalizeCurrentState({
        stats,
        charLevel,
        basicRatio,
        ratioIsUnknown: Array.isArray(ratio) && ratio[1] === 1,
        critRateUnder100: payload.c === 1,
        relics,
      });
      appState.activeTab = payload.t;
      return true;
    }

    function captureLocalViewSnapshot() {
      const copyRows = rows => rows.map(row => ({ ...row }));
      return {
        activeTab: appState.activeTab,
        scrollY: window.scrollY,
        tabA: {
          mode: appState.tabA.mode,
          sortMode: appState.tabA.sortMode,
          rows: copyRows(appState.tabA.rows),
          options: appState.tabA.options.map(option => ({ ...option, rows: copyRows(option.rows) })),
        },
        tabB: { optionA: copyRows(appState.tabB.optionA), optionB: copyRows(appState.tabB.optionB) },
        tabC: {
          removed: copyRows(appState.tabC.removed),
          added: copyRows(appState.tabC.added),
        },
        tabD: {
          mode: appState.tabD.mode,
          baseRows: copyRows(appState.tabD.baseRows),
          targetRows: copyRows(appState.tabD.targetRows),
          compositeLeft: copyRows(appState.tabD.compositeLeft),
          compositeRight: copyRows(appState.tabD.compositeRight),
        },
        presets: appState.presets.map(preset => ({ ...preset, data: cloneCurrentState(preset.data) })),
        activePresetId: appState.activePresetId,
        step2Collapsed: appState.step2Collapsed,
      };
    }

    function restoreLocalViewSnapshot(render = true) {
      if (!sharedViewSnapshot) return;
      const snapshot = sharedViewSnapshot;
      const scrollY = Number.isFinite(snapshot.scrollY) ? snapshot.scrollY : window.scrollY;
      appState.activeTab = snapshot.activeTab;
      appState.tabA = snapshot.tabA;
      appState.tabB = snapshot.tabB;
      appState.tabC = snapshot.tabC;
      appState.tabD = snapshot.tabD;
      appState.presets = snapshot.presets;
      appState.activePresetId = snapshot.activePresetId;
      appState.current = getActivePreset().data;
      appState.step2Collapsed = snapshot.step2Collapsed;
      appState.sharedView = false;
      appState.presetPanelMode = null;
      appState.presetManagementSection = 'stats';
      sharedViewSnapshot = null;
      document.getElementById('shared-view-banner').classList.add('hidden');
      if (render) {
        history.replaceState(null, '', getRouteUrl(getCurrentTabHash()));
        syncRouteView();
        requestAnimationFrame(() => {
          window.scrollTo(0, scrollY);
          requestAnimationFrame(updateStickyTabState);
        });
      }
    }

    function enterSharedViewFromHash() {
      const hash = location.hash;
      if (!hash.startsWith('#s=')) return false;
      try {
        if (!sharedViewSnapshot) sharedViewSnapshot = captureLocalViewSnapshot();
        decodeShareLinkPayload(hash.slice(3));
        appState.sharedView = true;
        return true;
      } catch (error) {
        if (sharedViewSnapshot) restoreLocalViewSnapshot(false);
        const banner = document.getElementById('shared-view-banner');
        const message = document.getElementById('shared-view-message');
        message.textContent = '공유 링크를 복원하지 못했습니다. 내 저장 데이터로 표시합니다.';
        banner.classList.remove('hidden');
        document.getElementById('btn-return-to-my-data').classList.add('hidden');
        setTimeout(() => banner.classList.add('hidden'), 5000);
        return false;
      }
    }

    function resetTabInputs(tab) {
      if (tab === 'A') {
        appState.tabA.rows = [createRow('', '')];
        appState.tabA.options = [
          { uid: 'opt_a', name: '옵션 A', rows: [createRow('', '')] },
        ];
      } else if (tab === 'B') {
        appState.tabB.optionA = [createRow('', '')];
        appState.tabB.optionB = [createRow('', '')];
      } else if (tab === 'C') {
        appState.tabC.removed = [createRow('', '')];
        appState.tabC.added = [createRow('', '')];
      } else if (tab === 'D') {
        appState.tabD.baseRows = [createRow('', '')];
        appState.tabD.targetRows = [createRow('', '')];
        appState.tabD.compositeLeft = [createRow('', '')];
        appState.tabD.compositeRight = [createRow('', '')];
      }
    }

    /* =========================================================================
       3. 숫자 파싱 및 포맷팅 유틸리티
    ========================================================================= */
    function getActiveRowsForCurrentTab() {
      if (appState.activeTab === 'A') {
        return appState.tabA.mode === 'composite'
          ? appState.tabA.options.flatMap(option => option.rows)
          : appState.tabA.rows;
      }
      if (appState.activeTab === 'B') return [...appState.tabB.optionA, ...appState.tabB.optionB];
      if (appState.activeTab === 'C') return [...appState.tabC.removed, ...appState.tabC.added];
      return appState.tabD.mode === 'composite'
        ? [...appState.tabD.compositeLeft, ...appState.tabD.compositeRight]
        : [...appState.tabD.baseRows, ...appState.tabD.targetRows];
    }

    /**
     * 현재 탭에 크리티컬 확률 %가 계산 대상으로 포함되거나,
     * 순환의 고리 장착으로 현재 크리티컬 확률 입력란이 표시되는 경우
     * 입력된 현재 크리티컬 확률을 크리티컬 데미지 계산·역산에도 일관 적용
     */
    function getEffectiveCurrentState() {
      const currentStats = Object.fromEntries(
        Object.entries(appState.current.stats || {}).map(([statId, value]) => [
          statId,
          value ?? '',
        ])
      );
      const currentState = {
        ...appState.current,
        stats: currentStats,
        basicRatio: appState.current.basicRatio ?? '',
      };
      const activeRows = getActiveRowsForCurrentTab();
      const ringEq = currentState.relics.ringOfCycle.equipped;
      const hasCRFieldInTab = activeRows.some(r =>
        r && (
          r.statId === 'critRate' ||
          (ringEq && (r.statId === 'basicDmg' || r.statId === 'skillDmg'))
        )
      );
      const hasCritDmgTarget = activeRows.some(r => r && r.statId === 'critDmg');
      const hasPresetCritRate = Number.isFinite(parseNum(currentStats.critRate));
      if ((hasCRFieldInTab || (hasCritDmgTarget && hasPresetCritRate)) && !currentState.critRateUnder100) {
        return { ...currentState, critRateUnder100: true };
      }
      return currentState;
    }

    function getActiveRelicIds(rows) {
      const active = new Set();
      const ids = new Set(rows.filter(r => r && r.statId && STAT_MAP[r.statId]).map(r => r.statId));
      const rel = appState.current.relics;
      const hasPresetCritRate = Number.isFinite(parseNum(appState.current.stats.critRate));
      const effUnder100 = appState.current.critRateUnder100 || ids.has('critRate') ||
        (ids.has('critDmg') && hasPresetCritRate) ||
        (rel.ringOfCycle.equipped && (ids.has('basicDmg') || ids.has('skillDmg')));

      if (rel.helenaGloves.equipped && ids.has('atkSpeed')) active.add('helenaGloves');
      if (rel.bottleOfEmotion.equipped && ids.has('atkSpeed')) active.add('bottleOfEmotion');
      if (rel.ancientBook.equipped && (ids.has('critRate') || (ids.has('critDmg') && rel.ringOfCycle.equipped && effUnder100))) {
        active.add('ancientBook');
      }
      if (rel.ringOfCycle.equipped && (ids.has('critRate') || ids.has('basicDmg') || ids.has('skillDmg') || (ids.has('critDmg') && effUnder100))) {
        active.add('ringOfCycle');
      }
      if (rel.hexNecklace.equipped && ids.has('dmg')) active.add('hexNecklace');
      return active;
    }

    function getRequiredCurrentFields(rows) {
      const fields = new Set();
      let needRatio = false;
      let hasAnyStat = false;
      let onlyFinalDmg = true;
      let needCharLevel = false;
      let needSkillLevels = false;
      let minCharLevel = 1;
      const rel = appState.current.relics;

      for (const r of rows) {
        if (!r || !r.statId || !STAT_MAP[r.statId]) continue;
        hasAnyStat = true;
        if (r.statId !== 'finalDmg') onlyFinalDmg = false;

        if (STAT_MAP[r.statId].baseStat) {
          needCharLevel = true;
          if (r.statId === 'mainStatPctPer4Levels') minCharLevel = 4;
        }
        if (r.statId === 'skill4thLevel' || r.statId === 'allSkillLevel') {
          needCharLevel = true;
          needSkillLevels = true;
          fields.add('skill4thLevel');
          fields.add('allSkillLevel');
        }
        switch (STAT_MAP[r.statId].baseStat || r.statId) {
          case 'dmg': fields.add('dmg'); break;
          case 'critRate':
            fields.add('critRate');
            fields.add('critDmg');
            if (rel.ringOfCycle.equipped) {
              fields.add('basicDmg');
              fields.add('skillDmg');
              needRatio = true;
            }
            break;
          case 'critDmg':
            fields.add('critDmg');
            if (appState.current.critRateUnder100 ||
                Number.isFinite(parseNum(appState.current.stats.critRate))) {
              fields.add('critRate');
            }
            break;
          case 'bossDmg': fields.add('bossDmg'); break;
          case 'normalDmg': fields.add('normalDmg'); break;
          case 'dmgAmp': fields.add('dmgAmp'); break;
          case 'basicDmg':
            fields.add('basicDmg');
            if (rel.ringOfCycle.equipped) fields.add('critRate');
            needRatio = true;
            break;
          case 'skillDmg':
            fields.add('skillDmg');
            if (rel.ringOfCycle.equipped) fields.add('critRate');
            needRatio = true;
            break;
          case 'minDmg':
          case 'maxDmg':
            fields.add('minDmg');
            fields.add('maxDmg');
            break;
          case 'atkFlat':
            fields.add('atkFlat');
            break;
          case 'mainStatPct':
          case 'mainStatFlat':
            fields.add('atkFlat');
            fields.add('mainStatFlat');
            fields.add('mainStatPct');
            break;
          case 'atkSpeed':
            fields.add('atkSpeed');
            if (rel.helenaGloves.equipped) {
              fields.add('minDmg');
              fields.add('maxDmg');
            }
            break;
          case 'defPen':
            fields.add('defPen');
            fields.add('monsterDefense');
            break;
          case 'finalDmg':
            break;
        }
      }

      const orderedKeys = Object.keys(CURRENT_FIELD_META).filter(k => fields.has(k));
      return {
        fields: orderedKeys,
        needCharLevel,
        needSkillLevels,
        minCharLevel,
        needRatio,
        hasAnyStat,
        onlyFinalDmg: hasAnyStat && onlyFinalDmg,
      };
    }

    function getMissingRequiredCurrentFields(rows) {
      const required = getRequiredCurrentFields(rows);
      const missing = required.fields.filter(key =>
        Number.isNaN(parseNum(appState.current.stats[key]))
      );
      const charLevel = parseNum(appState.current.charLevel);
      if (required.needCharLevel && (!Number.isInteger(charLevel) || (!required.needSkillLevels && charLevel < required.minCharLevel))) {
        missing.unshift('charLevel');
      }
      if (required.needRatio && !appState.current.ratioIsUnknown &&
          Number.isNaN(parseNum(appState.current.basicRatio))) {
        missing.push('기본 공격 : 스킬 딜 비중');
      }
      return missing;
    }

    function getComplementaryDamageRatio(value) {
      const parsed = parseNum(value);
      return Number.isFinite(parsed) ? String(100 - parsed) : '';
    }

    function renderDamageRatioChoices(disabled = false) {
      const current = parseNum(appState.current.basicRatio);
      const choices = [
        { value: 60, label: '기공 위주', ratio: '60:40' },
        { value: 50, label: '모름', ratio: '50:50' },
        { value: 40, label: '스킬 위주', ratio: '40:60' },
      ];
      return `<div class="ratio-segments" role="group" aria-label="기본 공격·스킬 비중 빠른 선택">${choices.map(choice => `
        <button type="button" class="ratio-segment ${current === choice.value ? 'active' : ''}" data-ratio-choice="${choice.value}" aria-pressed="${current === choice.value}" ${disabled ? 'disabled' : ''}><span>${choice.label}</span><span class="ratio-segment-value">(${choice.ratio})</span></button>
      `).join('')}</div>`;
    }

    function syncDamageRatioControls(editingInput = null) {
      const basicRatio = String(appState.current.basicRatio ?? '');
      const skillRatio = getComplementaryDamageRatio(basicRatio);
      [['input-basic-ratio', basicRatio], ['management-basic-ratio', basicRatio], ['input-skill-ratio', skillRatio], ['management-skill-ratio', skillRatio]].forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input && input !== editingInput && input.value !== value) input.value = value;
        input?.removeAttribute('aria-invalid');
      });
      const current = parseNum(basicRatio);
      document.querySelectorAll('[data-ratio-choice]').forEach(button => {
        const active = Number(button.dataset.ratioChoice) === current;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    function selectDamageRatio(value) {
      appState.current.basicRatio = String(value);
      appState.current.ratioIsUnknown = value === 50;
      syncDamageRatioControls();
      saveCurrentState();
      updatePresetIntervalResults();
      updatePresetIntervalOrdering();
      renderStep3();
    }

    function updateDamageRatioFromInput(input, side) {
      const raw = input.value.trim();
      let cleaned = sanitizeDecimalInput(raw);
      let value = parseNum(cleaned);
      if (raw.startsWith('-') || !Number.isFinite(value) || value < 0) {
        input.setAttribute('aria-invalid', 'true');
        return false;
      }
      if (value > 100) {
        cleaned = '100';
        value = 100;
      }
      if (input.value !== cleaned) input.value = cleaned;

      const basicRatio = side === 'basic' ? cleaned : String(100 - value);
      appState.current.basicRatio = basicRatio;
      appState.current.ratioIsUnknown = false;
      syncDamageRatioControls(input);
      saveCurrentState();
      updatePresetIntervalResults();
      renderStep3();
      return true;
    }

    function restoreInvalidDamageRatio(input, side) {
      if (input.getAttribute('aria-invalid') !== 'true') return;
      const basicRatio = appState.current.basicRatio ?? '50';
      input.value = side === 'basic' ? basicRatio : getComplementaryDamageRatio(basicRatio);
      input.removeAttribute('aria-invalid');
    }

    /* =========================================================================
       5. 통합 정밀 DPS 계산 엔진 (유물 5종 연동 포함)
       mode: 'default' | 'boss' | 'normal'
       options: { necklaceStack: 0 | 3 }
    ========================================================================= */
    function renderMiniRelicIconHTML(relicId) {
      const r = RELIC_MAP[relicId];
      if (!r) return '';
      return `<span class="mini-relic-icon" title="${r.name}"><img src="${r.img}" alt="${r.shortName}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span style="display:none;">${r.fallback}</span></span>`;
    }

    function renderAppliedRelicsHTML(appliedRelics, isRange, asSpan = false) {
      const ids = Array.isArray(appliedRelics) ? appliedRelics : [];
      const otherIds = RELICS.map(r => r.id).filter(id => id !== 'hexNecklace' && ids.includes(id));
      const hasNeck = Boolean(isRange);
      if (!hasNeck && otherIds.length === 0) return '';

      const tag = asSpan ? 'span' : 'div';
      if (hasNeck && otherIds.length === 0) {
        return `<${tag} class="result-relic-row">${renderMiniRelicIconHTML('hexNecklace')}<span>0~3 스택</span></${tag}>`;
      }
      if (!hasNeck && otherIds.length > 0) {
        return `<${tag} class="result-relic-row">${otherIds.map(renderMiniRelicIconHTML).join('')}<span>효과 포함</span></${tag}>`;
      }
      return `<${tag} class="result-relic-row">${renderMiniRelicIconHTML('hexNecklace')}${otherIds.map(renderMiniRelicIconHTML).join('')}<span>0~3 스택 · 효과 포함</span></${tag}>`;
    }

    function getEquippedRelicsList() {
      const relState = appState.current.relics || getDefaultRelicsState();
      return RELICS
        .filter(r => relState[r.id] && relState[r.id].equipped)
        .map(r => ({ id: r.id, star: relState[r.id].star, shortName: r.shortName }));
    }

    function renderOnePctRefBoxHTML() { return ''; }

    /* =========================================================================
       5-3. 1:1 스탯 환산비 (B·C) & 교체 손익분기점 역산 (C)
    ========================================================================= */
    function renderRatioRefBoxHTML() {
      const effectiveCurrent = getEffectiveCurrentState();
      if (appState.activeTab === 'B') {
        if (appState.tabB.optionA.length !== 1 || appState.tabB.optionB.length !== 1) return '';
        const statIdA = appState.tabB.optionA[0].statId;
        const statIdB = appState.tabB.optionB[0].statId;
        if (!statIdA || !statIdB || !STAT_MAP[statIdA] || !STAT_MAP[statIdB]) return '';

        const ratioInfo = calcOneToOneRatio(statIdA, statIdB, effectiveCurrent);
        if (!ratioInfo) return '';

        const rightValStr = ratioInfo.isRange
          ? `${formatValueRange(ratioInfo.ratio, ratioInfo.ratio3, ratioInfo.rightUnit)} (${renderMiniRelicIconHTML('hexNecklace')} 0~3 스택)`
          : `${formatRefValue(ratioInfo.ratio)}${ratioInfo.rightUnit}`;

        return `
          <div class="ref-ratio-box">
            <div class="ref-ratio-title">참고: 현재 스탯 기준 1:1 환산비</div>
            <ul class="ref-ratio-list">
              <li class="ref-ratio-item">
                <span>
                  ${ratioInfo.leftLabel} <strong class="ref-ratio-val tabular-nums">1${ratioInfo.leftUnit}</strong>
                  ≈ ${ratioInfo.rightLabel} <strong class="ref-ratio-val tabular-nums">${rightValStr}</strong>
                </span>
              </li>
            </ul>
          </div>
        `;
      }

      if (appState.activeTab === 'C') {
        if (appState.tabC.removed.length !== 1 || appState.tabC.added.length !== 1) return '';
        const remRow = appState.tabC.removed[0];
        const addRow = appState.tabC.added[0];
        if (!remRow.statId || !addRow.statId || !STAT_MAP[remRow.statId] || !STAT_MAP[addRow.statId]) return '';
        if (remRow.statId === addRow.statId || isBossNormalPair(remRow.statId, addRow.statId)) return '';

        const ratioInfo = calcOneToOneRatio(remRow.statId, addRow.statId, effectiveCurrent);
        const breakEven = calcBreakEven(remRow, addRow.statId, effectiveCurrent);
        if (!ratioInfo && !breakEven) return '';

        const lines = [];
        if (ratioInfo) {
          const rightValStr = ratioInfo.isRange
            ? `${formatValueRange(ratioInfo.ratio, ratioInfo.ratio3, ratioInfo.rightUnit)} (${renderMiniRelicIconHTML('hexNecklace')} 0~3 스택)`
            : `${formatRefValue(ratioInfo.ratio)}${ratioInfo.rightUnit}`;
          lines.push(`
            <li class="ref-ratio-item">
              <span>
                현재 스탯 기준(소량): ${ratioInfo.leftLabel} <strong class="ref-ratio-val tabular-nums">1${ratioInfo.leftUnit}</strong>
                ≈ ${ratioInfo.rightLabel} <strong class="ref-ratio-val tabular-nums">${rightValStr}</strong>
              </span>
            </li>
          `);
        }
        if (breakEven) {
          const beValStr = breakEven.isRange
            ? `${formatValueRange(breakEven.value, breakEven.value3, breakEven.addUnit)} (${renderMiniRelicIconHTML('hexNecklace')} 0~3 스택)`
            : `${formatRefValue(breakEven.value)}${breakEven.addUnit}`;
          lines.push(`
            <li class="ref-ratio-item">
              <span>
                빠지는 ${breakEven.remLabel} <strong class="ref-ratio-val tabular-nums">${formatRefValue(breakEven.remVal)}${breakEven.remUnit}</strong> 상쇄 기준 →
                ${breakEven.ok
                  ? `${breakEven.addLabel} 최소 <strong class="ref-breakeven-val tabular-nums">${beValStr}</strong> 필요`
                  : `${breakEven.addLabel}: <span class="ref-one-pct-unavail">${breakEven.reason}</span>`
                }
              </span>
            </li>
          `);
        }

        return `
          <div class="ref-ratio-box">
            <div class="ref-ratio-title">참고: 1:1 환산비 및 교체 손익분기점</div>
            <ul class="ref-ratio-list">
              ${lines.join('')}
            </ul>
          </div>
        `;
      }

      return '';
    }

    /* =========================================================================
       6. 컨텍스트 경고 & 계산 과정 아코디언
    ========================================================================= */
    function getContextualWarnings(activeIds, options = {}) {
      const { splitMode = false } = options;
      const warnings = [];

      if ((activeIds.has('basicDmg') || activeIds.has('skillDmg')) && appState.current.ratioIsUnknown) {
        warnings.push('기본 공격 : 스킬 딜 비중을 임의(50% : 50%)로 적용하여 실제 세팅과 차이가 있을 수 있습니다.');
      }

      const hasBoss = activeIds.has('bossDmg');
      const hasNormal = activeIds.has('normalDmg');
      if (hasBoss && hasNormal) {
        if (splitMode) {
          warnings.push('보스 몬스터 데미지와 일반 몬스터 데미지는 동시 적용되지 않아 결과를 분리 표기했습니다. (PVP에는 두 스탯 모두 적용되지 않습니다.)');
        } else {
          warnings.push('보스 몬스터 데미지와 일반 몬스터 데미지는 적용 대상이 달라 동시 적용되지 않습니다. 각 대상 기준 효율을 참고용으로 비교/환산한 결과입니다. (PVP 미적용)');
        }
      } else if (hasBoss) {
        warnings.push('보스 몬스터 대상 결과입니다. (일반 몬스터 및 PVP에는 보스 몬스터 데미지가 적용되지 않습니다.)');
      } else if (hasNormal) {
        warnings.push('일반 몬스터 대상 결과입니다. (보스 몬스터 및 PVP에는 일반 몬스터 데미지가 적용되지 않습니다.)');
      }

      return warnings;
    }

    let currentWarnings = [];

    function getWarningShortLabel(msg) {
      const s = String(msg || '');
      if (s.includes('순환의 고리') && s.includes('경계 전환')) return '순환의 고리 전환';
      if (s.includes('크리티컬 확률') || s.includes('크리티컬 데미지')) return '크확 구간';
      if (s.includes('최소 데미지 배율') || s.includes('최소 배율')) return '최소·최대 배율';
      if (s.includes('기본 공격 : 스킬 딜 비중')) return '딜 비중 임의';
      if (s.includes('보스 몬스터') && s.includes('일반 몬스터')) return '보스·일반 구분';
      if (s.includes('보스 몬스터 대상')) return '보스 대상';
      if (s.includes('일반 몬스터 대상')) return '일반몹 대상';
      return '';
    }

    function renderWarningsHTML(warnings) {
      const all = Array.isArray(warnings) ? warnings.filter(Boolean) : [];
      const skillNotes = [...new Set(all.filter(message => message.startsWith('※ Lv.105~135')))];
      const list = all.filter(message => !message.startsWith('※ Lv.105~135'));
      currentWarnings = list;
      if (!list.length && !skillNotes.length) return '';

      const tags = [...new Set(list.map(getWarningShortLabel).filter(Boolean))];
      const tagsHTML = tags.length > 0
        ? `<span class="warning-trigger-tags">(${tags.join(' · ')})</span>`
        : '';

      return `
        ${list.length ? `
        <button type="button" class="warning-trigger-btn" data-open-warnings-modal aria-haspopup="dialog">
          <span class="warning-trigger-left">
            <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span class="warning-trigger-title">주의사항 ${list.length}건</span>
            ${tagsHTML}
          </span>
          <span class="warning-trigger-action">
            <span>확인</span>
            <svg fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </button>
        ` : ''}
        ${skillNotes.map(message => `<p class="skill-model-note">${escapeHTML(message)}</p>`).join('')}
      `;
    }

    function renderRelicNoticesHTML(activeIds, effectiveCurrent) {
      const rel = effectiveCurrent.relics || getDefaultRelicsState();
      const lines = [];

      if (rel.hexNecklace.equipped && activeIds.has('dmg')) {
        lines.push(`육각 수정 목걸이 ⭐${rel.hexNecklace.star}: 스택에 따라 데미지 % 효율이 증가하므로, 0스택~3스택 대응 수치 범위로 표기됩니다.`);
      }

      const ringRelevant = rel.ringOfCycle.equipped && (
        activeIds.has('critRate') ||
        activeIds.has('basicDmg') ||
        activeIds.has('skillDmg') ||
        (activeIds.has('critDmg') && Boolean(effectiveCurrent.critRateUnder100))
      );
      if (ringRelevant) {
        const currCR = parseNum(effectiveCurrent.stats.critRate);
        if (!Number.isNaN(currCR) && currCR >= 0) {
          const rStar = rel.ringOfCycle.star;
          const r0 = getRingEffect(currCR, rStar, true);
          let effectText = '';
          if (currCR < 100) {
            effectText = `크확 +${fmtNum(r0.crBonus)}%`;
          } else if (r0.basicBonus > 0) {
            effectText = `스킬 데미지 +${fmtNum(r0.skillBonus)}% · 기공뎀 +${fmtNum(r0.basicBonus)}%`;
          } else {
            effectText = `스킬 데미지 +${fmtNum(r0.skillBonus)}%`;
          }
          lines.push(`순환의 고리 ⭐${rStar} 발동 기준: 프리셋 대비 고리 효과가 적용(5초 이후)된 [${effectText}] 스탯 기준으로 계산됩니다.`);
        }
      }

      if (lines.length === 0) return '';

      return `
        <div class="relic-notice-box" role="note">
          <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div class="relic-notice-lines">
            ${lines.map(line => `<p>${line}</p>`).join('')}
          </div>
        </div>
      `;
    }

    function renderFormulaStepHTML(step) {
      const template = document.createElement('template');
      template.innerHTML = step;
      const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
      const helpTargets = [
        { label: '스킬 레벨 근사 모델', target: 'about-skill-level-model', description: '스킬 레벨 근사 계산 안내 보기' },
        { label: '공격속도 근사 가중치 ×0.8', target: 'about-approx-weights', description: '공격 속도 근사 가중치 안내 보기' },
        { label: '주스탯 근사 가중치 ×0.975', target: 'about-approx-weights', description: '주스탯 근사 가중치 안내 보기' },
      ];
      let textNode;
      while ((textNode = walker.nextNode())) {
        for (const help of helpTargets) {
          const index = textNode.data.indexOf(help.label);
          if (index < 0) continue;
          const remainder = textNode.splitText(index + help.label.length);
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'step-help-btn';
          button.dataset.aboutTarget = help.target;
          button.setAttribute('aria-label', help.description);
          button.title = help.description;
          button.textContent = '?';
          remainder.parentNode.insertBefore(button, remainder);
          break;
        }
      }
      return template.innerHTML;
    }

    function renderFormulaAccordionHTML(sections) {
      const validSections = sections.filter(s => s.steps && s.steps.length > 0);
      if (!validSections.length) return '';
      const isOpen = appState.formulaOpen;
      return `
        <div class="formula-wrap">
          <button type="button" id="btn-toggle-formula" class="formula-toggle ${isOpen ? 'open' : ''}">
            <span>계산 과정 보기</span>
            <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div id="formula-panel" class="formula-panel ${isOpen ? 'open' : ''}">
            <div class="formula-content tabular-nums">
              ${validSections.map(sec => `
                <div>
                  ${sec.title ? `<div class="formula-sec-title">${sec.title}</div>` : ''}
                  <ul class="formula-list">
                    ${sec.steps.map(st => `<li>${renderFormulaStepHTML(st)}</li>`).join('')}
                  </ul>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* =========================================================================
       7. 아코디언 스탯 행 & 구분자(OR / +) 렌더링
    ========================================================================= */
    function renderStatRowHTML(row, options = {}) {
      const { canRemove = false, listKey = '', hideValueInput = false } = options;
      const stat = row.statId ? STAT_MAP[row.statId] : null;
      const isOpen = appState.openAccordionUid === row.uid;

      return `
        <div class="stat-row" data-uid="${row.uid}" data-list="${listKey}">
          <div class="stat-row-top">
            <button
              type="button"
              class="accordion-trigger ${isOpen ? 'open' : ''} ${stat ? '' : 'placeholder'}"
              data-uid="${row.uid}"
            >
              <span class="label-text ${isSpecialPotentialStat(stat) ? 'unique-potential-name' : ''}">${stat ? stat.name : '스탯을 선택하세요'}</span>
              <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            ${!hideValueInput ? `
              <div class="input-wrap">
                <input
                  type="text"
                  inputmode="decimal"
                  class="row-value-input hc-input tabular-nums ${stat && stat.unit ? 'has-unit' : ''}"
                  data-uid="${row.uid}"
                  data-list="${listKey}"
                  data-flat="${stat && stat.isFlat ? '1' : '0'}"
                  value="${row.value}"
                  placeholder="0"
                />
                ${stat && stat.unit ? `<span class="input-unit">${stat.unit}</span>` : ''}
              </div>
            ` : ''}

            ${canRemove ? `
              <button
                type="button"
                class="btn-remove-row"
                data-uid="${row.uid}"
                data-list="${listKey}"
                aria-label="행 삭제"
              >
                <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            ` : ''}
          </div>

          <div class="accordion-panel-wrap ${isOpen ? 'open' : ''}">
            <div class="accordion-panel ${isOpen ? 'open' : ''}">
              <div class="accordion-panel-inner">
                ${STATS.map(s => {
                  const selected = s.id === row.statId;
                  return `
                    ${s.id === 'mainStatPerLevel' ? '<div class="unique-potential-heading">고유/특수 옵션</div>' : ''}
                    <button
                      type="button"
                      class="accordion-option ${selected ? 'selected' : ''}"
                      data-uid="${row.uid}"
                      data-list="${listKey}"
                      data-stat="${s.id}"
                    >
                      <span class="${isSpecialPotentialStat(s) ? 'unique-potential-name' : ''}">${s.name}</span>
                      ${selected ? `
                        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function renderRowsWithConnector(rows, options = {}) {
      const { connector = 'PLUS', canRemove = false, listKey = '', hideValueInput = false } = options;
      const badgeClass = connector === 'OR' ? 'op-or' : 'op-plus';
      const badgeText = connector === 'OR' ? 'OR' : '+';

      return rows.map((r, idx) => {
        const rowHtml = renderStatRowHTML(r, { canRemove, listKey, hideValueInput });
        if (idx === 0) return rowHtml;
        return `
          <div class="row-connector" aria-hidden="true">
            <span class="connector-badge ${badgeClass}">${badgeText}</span>
          </div>
          ${rowHtml}
        `;
      }).join('');
    }

    /* =========================================================================
       8. 탭 가이드 & Step 1 렌더링 (A / B / C / D)
    ========================================================================= */
    function renderTabGuide() {
      const guide = TAB_GUIDES[appState.activeTab];
      const el = document.getElementById('tab-guide-container');
      el.innerHTML = `
        <div class="tab-guide-heading">
          <p class="tab-guide-desc">${guide.desc}</p>
          <button type="button" class="btn btn-sm btn-tab-guide-help" id="btn-tab-guide-help" title="활용 예시 보기" aria-label="활용 예시 보기">
            ?
          </button>
        </div>
        <div class="tab-guide-usage">
          <span class="usage-badge">용도</span>
          <span>${guide.usage}</span>
        </div>
      `;
    }

    function renderScenarioGuideCards() {
      const content = document.getElementById('scenario-guide-content');
      if (!content) return;
      const guide = {
        A: ['효율 계산/비교', 'about-eff'],
        C: ['옵션 교체', 'about-swap'],
        D: ['옵션 환산', 'about-conv'],
      }[activeExampleGuideTab];
      const guideButton = document.getElementById('btn-scenario-guide-about');
      guideButton.textContent = `${guide[0]} 가이드 보기 →`;
      guideButton.dataset.aboutTarget = guide[1];
      document.querySelectorAll('[data-example-tab]').forEach(button => {
        const active = button.dataset.exampleTab === activeExampleGuideTab;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', String(active));
      });
      const scenarios = EXAMPLE_SCENARIOS.filter(scenario => scenario.tab === activeExampleGuideTab);
      content.innerHTML = scenarios.map(scenario => `
        <article class="scenario-example-card">
          <div class="scenario-example-copy">
            <h3>${escapeHTML(scenario.title)}</h3>
            <p>${escapeHTML(scenario.description)}</p>
          </div>
        </article>
      `).join('');
      content.scrollTop = 0;
      bindScrollBounceArea(content);
    }

    function openScenarioGuideModal() {
      activeExampleGuideTab = appState.activeTab;
      renderScenarioGuideCards();
      document.getElementById('scenario-guide-modal').classList.add('open');
      bindScrollBounceArea(document.getElementById('scenario-guide-content'));
      updateFloatingResultChip();
    }

    function closeScenarioGuideModal() {
      document.getElementById('scenario-guide-modal').classList.remove('open');
      updateFloatingResultChip();
    }

    function renderCritRateToggleHTML() {
      const activeRows = getActiveRowsForCurrentTab();
      const hasCritDmg = activeRows.some(r => r && r.statId === 'critDmg');
      const hasCritRate = activeRows.some(r => r && r.statId === 'critRate');
      const ringNeedsCR = appState.current.relics.ringOfCycle.equipped &&
        activeRows.some(r => r && (r.statId === 'basicDmg' || r.statId === 'skillDmg'));
      const hasPresetCritRate = Number.isFinite(parseNum(appState.current.stats.critRate));
      if (!hasCritDmg || hasCritRate || ringNeedsCR || hasPresetCritRate) return '';

      const isOn = Boolean(appState.current.critRateUnder100);
      return `
        <div class="crit-toggle-bar">
          <span class="crit-toggle-text">
            크리티컬 데미지는 기본적으로 <strong>크리티컬 확률 100% 이상</strong>을 전제로 계산합니다.
          </span>
          <button
            type="button"
            id="btn-toggle-crit-under100"
            class="crit-toggle-btn ${isOn ? 'active' : ''}"
            aria-pressed="${isOn ? 'true' : 'false'}"
          >
            <span>크확 100% 미만 직접 입력</span>
            <span class="toggle-pill" aria-hidden="true"></span>
          </button>
        </div>
      `;
    }

    function renderStep1() {
      saveStep1State();
      const titleEl = document.getElementById('step1-title');
      const subEl = document.getElementById('step1-subtitle');
      const container = document.getElementById('step1-container');

      if (appState.activeTab === 'A') {
        const composite = appState.tabA.mode === 'composite';
        titleEl.textContent = '효율 계산/비교 대상 입력';
        subEl.textContent = composite ? '복수 스탯 합산 옵션 순위' : '신규 획득 기준 · 여러 스탯 추가 시 순위 정렬';
        const modeToggle = `
          <div class="mode-segment" data-mode-segment="A" data-active-mode="${composite ? 'composite' : 'individual'}" role="group" aria-label="효율 계산 모드">
            <span class="mode-segment-slider" aria-hidden="true"></span>
            <button type="button" class="mode-segment-btn ${composite ? '' : 'active'}" data-mode-target="A" data-mode="individual">개별 스탯</button>
            <button type="button" class="mode-segment-btn ${composite ? 'active' : ''}" data-mode-target="A" data-mode="composite">종합 옵션</button>
          </div>
        `;
        if (!composite) {
          container.innerHTML = `
            ${modeToggle}
            <div class="group-panel panel-blue">
              <div class="group-header">
                <span class="group-title title-blue">계산할 스탯 (개별 효율 · OR)</span>
                <button type="button" class="btn-add-row blue" data-list="A">+ 스탯 추가</button>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabA.rows, {
                  connector: 'OR',
                  canRemove: appState.tabA.rows.length > 1,
                  listKey: 'A',
                })}
              </div>
            </div>
          `;
        } else {
          container.innerHTML = `
            ${modeToggle}
            <div class="composite-options">
              ${appState.tabA.options.map((option, idx) => `
                <div class="group-panel ${idx % 2 ? 'panel-green' : 'panel-blue'} composite-option" data-option-uid="${option.uid}">
                  <div class="group-header composite-option-header">
                    <input class="composite-option-name" aria-label="옵션 이름" maxlength="18" value="${escapeHTML(option.name)}" data-option-name="${option.uid}">
                    <div class="composite-option-actions">
                      <button type="button" class="btn-add-row ${idx % 2 ? 'green' : 'blue'}" data-list="A_OPT_${option.uid}">+ 스탯 추가</button>
                      ${appState.tabA.options.length > 1 ? `<button type="button" class="btn-remove-option" data-remove-option="${option.uid}" aria-label="옵션 삭제">삭제</button>` : ''}
                    </div>
                  </div>
                  <div class="rows-stack">
                    ${renderRowsWithConnector(option.rows, {
                      connector: 'PLUS',
                      canRemove: true,
                      listKey: `A_OPT_${option.uid}`,
                    })}
                  </div>
                </div>
              `).join('')}
            </div>
            <button type="button" id="btn-add-composite-option" class="btn btn-add-composite">+ 옵션 추가</button>
          `;
        }
      } else if (appState.activeTab === 'B') {
        titleEl.textContent = '비교할 스탯 입력';
        subEl.textContent = '현재 스탯 대비 신규 획득 합산 비교';
        container.innerHTML = `
          <div class="two-col-grid">
            <div class="group-panel panel-blue">
              <div class="group-header">
                <span class="group-title title-blue">옵션 A (합산 · +)</span>
                <button type="button" class="btn-add-row blue" data-list="B_A">+ 스탯 추가</button>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabB.optionA, {
                  connector: 'PLUS',
                  canRemove: appState.tabB.optionA.length > 1,
                  listKey: 'B_A',
                })}
              </div>
            </div>

            <div class="group-panel panel-green">
              <div class="group-header">
                <span class="group-title title-green">옵션 B (합산 · +)</span>
                <button type="button" class="btn-add-row green" data-list="B_B">+ 스탯 추가</button>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabB.optionB, {
                  connector: 'PLUS',
                  canRemove: appState.tabB.optionB.length > 1,
                  listKey: 'B_B',
                })}
              </div>
            </div>
          </div>
        `;
      } else if (appState.activeTab === 'C') {
        titleEl.textContent = '옵션 교체 입력 (제거 / 추가)';
        subEl.textContent = '한쪽이 비어 있어도 계산 가능';
        container.innerHTML = `
          <div class="swap-bar">
            <button type="button" id="btn-swap-c" class="btn btn-sm btn-swap-c" title="빠질 스탯과 추가될 스탯을 서로 맞바꾸기">
              ⇄ 빠질/추가 스탯 맞바꾸기
            </button>
          </div>
          <div class="two-col-grid">
            <div class="group-panel panel-red">
              <div class="group-header">
                <div class="group-header-title-wrap">
                  <span class="group-title title-red">빠질 옵션 (현재)</span>
                </div>
                <div class="group-header-actions">
                  <button type="button" class="btn-add-row red" data-list="C_REM">+ 스탯 추가</button>
                </div>
              </div>
              <div class="rows-stack">
                ${appState.tabC.removed.length === 0
                  ? `<div class="empty-slot">없음 (단순 추가 계산)</div>`
                  : renderRowsWithConnector(appState.tabC.removed, {
                      connector: 'PLUS',
                      canRemove: true,
                      listKey: 'C_REM',
                    })
                }
              </div>
            </div>

            <div class="group-panel panel-green">
              <div class="group-header">
                <div class="group-header-title-wrap">
                  <span class="group-title title-green">추가될 옵션 (신규)</span>
                </div>
                <div class="group-header-actions">
                  <button type="button" class="btn-add-row green" data-list="C_ADD">+ 스탯 추가</button>
                </div>
              </div>
              <div class="rows-stack">
                ${appState.tabC.added.length === 0
                  ? `<div class="empty-slot">없음 (단순 제거 계산)</div>`
                  : renderRowsWithConnector(appState.tabC.added, {
                      connector: 'PLUS',
                      canRemove: true,
                      listKey: 'C_ADD',
                    })
                }
              </div>
            </div>
          </div>
        `;
      } else {
        const composite = appState.tabD.mode === 'composite';
        titleEl.textContent = '옵션 환산 입력';
        subEl.textContent = composite ? '기준 옵션 반복 적용 배수 계산' : '신규 획득 기준 · 좌×우 모든 조합 환산';
        const modeToggle = `
          <div class="mode-segment" data-mode-segment="D" data-active-mode="${composite ? 'composite' : 'individual'}" role="group" aria-label="옵션 환산 모드">
            <span class="mode-segment-slider" aria-hidden="true"></span>
            <button type="button" class="mode-segment-btn ${composite ? '' : 'active'}" data-mode-target="D" data-mode="individual">개별 스탯</button>
            <button type="button" class="mode-segment-btn ${composite ? 'active' : ''}" data-mode-target="D" data-mode="composite">종합 옵션</button>
          </div>
        `;
        if (composite) {
          container.innerHTML = `
          ${modeToggle}
          <div class="two-col-grid">
            <div class="group-panel panel-blue">
              <div class="group-header">
                <div class="group-header-title-wrap">
                  <span class="group-title title-blue">평가할 옵션 (+)</span>
                </div>
                <div class="group-header-actions">
                  <button type="button" class="btn-add-row blue" data-list="D_COMP_LEFT">+ 스탯 추가</button>
                </div>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabD.compositeLeft, { connector: 'PLUS', canRemove: true, listKey: 'D_COMP_LEFT' })}
              </div>
            </div>
            <div class="group-panel panel-green">
              <div class="group-header">
                <div class="group-header-title-wrap">
                  <span class="group-title title-green">기준 옵션 (+)</span>
                </div>
                <div class="group-header-actions">
                  <button type="button" class="btn-add-row green" data-list="D_COMP_RIGHT">+ 스탯 추가</button>
                </div>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabD.compositeRight, { connector: 'PLUS', canRemove: true, listKey: 'D_COMP_RIGHT' })}
              </div>
            </div>
          </div>
        `;
        } else container.innerHTML = `
          ${modeToggle}
          <div class="two-col-grid">
            <div class="group-panel panel-blue">
              <div class="group-header">
                <span class="group-title title-blue">기준 스탯 (각각 · OR)</span>
                <button type="button" class="btn-add-row blue" data-list="D_BASE">+ 스탯 추가</button>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabD.baseRows, {
                  connector: 'OR',
                  canRemove: appState.tabD.baseRows.length > 1,
                  listKey: 'D_BASE',
                })}
              </div>
            </div>

            <div class="group-panel panel-green">
              <div class="group-header">
                <span class="group-title title-green">환산 대상 스탯 (각각 · OR)</span>
                <button type="button" class="btn-add-row green" data-list="D_TGT">+ 대상 추가</button>
              </div>
              <div class="rows-stack">
                ${renderRowsWithConnector(appState.tabD.targetRows, {
                  connector: 'OR',
                  canRemove: appState.tabD.targetRows.length > 1,
                  listKey: 'D_TGT',
                  hideValueInput: true,
                })}
              </div>
            </div>
          </div>
        `;
      }

      const critToggleHTML = renderCritRateToggleHTML();
      if (critToggleHTML) {
        container.insertAdjacentHTML('beforeend', critToggleHTML);
      }
      enhanceOpenAccordions(container);
      updateModeSegmentSliders();
    }

    /* =========================================================================
       9. Step 2 렌더링 (프리셋 관리 바 + 필수 현재 스탯 동적 표시 + 접고 펼치는 유물 바)
    ========================================================================= */
    let lastRenderedStep2Key = '';

    function renderPresetBar() {
      const container = document.getElementById('preset-bar-container');
      if (!container) return;
      updateStep2CollapseUI();

      const activePreset = getActivePreset();
      const activePresetLabel = appState.sharedView ? '공유 보기' : activePreset.name;
      const headerPresetName = document.getElementById('header-active-preset-name');
      const headerPresetButton = document.getElementById('btn-preset-management');
      const step2ResetButton = document.getElementById('btn-step2-reset');
      if (headerPresetName) headerPresetName.textContent = activePresetLabel;
      if (headerPresetButton) {
        headerPresetButton.title = `현재: ${activePresetLabel} · 프리셋 관리 열기`;
        headerPresetButton.setAttribute('aria-label', `현재 ${activePresetLabel} 프리셋 관리 열기`);
      }
      if (step2ResetButton) {
        step2ResetButton.disabled = appState.sharedView;
        step2ResetButton.title = '현재 프리셋 초기화';
      }
      const canAdd = appState.presets.length < MAX_PRESETS;
      const canDelete = appState.presets.length > 1;
      const otherPresets = appState.presets.filter(p => p.id !== activePreset.id);

      let panelHTML = '';
      if (appState.presetPanelMode === 'rename') {
        const accOpen = appState.presetNameAccordionOpen;
        panelHTML = `
          <div class="preset-panel">
            <div class="preset-panel-head">
              <span>프리셋 이름 수정 (${escapeHTML(activePreset.name)})</span>
              <button type="button" id="btn-preset-panel-close" class="btn btn-sm">닫기</button>
            </div>
            <div class="preset-edit-row">
              <input
                type="text"
                id="input-preset-name"
                class="preset-name-input"
                maxlength="20"
                value="${escapeHTML(activePreset.name)}"
                placeholder="프리셋 이름 직접 입력"
              />
              <button type="button" id="btn-preset-name-save" class="preset-btn-primary">적용</button>
            </div>
            <div>
              <button
                type="button"
                id="btn-preset-name-acc"
                class="preset-accordion-trigger ${accOpen ? 'open' : ''}"
                aria-expanded="${accOpen ? 'true' : 'false'}"
              >
                <span>추천 프리셋 명칭 선택</span>
                <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div class="accordion-panel-wrap ${accOpen ? 'open' : ''}" style="margin-top: 6px;">
                <div class="accordion-panel ${accOpen ? 'open' : ''}">
                  <div class="accordion-panel-inner">
                    ${PRESET_NAME_OPTIONS.map(opt => {
                      const selected = activePreset.name === opt;
                      return `
                        <button
                          type="button"
                          class="accordion-option preset-name-option ${selected ? 'selected' : ''}"
                          data-preset-opt="${escapeHTML(opt)}"
                        >
                          <span>${escapeHTML(opt)}</span>
                          ${selected ? `
                            <svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          ` : ''}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (appState.presetPanelMode === 'copy') {
        panelHTML = `
          <div class="preset-panel">
            <div class="preset-panel-head">
              <span>[${escapeHTML(activePreset.name)}]의 스탯·유물을 복사할 대상 선택</span>
              <button type="button" id="btn-preset-panel-close" class="btn btn-sm">닫기</button>
            </div>
            <div class="preset-copy-list">
              ${otherPresets.map(p => `
                <button type="button" class="preset-copy-target" data-copy-to="${p.id}">
                  → ${escapeHTML(p.name)}에 덮어쓰기
                </button>
              `).join('')}
              ${canAdd ? `
                <button type="button" class="preset-copy-target" data-copy-to="__new__">
                  + 새 프리셋으로 복제
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="preset-section">
          <div class="preset-bar">
            <div class="preset-pills" role="tablist" aria-label="프리셋 선택">
              ${appState.presets.map(p => {
                const isAct = p.id === activePreset.id;
                return `
                  <button
                    type="button"
                    role="tab"
                    aria-selected="${isAct ? 'true' : 'false'}"
                    class="preset-pill ${isAct ? 'active' : ''}"
                    data-preset-id="${p.id}"
                    title="${escapeHTML(p.name)}"
                  >
                    <span class="preset-pill-name">${escapeHTML(p.name)}</span>
                  </button>
                `;
              }).join('')}
              ${canAdd ? `
                <button type="button" id="btn-preset-add" class="preset-add-btn" title="새 프리셋 추가 (최대 ${MAX_PRESETS}개)" aria-label="새 프리셋 추가">+</button>
              ` : ''}
            </div>

            <div class="preset-tools">
              <button
                type="button"
                id="btn-preset-rename-toggle"
                class="preset-tool-btn ${appState.presetPanelMode === 'rename' ? 'active' : ''}"
                title="선택된 프리셋 이름 수정"
              >
                <span>✏️ 이름 수정</span>
              </button>
              <button
                type="button"
                id="btn-preset-copy-toggle"
                class="preset-tool-btn ${appState.presetPanelMode === 'copy' ? 'active' : ''}"
                title="선택된 프리셋의 스탯·유물 복사"
              >
                <span>📋 복사</span>
              </button>
              <button
                type="button"
                id="btn-preset-delete"
                class="preset-tool-btn preset-tool-delete"
                title="${canDelete ? '선택된 프리셋 삭제' : '프리셋이 1개일 때는 삭제할 수 없습니다.'}"
                aria-label="선택된 프리셋 삭제"
                ${!canDelete || appState.sharedView ? 'disabled' : ''}
              >
                <span>🗑 삭제</span>
              </button>
            </div>
          </div>

          ${panelHTML}
          ${appState.presetToastMsg ? `<div class="preset-toast">${escapeHTML(appState.presetToastMsg)}</div>` : ''}
        </div>
      `;
      enhanceOpenAccordions(container);
    }

    function calculateIntervalEfficiency(statId) {
      const delta = parseNum(intervalDeltaInputs[statId]);
      if (!Number.isFinite(delta) || delta <= 0) return { text: '—', value: null, relics: [], isNecklaceRange: false };
      const pair = evalScenarioPair(
        [],
        [{ statId, value: String(delta) }],
        getEffectiveCurrentState()
      );
      if (pair.r0.status !== 'ok' || pair.r3.status !== 'ok') {
        return { text: '—', value: null, relics: [], isNecklaceRange: false };
      }
      const applicable = new Set(pair.appliedRelics || []);
      const relevantByStat = {
        atkSpeed: ['helenaGloves', 'bottleOfEmotion'],
        critRate: ['ancientBook', 'ringOfCycle'],
        critDmg: getEffectiveCurrentState().critRateUnder100 ? ['ancientBook', 'ringOfCycle'] : [],
        basicDmg: ['ringOfCycle'],
        skillDmg: ['ringOfCycle'],
        dmg: ['hexNecklace'],
      };
      const relics = (relevantByStat[statId] || []).filter(id => applicable.has(id));
      const isNecklaceRange = statId === 'dmg' && pair.isRange && relics.includes('hexNecklace');
      return {
        text: isNecklaceRange
          ? formatPercentRange(pair.r0.ratePct, pair.r3.ratePct)
          : formatPercent(pair.r0.ratePct),
        value: isNecklaceRange ? (pair.r0.ratePct + pair.r3.ratePct) / 2 : pair.r0.ratePct,
        relics,
        isNecklaceRange,
      };
    }

    function renderIntervalRelicNote(result) {
      if (!result.relics.length) return '';
      return `<div class="preset-interval-relic-note">${result.relics.map(renderMiniRelicIconHTML).join('')}<span>효과 포함${result.isNecklaceRange ? ' (육목 0~3 스택)' : ''}</span></div>`;
    }

    function updatePresetIntervalResults() {
      presetManagementContent.querySelectorAll('[data-interval-result]').forEach(output => {
        const statId = output.dataset.intervalResult;
        const result = calculateIntervalEfficiency(statId);
        output.textContent = result.text;
        const nameContent = output.closest('tr')?.querySelector('.preset-stat-name-content');
        if (nameContent) {
          const stat = STAT_MAP[statId];
          nameContent.innerHTML = `<div class="preset-interval-stat-name">${escapeHTML(stat.name)}</div>${renderIntervalRelicNote(result)}`;
        }
      });
    }

    function updatePresetIntervalOrdering() {
      const body = presetManagementContent.querySelector('.preset-stats-table tbody');
      if (!body) return;
      const rows = [...body.querySelectorAll('tr[data-interval-row]')].map(row => ({
        row,
        index: Number(row.dataset.intervalOrder),
        value: calculateIntervalEfficiency(row.dataset.intervalRow).value,
      }));
      const sorted = rows.filter(item => Number.isFinite(item.value)).sort((left, right) => {
        const difference = right.value - left.value;
        return Math.abs(difference) < 1e-12 ? left.index - right.index : difference;
      });
      const ranks = new Map();
      if (presetIntervalSort === 'efficiency' && sorted.length >= 4) {
        for (let index = 0; index < sorted.length;) {
          let end = index + 1;
          while (end < sorted.length && Math.abs(sorted[index].value - sorted[end].value) < 1e-12) end++;
          const rank = index + 1;
          if (rank <= 3) {
            for (let current = index; current < end; current++) ranks.set(sorted[current].row, { rank, tied: end - index > 1 });
          }
          index = end;
        }
      }
      for (const item of rows) {
        const medal = item.row.querySelector('.preset-interval-medal');
        const rank = ranks.get(item.row);
        if (rank) {
          const label = `${rank.tied ? '공동 ' : ''}${rank.rank}위`;
          medal.textContent = ['🥇', '🥈', '🥉'][rank.rank - 1];
          medal.setAttribute('aria-label', label);
          medal.title = label;
          medal.hidden = false;
        } else {
          medal.hidden = true;
          medal.textContent = '';
          medal.removeAttribute('aria-label');
          medal.removeAttribute('title');
        }
      }
      const ordered = presetIntervalSort === 'efficiency'
        ? [...sorted, ...rows.filter(item => !Number.isFinite(item.value)).sort((left, right) => left.index - right.index)]
        : rows.sort((left, right) => left.index - right.index);
      const active = document.activeElement;
      const selection = active instanceof HTMLInputElement && active.selectionStart !== null
        ? [active.selectionStart, active.selectionEnd, active.selectionDirection] : null;
      const scrollTop = presetManagementContent.scrollTop;
      const fixedRow = body.querySelector('tr:not([data-interval-row])');
      let next = fixedRow;
      for (let index = ordered.length - 1; index >= 0; index--) {
        const row = ordered[index].row;
        if (row.nextElementSibling !== next) body.insertBefore(row, next);
        next = row;
      }
      if (active && active.isConnected && document.activeElement !== active) {
        active.focus({ preventScroll: true });
        if (selection) active.setSelectionRange(...selection);
      }
      presetManagementContent.scrollTop = scrollTop;
      presetManagementContent.querySelectorAll('[data-interval-sort]').forEach(button => {
        const selected = button.dataset.intervalSort === presetIntervalSort;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      presetManagementContent.querySelectorAll('[data-interval-sort-toggle]').forEach(button => {
        const selected = presetIntervalSort === 'efficiency';
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
        button.querySelector('.preset-sort-arrow').textContent = selected ? '↓' : '⇅';
      });
      const header = presetManagementContent.querySelector('th[data-interval-sort-header]');
      if (header) header.setAttribute('aria-sort', presetIntervalSort === 'efficiency' ? 'descending' : 'none');
    }

    function renderPresetManagementSelector() {
      const container = document.getElementById('preset-management-preset-selector');
      if (!container) return;
      const canAdd = !appState.sharedView && appState.presets.length < MAX_PRESETS;
      const canDelete = !appState.sharedView && appState.presets.length > 1;
      container.innerHTML = `
        <div class="preset-management-selector-row">
          <label class="preset-management-preset-field">
            <span>관리 대상 프리셋</span>
            <select id="preset-management-preset" class="hc-input" aria-label="관리 대상 프리셋" ${appState.sharedView ? 'disabled' : ''}>
              ${appState.sharedView
                ? '<option>공유된 계산 보기</option>'
                : appState.presets.map(preset => `
                    <option value="${escapeHTML(preset.id)}" ${preset.id === appState.activePresetId ? 'selected' : ''}>
                      ${escapeHTML(preset.name)}
                    </option>
                  `).join('')}
            </select>
          </label>
          <div class="preset-management-selector-actions">
            <button type="button" class="btn btn-sm" data-management-preset-rename ${appState.sharedView ? 'disabled' : ''}>이름 수정</button>
            <button type="button" class="btn btn-sm" data-management-preset-add ${canAdd ? '' : 'disabled'}>+ 추가</button>
            <button type="button" class="btn btn-sm btn-danger-outline" data-management-preset-delete ${canDelete ? '' : 'disabled'}>삭제</button>
          </div>
        </div>
        ${presetManagementRenaming && !appState.sharedView ? `
          <div class="preset-management-rename-row">
            <input id="management-preset-name" class="hc-input" type="text" maxlength="20" aria-label="프리셋 이름" value="${escapeHTML(getActivePreset().name)}">
            <button type="button" class="btn btn-sm" data-management-preset-name-save>적용</button>
            <button type="button" class="btn btn-sm" data-management-preset-name-cancel>취소</button>
          </div>
          <div class="preset-management-name-suggestions">
            <button type="button" class="preset-accordion-trigger ${presetManagementNameAccordionOpen ? 'open' : ''}" data-management-preset-name-accordion aria-expanded="${presetManagementNameAccordionOpen}">
              <span>추천 프리셋 명칭 선택</span>
              <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            <div class="accordion-panel-wrap ${presetManagementNameAccordionOpen ? 'open' : ''}" style="margin-top: 6px;">
              <div class="accordion-panel ${presetManagementNameAccordionOpen ? 'open' : ''}">
                <div class="accordion-panel-inner">
                  ${PRESET_NAME_OPTIONS.map(option => `
                    <button type="button" class="accordion-option preset-name-option ${getActivePreset().name === option ? 'selected' : ''}" data-management-preset-name-option="${escapeHTML(option)}">
                      <span>${escapeHTML(option)}</span>
                      ${getActivePreset().name === option ? '<span aria-hidden="true">✓</span>' : ''}
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        ` : ''}
        <span class="preset-management-preset-hint">${appState.sharedView
          ? '공유된 계산 보기에서는 프리셋을 변경할 수 없습니다.'
          : '선택한 프리셋이 메인 화면의 활성 프리셋으로도 적용됩니다.'}</span>
      `;
    }

    function renderPresetManagementContent() {
      const content = document.getElementById('preset-management-content');
      if (!content) return;
      const resetAllButton = document.getElementById('btn-preset-management-reset-all');
      if (resetAllButton) resetAllButton.disabled = appState.sharedView;
      renderPresetManagementSelector();
      const section = appState.presetManagementSection;
      document.querySelectorAll('.preset-management-tab').forEach(button => {
        const active = button.dataset.managementSection === section;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', String(active));
      });

      if (section === 'relics') {
        content.innerHTML = `
          <p class="preset-management-note">계산 시 스탯 변화에 직접적으로 영향을 주는 유물 5종만 입력받습니다.</p>
          <p class="preset-management-note">현재 선택된 프리셋의 유물 설정입니다. 변경 사항은 즉시 저장됩니다.</p>
          <div class="preset-relic-list">
            ${RELICS.map(relic => {
              const value = appState.current.relics[relic.id] || { equipped: false, star: 0 };
              return `
                <div class="preset-relic-row ${value.equipped ? 'equipped' : 'unequipped'}">
                  <button
                    type="button"
                    class="preset-relic-toggle ${value.equipped ? 'equipped' : 'unequipped'}"
                    data-management-relic-toggle="${relic.id}"
                    aria-pressed="${value.equipped ? 'true' : 'false'}"
                    ${appState.sharedView ? 'disabled' : ''}
                  >
                    <span class="preset-relic-image ${value.equipped ? 'equipped' : 'unequipped'}">
                    <img src="${escapeHTML(relic.img)}" alt="" aria-hidden="true" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
                    <span class="preset-relic-image-fallback" aria-hidden="true">${relic.fallback}</span>
                  </span>
                    <span class="preset-relic-name">${escapeHTML(relic.name)}</span>
                    <span class="preset-relic-toggle-label">${value.equipped ? '장착' : '미장착'}</span>
                  </button>
                  ${value.equipped ? `
                    <div class="preset-relic-awakening">
                    <svg class="preset-relic-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 2.8Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.2" stroke-linejoin="round" />
                    </svg>
                    <span class="preset-relic-awakening-label">각성</span>
                      <button
                        type="button"
                        class="relic-star-btn"
                        data-management-relic-star-delta="${relic.id}"
                        data-delta="-1"
                        ${value.star <= 0 || appState.sharedView ? 'disabled' : ''}
                        aria-label="${escapeHTML(relic.name)} 각성 감소"
                      >−</button>
                    <input
                      type="text"
                      inputmode="numeric"
                      pattern="[0-9]*"
                      maxlength="2"
                      class="hc-input preset-relic-star"
                      value="${value.star}"
                      data-management-relic-star="${relic.id}"
                      aria-label="${escapeHTML(relic.name)} 각성 단계"
                      ${!value.equipped || appState.sharedView ? 'disabled' : ''}
                    />
                      <button
                        type="button"
                        class="relic-star-btn"
                        data-management-relic-star-delta="${relic.id}"
                        data-delta="1"
                        ${value.star >= relic.maxStar || appState.sharedView ? 'disabled' : ''}
                        aria-label="${escapeHTML(relic.name)} 각성 증가"
                      >+</button>
                    <span class="preset-relic-star-unit">성</span>
                  </div>
                  ` : `
                    <div class="preset-relic-unequipped-hint">장착 후 각성 조절</div>
                  `}
                </div>
              `;
            }).join('')}
          </div>
        `;
        return;
      }

      if (section === 'code') {
        content.innerHTML = `
          <div class="preset-code-export-row">
            <button type="button" class="btn btn-sm btn-accent-outline" data-preset-code-copy>프리셋 코드 복사</button>
            <span class="preset-code-hint">현재 선택한 프리셋의 스탯·유물이 복사됩니다.</span>
          </div>
          <div class="preset-code-import-row">
            <input
              id="preset-code-input"
              type="text"
              class="hc-input"
              value="${escapeHTML(presetCodeInputText)}"
              placeholder="프리셋 코드를 붙여넣으세요"
              aria-label="불러올 프리셋 코드"
              ${appState.sharedView ? 'disabled' : ''}
            />
            <button type="button" class="btn btn-sm" data-preset-code-import ${appState.sharedView ? 'disabled' : ''}>불러오기</button>
          </div>
          ${presetCodeStatus ? `<div class="preset-management-status ${presetCodeStatusError ? 'error' : presetCodeStatus === '현재 선택한 프리셋 코드를 복사했습니다.' ? 'success' : ''}" role="status">${presetCodeStatus === '현재 선택한 프리셋 코드를 복사했습니다.' ? '<span aria-hidden="true">✓</span> ' : ''}${escapeHTML(presetCodeStatus)}</div>` : ''}
        `;
        return;
      }

      content.innerHTML = `
        ${presetCodeStatus && !presetCodeStatusError ? `<div class="preset-management-status preset-import-toast" role="status">${escapeHTML(presetCodeStatus)}</div>` : ''}
        <p class="preset-management-note">현재 스탯을 직접 수정할 수 있습니다. 변경 사항은 선택한 프리셋에 즉시 저장되며 구간 효율도 바로 갱신됩니다.</p>
        <div class="preset-management-actions">
        <div class="preset-interval-sort" role="group" aria-label="구간 효율 정렬">
          <button type="button" data-reset-intervals ${appState.sharedView ? 'disabled' : ''}>기준 단위 기본값 초기화</button>
          <div class="preset-interval-sort-buttons">
            <button type="button" data-interval-sort="default" aria-pressed="true">기본순</button>
            <button type="button" data-interval-sort="efficiency" aria-pressed="false">효율순</button>
          </div>
        </div>
        </div>
        <div class="preset-mobile-sort-header"><button type="button" class="preset-sort-header" data-interval-sort-toggle aria-pressed="false">구간 효율 (DPS +%) <span class="preset-sort-arrow" aria-hidden="true">⇅</span></button></div>
        <div class="preset-stats-table-wrap scroll-bounce-area">
          <table class="preset-stats-table">
            <thead>
              <tr><th>스탯명</th><th>현재 값</th><th>기준 단위 (+)</th><th data-interval-sort-header aria-sort="none"><button type="button" class="preset-sort-header" data-interval-sort-toggle aria-pressed="false">구간 효율 (DPS +%) <span class="preset-sort-arrow" aria-hidden="true">⇅</span></button></th></tr>
            </thead>
            <tbody>
              ${STATS.filter(stat => !stat.baseStat).map((stat, index) => {
                const rawValue = appState.current.stats[stat.id];
                const meta = CURRENT_FIELD_META[stat.id];
                const intervalResult = calculateIntervalEfficiency(stat.id);
                const relicNote = renderIntervalRelicNote(intervalResult);
                const wideCurrentValue = stat.id === 'atkFlat';
                const currentValue = stat.id === 'finalDmg' || !meta
                  ? '<span class="preset-dash">—</span>'
                  : `<div class="preset-current-stat-wrap">
                      <input
                        type="text"
                        inputmode="${meta.isFlat ? 'numeric' : 'decimal'}"
                        class="hc-input preset-current-stat-input ${wideCurrentValue ? 'preset-current-stat-input-wide' : ''} tabular-nums"
                        data-management-current-stat="${stat.id}"
                        data-flat="${meta.isFlat ? '1' : '0'}"
                        value="${escapeHTML(rawValue ?? '')}"
                        aria-label="${escapeHTML(meta.label)}"
                        ${appState.sharedView ? 'disabled' : ''}
                      />
                      ${meta.unit ? `<span>${meta.unit}</span>` : ''}
                    </div>`;
                return `
                  <tr data-interval-row="${stat.id}" data-interval-order="${index}">
                    <td class="preset-stat-name-cell">
                      <div class="preset-stat-name-content"><div class="preset-interval-stat-name">${escapeHTML(stat.name)}</div>${relicNote}</div>
                    </td>
                    <td class="preset-current-cell tabular-nums">
                      <span class="preset-mobile-cell-label">현재 값</span>
                      ${currentValue}
                    </td>
                    <td class="preset-interval-cell">
                      <span class="preset-mobile-cell-label">기준 단위</span>
                      <div class="preset-interval-input-wrap">
                        <span class="preset-interval-plus" aria-hidden="true">+</span>
                        <input type="text" inputmode="decimal" class="hc-input preset-interval-input tabular-nums" value="${escapeHTML(intervalDeltaInputs[stat.id])}" data-interval-stat="${stat.id}" aria-label="${escapeHTML(stat.name)} 기준 단위" ${appState.sharedView ? 'disabled' : ''}>
                        <span class="preset-interval-unit">${stat.unit}</span>
                      </div>
                    </td>
                    <td class="preset-interval-result tabular-nums">
                      <span class="preset-mobile-dps-prefix">DPS</span><span class="preset-interval-result-line"><span class="preset-interval-medal" role="img" hidden></span><span class="preset-interval-result-value" data-interval-result="${stat.id}">${intervalResult.text}</span></span>
                    </td>
                  </tr>
                `;
              }).join('')}
              <tr>
                <td class="preset-stat-name-cell">
                  <div class="preset-stat-name-content"><div class="preset-interval-stat-name">${escapeHTML(CURRENT_FIELD_META.monsterDefense.label)}</div></div>
                </td>
                <td class="preset-current-cell">
                  <span class="preset-mobile-cell-label">현재 값</span>
                  <input
                    type="text"
                    inputmode="numeric"
                    class="hc-input preset-current-stat-input preset-current-stat-input-wide tabular-nums"
                    data-management-current-stat="monsterDefense"
                    data-flat="1"
                    value="${escapeHTML(appState.current.stats.monsterDefense ?? '')}"
                    aria-label="${escapeHTML(CURRENT_FIELD_META.monsterDefense.label)}"
                    ${appState.sharedView ? 'disabled' : ''}
                  />
                </td>
                <td class="preset-interval-cell">
                  <span class="preset-mobile-cell-label">기준 단위</span>
                  <span class="preset-dash">—</span>
                </td>
                <td class="preset-interval-result">
                  <span class="preset-mobile-cell-label">구간 효율 (DPS +%)</span>
                  <span class="preset-dash">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="preset-management-extra">
          <div class="ratio-header">
            <span class="field-label">기본 공격 : 스킬 딜 비중</span>
            ${renderDamageRatioChoices(appState.sharedView)}
          </div>
          <div class="ratio-grid">
          <label class="preset-management-extra-field">
            <span>기본 공격 비중 (%)</span>
            <input
              id="management-basic-ratio"
              type="text"
              inputmode="decimal"
              class="hc-input tabular-nums"
              value="${escapeHTML(appState.current.basicRatio)}"
              ${appState.sharedView ? 'disabled' : ''}
            />
          </label>
          <label class="preset-management-extra-field">
            <span>스킬 비중 (%)</span>
            <input
              id="management-skill-ratio"
              type="text"
              inputmode="decimal"
              class="hc-input tabular-nums"
              value="${escapeHTML(getComplementaryDamageRatio(appState.current.basicRatio))}"
              ${appState.sharedView ? 'disabled' : ''}
            />
          </label>
          </div>
        </div>
      `;
      updatePresetIntervalOrdering();
    }

    function bindPresetManagementScrollAreas() {
      const content = document.getElementById('preset-management-content');
      if (!content) return;
      bindScrollBounceArea(content, { allowVerticalScrollChain: true });
      bindScrollBounceArea(document.querySelector('.preset-management-tabs'));
    }

    function resetPresetManagementScrollPosition() {
      const content = document.getElementById('preset-management-content');
      if (!content) return;
      content.scrollTop = 0;
      const modal = document.getElementById('preset-management-modal');
      modal?.querySelectorAll('.preset-stats-table-wrap').forEach(area => {
        area.scrollLeft = 0;
        area.scrollTop = 0;
      });
      const tabs = modal?.querySelector('.preset-management-tabs');
      if (tabs) tabs.scrollLeft = 0;
    }

    function openPresetManagementModal(section = 'stats') {
      const modal = document.getElementById('preset-management-modal');
      if (!modal) return;
      if (!modal.classList.contains('open')) {
        presetManagementReturnFocus = document.activeElement;
        presetIntervalSort = 'default';
      }
      appState.presetManagementSection = ['stats', 'relics', 'code'].includes(section) ? section : 'stats';
      renderPresetManagementContent();
      resetPresetManagementScrollPosition();
      modal.classList.add('open');
      document.body.classList.add('preset-management-open');
      bindPresetManagementScrollAreas();
      updateFloatingResultChip();
      getPresetManagementFocusableElements()[0]?.focus();
    }

    function getPresetManagementFocusableElements() {
      return [...document.querySelectorAll('#preset-management-modal button:not([disabled]), #preset-management-modal input:not([disabled]), #preset-management-modal select:not([disabled]), #preset-management-modal textarea:not([disabled]), #preset-management-modal a[href], #preset-management-modal [tabindex]:not([tabindex="-1"])')]
        .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
    }

    function closePresetManagementModal() {
      const modal = document.getElementById('preset-management-modal');
      const wasOpen = modal && modal.classList.contains('open');
      if (modal) modal.classList.remove('open');
      document.body.classList.remove('preset-management-open');
      updateFloatingResultChip();
      if (wasOpen && presetManagementReturnFocus?.isConnected) presetManagementReturnFocus.focus();
      if (wasOpen) presetManagementReturnFocus = null;
      if (wasOpen) presetManagementRenaming = false;
    }

    function saveIntervalDeltaValues() {
      if (appState.sharedView) {
        intervalStorageError = '공유된 계산 보기에서는 기준 단위를 수정할 수 없습니다.';
        return false;
      }
      try {
        localStorage.setItem(STORAGE_KEY_INTERVAL_DELTAS, JSON.stringify(intervalDeltas));
        intervalStorageError = '';
        return true;
      } catch (error) {
        intervalStorageError = '기준 단위 설정을 브라우저 저장 공간에 기록하지 못했습니다.';
        return false;
      }
    }

    function packCurrentPresetCode() {
      const activePreset = getActivePreset();
      return encodePresetCode(appState.sharedView ? '공유된 계산' : activePreset.name, appState.current);
    }

    function renderRelicBar() {
      const container = document.getElementById('relic-bar-container');
      if (!container) return;
      updateStep2CollapseUI();

      const activeRows = getActiveRowsForCurrentTab();
      const activeRelicIds = getActiveRelicIds(activeRows);
      const relevantRelicIds = getRelevantRelicIds(
        activeRows.filter(row => row && STAT_MAP[row.statId]).map(row => row.statId),
        getEffectiveCurrentState()
      );
      const relevantRelicSet = new Set(relevantRelicIds);
      const relState = appState.current.relics;

      container.innerHTML = `
        <div class="relic-section">
          <div class="relic-drawer">
            <div class="relic-drawer-header">
              <p class="relic-drawer-help">현재 입력 스탯에 관련된 유물만 표시합니다. 장착 여부와 <strong>⭐ 각성</strong>을 조절하세요.</p>
              <button type="button" id="btn-open-all-relic-settings" class="relic-management-link">전체 유물 설정</button>
            </div>
            ${relevantRelicIds.length
              ? `<div class="relic-grid">
              ${RELICS.filter(relic => relevantRelicSet.has(relic.id)).map(r => {
                const st = relState[r.id] || { equipped: false, star: 0 };
                const isAct = st.equipped && activeRelicIds.has(r.id);
                return `
                  <div class="relic-card ${st.equipped ? 'equipped' : ''}" data-relic="${r.id}">
                    ${isAct ? `<span class="relic-active-badge">반영중</span>` : ''}
                    <button type="button" class="relic-card-toggle" data-relic-toggle="${r.id}" aria-pressed="${st.equipped ? 'true' : 'false'}">
                      <div class="relic-icon-frame">
                        <img
                          src="${r.img}"
                          alt="${r.name}"
                          class="relic-img"
                          onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"
                        />
                        <span class="relic-fallback" aria-hidden="true">${r.fallback}</span>
                        ${st.equipped ? `<span class="relic-e-badge">E</span>` : ''}
                      </div>
                      <span class="relic-name">${r.name}</span>
                    </button>

                    ${st.equipped ? `
                      <div class="relic-star-ctrl">
                        <button type="button" class="relic-star-btn" data-relic-star="${r.id}" data-delta="-1" ${st.star <= 0 ? 'disabled' : ''} aria-label="${r.name} 각성 감소">−</button>
                        <label class="relic-star-val tabular-nums" title="클릭해 각성 수치 직접 입력 (0~${r.maxStar})">
                          <span aria-hidden="true">⭐</span>
                          <input
                            type="text"
                            inputmode="numeric"
                            pattern="[0-9]*"
                            maxlength="2"
                            class="relic-star-input tabular-nums"
                            data-relic-star-input="${r.id}"
                            value="${st.star}"
                            aria-label="${r.name} 각성 수치 (0~${r.maxStar})"
                          />
                        </label>
                        <button type="button" class="relic-star-btn" data-relic-star="${r.id}" data-delta="1" ${st.star >= r.maxStar ? 'disabled' : ''} aria-label="${r.name} 각성 증가">+</button>
                      </div>
                    ` : `
                      <div class="relic-unequipped-hint">미장착</div>
                    `}
                  </div>
                `;
              }).join('')}
            </div>`
              : '<div class="empty-slot">현재 선택된 스탯에 연동되는 유물이 없습니다. 전체 유물 설정에서 저장된 설정을 확인할 수 있습니다.</div>'}
          </div>
        </div>
      `;
    }

    function renderStep2(force = false) {
      const activeRows = getActiveRowsForCurrentTab();
      const req = getRequiredCurrentFields(activeRows);
      const relevantRelicIds = getRelevantRelicIds(
        activeRows.filter(row => row && STAT_MAP[row.statId]).map(row => row.statId),
        getEffectiveCurrentState()
      );
      const relicSig = JSON.stringify(appState.current.relics);
      const signature = appState.activePresetId + '|' + JSON.stringify(req) + '|' + JSON.stringify(relevantRelicIds) + '|' + appState.current.ratioIsUnknown + '|' + appState.current.critRateUnder100 + '|' + relicSig;

      renderPresetBar();
      renderRelicBar();

      if (!force && signature === lastRenderedStep2Key) return;
      lastRenderedStep2Key = signature;

      const container = document.getElementById('step2-container');

      if (!req.hasAnyStat) {
        container.innerHTML = `<div class="status-box">위에서 계산할 스탯을 선택해 주세요.</div>`;
        return;
      }

      if (req.onlyFinalDmg) {
        container.innerHTML = `<div class="status-box">최종 데미지 %는 별도의 현재 스탯 입력 없이 즉시 계산됩니다.</div>`;
        return;
      }

      const bVal = appState.current.basicRatio;
      const sVal = getComplementaryDamageRatio(bVal);

      let html = `<div class="current-grid">`;

      if (req.needCharLevel) {
        html += `
          <div class="field-group">
            <label for="input-char-level" class="field-label">캐릭터 레벨</label>
            <div class="input-wrap-full">
              <input id="input-char-level" type="text" inputmode="numeric" pattern="[0-9]*"
                class="hc-input tabular-nums" value="${escapeHTML(appState.current.charLevel)}" placeholder="" />
            </div>
          </div>
        `;
      }

      for (const key of req.fields) {
        const meta = CURRENT_FIELD_META[key];
        const val = appState.current.stats[key] ?? '';
        html += `
          <div class="field-group">
            <div class="field-label-row">
              <label for="cur_${key}" class="field-label">${meta.label}</label>
              ${key === 'atkFlat' || key === 'mainStatFlat'
                ? `<span class="field-warn-help"><span class="badge-i" aria-hidden="true">i</span><span class="field-warn-text">클릭 후 '<strong>+</strong>' 입력</span></span>`
                : ''}
            </div>
            <div class="input-wrap-full">
              <input
                id="cur_${key}"
                type="text"
                inputmode="decimal"
                class="current-stat-input hc-input tabular-nums ${meta.unit ? 'has-unit' : ''}"
                data-key="${key}"
                data-flat="${meta.isFlat ? '1' : '0'}"
                value="${val}"
                placeholder="${meta.placeholder}"
              />
              ${meta.unit ? `<span class="input-unit">${meta.unit}</span>` : ''}
            </div>
            ${key === 'monsterDefense' ? `
              <p class="field-help">
                몬스터 방어력을 모르신다면
                <a href="https://mapleidleindex.com/" target="_blank" rel="noopener noreferrer">https://mapleidleindex.com/</a>
                를 참고하세요.
              </p>
            ` : ''}
          </div>
        `;
      }

      html += `</div>`;

      if (req.needRatio) {
        html += `
          <div class="ratio-box">
            <div class="ratio-header">
              <span class="field-label">기본 공격 : 스킬 딜 비중</span>
              ${renderDamageRatioChoices()}
            </div>
            <div class="ratio-grid">
              <div class="field-group">
                <label for="input-basic-ratio" class="field-help">기본 공격 비중 (%)</label>
                <div class="input-wrap-full">
                  <input id="input-basic-ratio" type="text" inputmode="decimal" class="hc-input has-unit tabular-nums" value="${bVal}" />
                  <span class="input-unit">%</span>
                </div>
              </div>
              <div class="field-group">
                <label for="input-skill-ratio" class="field-help">스킬 비중 (%)</label>
                <div class="input-wrap-full">
                  <input id="input-skill-ratio" type="text" inputmode="decimal" class="hc-input has-unit tabular-nums" value="${sVal}" />
                  <span class="input-unit">%</span>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      container.innerHTML = html;
    }

    function updateStep2CollapseUI() {
      const card = document.getElementById('step2-card');
      const body = document.getElementById('step2-body');
      const btn = document.getElementById('btn-toggle-step2');
      const label = document.getElementById('step2-toggle-label');
      const summary = document.getElementById('step2-header-summary');
      if (!card || !body || !btn || !label || !summary) return;

      const isCollapsed = appState.step2Collapsed;
      card.classList.toggle('step2-collapsed', isCollapsed);
      body.classList.toggle('collapsed', isCollapsed);
      btn.classList.toggle('collapsed', isCollapsed);
      btn.setAttribute('aria-expanded', String(!isCollapsed));
      label.textContent = isCollapsed ? '펼치기' : '접기';

      if (isCollapsed) {
        const activePreset = getActivePreset();
        const eqCount = RELICS.filter(r => appState.current.relics[r.id] && appState.current.relics[r.id].equipped).length;
        const relicTxt = eqCount > 0 ? `유물 ${eqCount}개 적용` : '유물 미설정';
        summary.className = 'step2-summary-pill';
        summary.textContent = `${activePreset.name} · ${relicTxt}`;
      } else {
        summary.className = 'card-subtitle';
        summary.textContent = '프리셋별 자동 저장 · 탭 간 연동';
      }
    }

    /* =========================================================================
       10. Step 3 렌더링 (효율 계산/비교 · 옵션 교체 · 옵션 환산)
           & 공유 데이터 생성 (텍스트 복사 / 고해상도 PNG Canvas)
    ========================================================================= */
    let lastShareData = null;
    let pendingSwapApply = null;

    function getEquippedRelicsSummaryText() {
      const relState = appState.current.relics || getDefaultRelicsState();
      const equipped = RELICS.filter(r => relState[r.id] && relState[r.id].equipped);
      if (equipped.length === 0) return '없음';
      return equipped.map(r => `${r.shortName} ⭐${relState[r.id].star}`).join(' · ');
    }

    function formatValidRowLabels(rows) {
      return rows
        .filter(r => r && r.statId && STAT_MAP[r.statId] && Number.isFinite(parseNum(r.value)))
        .map(r => formatStatWithVal(r.statId, parseNum(r.value)));
    }

    function isSpecialPotentialStat(stat) {
      return Boolean(stat && (stat.isUniquePotential || stat.id === 'finalDmg'));
    }

    function getSpecialPotentialNames() {
      return [...new Set(STATS.filter(isSpecialPotentialStat).flatMap(stat => [stat.name, REF_DISPLAY_NAMES[stat.id], SHARE_STAT_LABELS[stat.id]]).filter(Boolean))]
        .sort((left, right) => right.length - left.length);
    }

    function getSpecialPotentialPattern(names = getSpecialPotentialNames()) {
      return new RegExp(names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    }

    function highlightUniqueNames(text) {
      const html = escapeHTML(text);
      if (appState.activeTab !== 'A') return html;
      return html.replace(getSpecialPotentialPattern(getSpecialPotentialNames().map(escapeHTML)), name => `<span class="unique-potential-name">${name}</span>`);
    }

    const SHARE_STAT_LABELS = {
      atkFlat: '공격력',
      mainStatFlat: '주스탯',
      mainStatPct: '주스탯',
      atkSpeed: '공격 속도',
      critRate: '크확',
      critDmg: '크뎀',
      dmg: '데미지',
      dmgAmp: '뎀증',
      basicDmg: '기공뎀',
      skillDmg: '스킬뎀',
      defPen: '방어관통력',
      bossDmg: '보뎀',
      normalDmg: '일뎀',
      minDmg: '최소뎀',
      maxDmg: '최대뎀',
      finalDmg: '최종뎀',
    };

    function formatShareStatRow(row) {
      if (!row || !STAT_MAP[row.statId]) return '';
      const value = parseNum(row.value);
      if (!Number.isFinite(value)) return '';
      const label = SHARE_STAT_LABELS[row.statId] || STAT_MAP[row.statId].name;
      return `${label} ${formatShareStatValue(row.statId, value)}`;
    }

    function formatShareStatValue(statId, value) {
      if (!STAT_MAP[statId] || !Number.isFinite(value)) return '';
      const sign = value > 0 ? '+' : value < 0 ? '-' : '';
      return `${sign}${formatRefValue(Math.abs(value))}${STAT_MAP[statId].unit}`;
    }

    function formatShareStatRows(rows) {
      return (Array.isArray(rows) ? rows : []).map(formatShareStatRow).filter(Boolean).join(' · ');
    }

    function formatShareStatValueRange(statId, value, value3) {
      const label = SHARE_STAT_LABELS[statId] || (STAT_MAP[statId] && STAT_MAP[statId].name);
      if (!label || !STAT_MAP[statId]) return '';
      const first = formatShareStatValue(statId, value);
      const second = formatShareStatValue(statId, value3);
      if (Math.abs(value - value3) < 1e-9) return `${label} ${first}`;
      return `${label} ${first} ~ ${second}`;
    }

    function formatShareNamedRows(name, rows) {
      const summary = formatShareStatRows(rows);
      if (!summary) return '';
      return `${name ? `[${name}] ` : ''}${summary}`;
    }

    function formatCompositeOptionLabel(role, rows) {
      return `${role}(${formatShareStatRows(rows)})`;
    }

    function updateShareActionsVisibility() {
      const wrap = document.getElementById('step3-share-actions');
      if (wrap) wrap.classList.toggle('hidden', !lastShareData);
      updateFloatingResultChip();
    }

    function getRateColorClass(ratePct) {
      if (ratePct > 1e-12) return 'text-gain';
      if (ratePct < -1e-12) return 'text-loss';
      return '';
    }

    function getRateBoxClass(ratePct) {
      if (ratePct > 1e-12) return 'gain';
      if (ratePct < -1e-12) return 'loss';
      return '';
    }

    function getRateColorClassRange(r0, r3) {
      if (r0 > 1e-12 && r3 > 1e-12) return 'text-gain';
      if (r0 < -1e-12 && r3 < -1e-12) return 'text-loss';
      return '';
    }

    function getRateBoxClassRange(r0, r3) {
      if (r0 > 1e-12 && r3 > 1e-12) return 'gain';
      if (r0 < -1e-12 && r3 < -1e-12) return 'loss';
      return '';
    }

    function getRateColorTypeRange(r0, r3) {
      if (r0 > 1e-12 && r3 > 1e-12) return 'gain';
      if (r0 < -1e-12 && r3 < -1e-12) return 'loss';
      return 'neutral';
    }

    function renderStatusBox(res) {
      const isUncalculable = ['empty', 'invalid', 'missing', 'uncalculable'].includes(res.status);
      const message = isUncalculable
        ? '현재 스탯 또는 계산 대상을 입력해 주세요.'
        : res.message;
      return `<div class="status-box ${res.status === 'error' ? 'error' : ''} ${isUncalculable ? 'uncalculable' : ''}">${message}</div>`;
    }

    function renderSwapApplyButtonHTML() {
      const result = computePostSwapStats(appState.tabC.removed, appState.tabC.added, appState.current);
      if (result.status !== 'ok' || result.changes.length === 0) return '';
      pendingSwapApply = result;
      return `<div class="swap-apply-action"><button type="button" id="btn-open-swap-apply" class="btn btn-accent-solid">교체 후 수치 프리셋에 적용</button></div>`;
    }


    /**
     * 육각 수정 목걸이 0스택/3스택 식 병합:
     * 달라지는 데미지 % 줄만 0/3스택 하위 목록으로 병기하고 나머지 공통 스탯은 1회만 출력
     */
    function mergePairSteps(pair) {
      if (pair.r0.status !== 'ok') return [];
      if (!pair.isRange) return [...pair.r0.steps];

      const s0List = pair.r0.steps || [];
      const s3List = pair.r3.steps || [];
      const merged = [];
      const maxLen = Math.max(s0List.length, s3List.length);
      const dmgPattern = /^(데미지 % \[육각 수정 목걸이 ⭐\d+) · ([^\]]+)\]: (.*)$/;

      for (let i = 0; i < maxLen; i++) {
        const a = s0List[i];
        const b = s3List[i];
        if (a === b) {
          if (a) merged.push(a);
          continue;
        }
        if (a && b) {
          const m0 = dmgPattern.exec(a);
          const m3 = dmgPattern.exec(b);
          if (m0 && m3) {
            merged.push(
              `${m0[1]}]:<ul class="formula-sublist"><li>${m0[2]}: ${m0[3]}</li><li>${m3[2]}: ${m3[3]}</li></ul>`
            );
            continue;
          }
        }
        if (a) merged.push(`0스택 · ${a}`);
        if (b) merged.push(`3스택 · ${b}`);
      }
      return merged;
    }

    function pushPairFormula(formulaSections, baseTitle, pair) {
      if (pair.r0.status !== 'ok') return;
      formulaSections.push({ title: baseTitle, steps: mergePairSteps(pair) });
    }

    function summarizeComparisonBlock(title, pairA, pairB) {
      if (pairA.r0.status !== 'ok' || pairB.r0.status !== 'ok') return null;

      const a0 = pairA.r0, a3 = pairA.r3;
      const b0 = pairB.r0, b3 = pairB.r3;
      const adv0 = ((a0.mult / b0.mult) - 1) * 100;
      const adv3 = ((a3.mult / b3.mult) - 1) * 100;
      const hasRange = pairA.isRange || pairB.isRange;

      let winnerType = 'tie';
      let winnerText = '두 옵션의 최종 DPS 효율이 동일합니다.';

      if (Math.abs(adv0) < 1e-9 && Math.abs(adv3) < 1e-9) {
        winnerType = 'tie';
      } else if (adv0 >= -1e-9 && adv3 >= -1e-9) {
        winnerType = 'a';
        const diffStr = formatPercentRange(Math.min(adv0, adv3), Math.max(adv0, adv3));
        winnerText = `옵션 A가 옵션 B 대비 최종 딜 ${diffStr} 높음${hasRange ? ' (육목 0~3 스택)' : ''}`;
      } else if (adv0 <= 1e-9 && adv3 <= 1e-9) {
        winnerType = 'b';
        const bAdv0 = ((b0.mult / a0.mult) - 1) * 100;
        const bAdv3 = ((b3.mult / a3.mult) - 1) * 100;
        const diffStr = formatPercentRange(Math.min(bAdv0, bAdv3), Math.max(bAdv0, bAdv3));
        winnerText = `옵션 B가 옵션 A 대비 최종 딜 ${diffStr} 높음${hasRange ? ' (육목 0~3 스택)' : ''}`;
      } else {
        const s0 = adv0 > 0
          ? `0스택: 옵션 A ${formatPercent(adv0)} 우세`
          : `0스택: 옵션 B ${formatPercent(((b0.mult / a0.mult) - 1) * 100)} 우세`;
        const s3 = adv3 > 0
          ? `3스택: 옵션 A ${formatPercent(adv3)} 우세`
          : `3스택: 옵션 B ${formatPercent(((b3.mult / a3.mult) - 1) * 100)} 우세`;
        winnerType = 'tie';
        winnerText = `육각 수정 목걸이 스택 수에 따라 우위 변동 (${s0} / ${s3})`;
      }

      let shortWinText = '두 옵션 동일';
      if (winnerType === 'a') {
        const diffStr = formatPercentRange(Math.min(adv0, adv3), Math.max(adv0, adv3));
        shortWinText = `옵션 A ${diffStr} 우세`;
      } else if (winnerType === 'b') {
        const bAdv0 = ((b0.mult / a0.mult) - 1) * 100;
        const bAdv3 = ((b3.mult / a3.mult) - 1) * 100;
        const diffStr = formatPercentRange(Math.min(bAdv0, bAdv3), Math.max(bAdv0, bAdv3));
        shortWinText = `옵션 B ${diffStr} 우세`;
      } else if (Math.abs(adv0) >= 1e-9 || Math.abs(adv3) >= 1e-9) {
        shortWinText = '목걸이 스택별 우위 변동';
      }

      return {
        title: title || '',
        rateA: formatPercentRange(a0.ratePct, a3.ratePct),
        isRangeA: pairA.isRange,
        relicsA: pairA.appliedRelics || [],
        colorA: getRateColorTypeRange(a0.ratePct, a3.ratePct),
        rateB: formatPercentRange(b0.ratePct, b3.ratePct),
        isRangeB: pairB.isRange,
        relicsB: pairB.appliedRelics || [],
        colorB: getRateColorTypeRange(b0.ratePct, b3.ratePct),
        winnerType,
        winnerText,
        shortWinText,
      };
    }

    function renderComparisonBlock(title, pairA, pairB) {
      if (pairA.r0.status !== 'ok') return renderStatusBox(pairA.r0);
      if (pairB.r0.status !== 'ok') return renderStatusBox(pairB.r0);

      const a0 = pairA.r0, a3 = pairA.r3;
      const b0 = pairB.r0, b3 = pairB.r3;

      const adv0 = ((a0.mult / b0.mult) - 1) * 100;
      const adv3 = ((a3.mult / b3.mult) - 1) * 100;
      const hasRange = pairA.isRange || pairB.isRange;

      let winClassA = '';
      let winClassB = '';
      let winnerHTML = '';

      if (Math.abs(adv0) < 1e-9 && Math.abs(adv3) < 1e-9) {
        winnerHTML = `<div class="winner-banner">두 옵션의 최종 DPS 효율이 동일합니다.</div>`;
      } else if (adv0 >= -1e-9 && adv3 >= -1e-9) {
        winClassA = 'win-a';
        const diffStr = formatPercentRange(Math.min(adv0, adv3), Math.max(adv0, adv3));
        winnerHTML = `<div class="winner-banner win-a tabular-nums">옵션 A가 옵션 B 대비 최종 딜 <span class="text-gain">${diffStr}</span> 높음${hasRange ? ` (${renderMiniRelicIconHTML('hexNecklace')} 0~3 스택)` : ''}</div>`;
      } else if (adv0 <= 1e-9 && adv3 <= 1e-9) {
        winClassB = 'win-b';
        const bAdv0 = ((b0.mult / a0.mult) - 1) * 100;
        const bAdv3 = ((b3.mult / a3.mult) - 1) * 100;
        const diffStr = formatPercentRange(Math.min(bAdv0, bAdv3), Math.max(bAdv0, bAdv3));
        winnerHTML = `<div class="winner-banner win-b tabular-nums">옵션 B가 옵션 A 대비 최종 딜 <span>${diffStr}</span> 높음${hasRange ? ` (${renderMiniRelicIconHTML('hexNecklace')} 0~3 스택)` : ''}</div>`;
      } else {
        const s0 = adv0 > 0
          ? `0스택: 옵션 A ${formatPercent(adv0)} 우세`
          : `0스택: 옵션 B ${formatPercent(((b0.mult / a0.mult) - 1) * 100)} 우세`;
        const s3 = adv3 > 0
          ? `3스택: 옵션 A ${formatPercent(adv3)} 우세`
          : `3스택: 옵션 B ${formatPercent(((b3.mult / a3.mult) - 1) * 100)} 우세`;
        winnerHTML = `<div class="winner-banner tabular-nums">육각 수정 목걸이 스택 수에 따라 우위가 달라집니다. (${s0} / ${s3})</div>`;
      }

      return `
        <div class="split-section">
          ${title ? `<div class="split-title">${title}</div>` : ''}
          <div class="compare-grid">
            <div class="compare-card ${winClassA}">
              <div class="hero-label">옵션 A</div>
              <div class="hero-value tabular-nums ${getRateColorClassRange(a0.ratePct, a3.ratePct)}">${formatPercentRange(a0.ratePct, a3.ratePct)}</div>
              ${renderAppliedRelicsHTML(pairA.appliedRelics, pairA.isRange)}
            </div>
            <div class="compare-card ${winClassB}">
              <div class="hero-label">옵션 B</div>
              <div class="hero-value tabular-nums ${getRateColorClassRange(b0.ratePct, b3.ratePct)}">${formatPercentRange(b0.ratePct, b3.ratePct)}</div>
              ${renderAppliedRelicsHTML(pairB.appliedRelics, pairB.isRange)}
            </div>
          </div>
          ${winnerHTML}
        </div>
      `;
    }

    function renderSwapOptionItemsHTML(rows) {
      const options = (Array.isArray(rows) ? rows : []).map(formatShareStatRow).filter(Boolean);
      if (!options.length) return '없음';
      return `
        <div class="swap-summary-options">
          ${options.map((option, index) => `
            <span class="swap-summary-stat">
              ${highlightUniqueNames(option)}${index < options.length - 1 ? '<span class="swap-summary-separator" aria-hidden="true"> · </span>' : ''}
            </span>
          `).join('')}
        </div>
      `;
    }

    function renderSwapSummaryHTML(rateText, rateClass = '', appliedRelicsHTML = '') {
      return `
        <div class="swap-summary-grid">
          <div class="swap-summary-part">
            <div class="swap-summary-title loss-title">빠질 옵션</div>
            <div class="swap-summary-value">${renderSwapOptionItemsHTML(appState.tabC.removed)}</div>
          </div>
          <div class="swap-summary-part">
            <div class="swap-summary-title gain-title">추가될 옵션</div>
            <div class="swap-summary-value">${renderSwapOptionItemsHTML(appState.tabC.added)}</div>
          </div>
          <div class="swap-summary-part swap-summary-result ${rateClass}">
            <div class="swap-summary-title">교체 후 DPS 변동</div>
            <div class="swap-summary-value tabular-nums ${rateClass ? `text-${rateClass}` : ''}">
              ${escapeHTML(rateText)}
            </div>
            ${appliedRelicsHTML}
          </div>
        </div>
      `;
    }

    function renderSwapSplitSummaryHTML(pairBoss, pairNorm, commonRelicsHTML) {
      const renderResult = (title, pair) => {
        const isValid = pair.r0.status === 'ok';
        const rateClass = isValid ? getRateBoxClassRange(pair.r0.ratePct, pair.r3.ratePct) : 'loss';
        const rateColorClass = isValid ? getRateColorClassRange(pair.r0.ratePct, pair.r3.ratePct) : 'text-loss';
        const rateText = isValid
          ? formatPercentRange(pair.r0.ratePct, pair.r3.ratePct)
          : escapeHTML(pair.r0.message);
        return `
          <div class="swap-split-result ${rateClass}">
            <div class="swap-split-result-title">${title}</div>
            <div class="swap-split-result-value tabular-nums ${rateColorClass}">${rateText}</div>
          </div>
        `;
      };

      return `
        <div class="swap-split-card">
          <div class="swap-common-options">
            <div class="swap-common-option">
              <div class="swap-summary-title loss-title">빠질 옵션</div>
              <div class="swap-summary-value">${renderSwapOptionItemsHTML(appState.tabC.removed)}</div>
            </div>
            <div class="swap-common-option">
              <div class="swap-summary-title gain-title">추가될 옵션</div>
              <div class="swap-summary-value">${renderSwapOptionItemsHTML(appState.tabC.added)}</div>
            </div>
          </div>
          <div class="swap-split-results">
            ${renderResult('보스 대상', pairBoss)}
            ${renderResult('일반 대상', pairNorm)}
          </div>
          ${commonRelicsHTML ? `<div class="swap-common-relics">${commonRelicsHTML}</div>` : ''}
        </div>
      `;
    }

    function renderStep3() {
      const container = document.getElementById('step3-container');
      const activeRows = getActiveRowsForCurrentTab();
      const effectiveCurrent = getEffectiveCurrentState();
      const onePctRefHTML = renderOnePctRefBoxHTML(activeRows);
      const activePresetName = getActivePreset().name;
      const relicSummary = getEquippedRelicsSummaryText();
      const equippedRelics = getEquippedRelicsList();
      lastShareData = null;
      pendingSwapApply = null;
      currentWarnings = [];

      const SKILL_UNSUPPORTED_MSG = '현재 레벨에서는 4스렙, 모스렙 계산이 지원되지 않습니다.';
      const isSkillRow = row => row && (row.statId === 'skill4thLevel' || row.statId === 'allSkillLevel');
      const levelNow = parseNum(appState.current.charLevel);
      const skillLevelBlocked = appState.current.charLevel !== '' && Number.isFinite(levelNow) && (levelNow < 100 || levelNow > 140);
      const partialSkillTab = appState.activeTab === 'A' || (appState.activeTab === 'D' && appState.tabD.mode !== 'composite');
      const skillWarningHTML = () => renderStatusBox({ status: 'error', message: SKILL_UNSUPPORTED_MSG });
      const checkRows = partialSkillTab && skillLevelBlocked ? activeRows.filter(row => !isSkillRow(row)) : activeRows;

      const missing = getMissingRequiredCurrentFields(checkRows);
      if (missing.length) {
        const required = getRequiredCurrentFields(checkRows);
        const names = missing.map(key => {
          const label = key === 'charLevel' ? '캐릭터 레벨' : (['skill4thLevel', 'allSkillLevel'].includes(key) ? CURRENT_FIELD_META[key].label : CURRENT_FIELD_META[key]?.label.replace(/^현재\s*/, '') || key);
          const minimum = key === 'charLevel' && required.minCharLevel === 4 && appState.current.charLevel !== ''
            ? '(4 이상)' : '';
          return `<strong>${escapeHTML(label)}</strong>${minimum}`;
        });
        container.innerHTML = `<div class="status-box missing-current-note">계산을 위해 ${names.join(', ')} 입력이 필요합니다.</div>`;
        updateShareActionsVisibility();
        return;
      }

      const requirements = getRequiredCurrentFields(checkRows);
      const characterLevel = parseNum(appState.current.charLevel);
      if (!partialSkillTab && requirements.needSkillLevels && (characterLevel < 100 || characterLevel > 140)) {
        container.innerHTML = skillWarningHTML();
        updateShareActionsVisibility();
        return;
      }

      /* -----------------------------------------------------------------------
         탭 A: 개별 스탯 / 종합 옵션 효율 순위
      ----------------------------------------------------------------------- */
      if (appState.activeTab === 'A') {
        const composite = appState.tabA.mode === 'composite';
        const allCandidates = composite
          ? appState.tabA.options.map(option => ({
              label: option.name,
              rows: option.rows.filter(row =>
                row.statId && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value))
              ),
            })).filter(option => option.rows.length)
          : appState.tabA.rows
              .filter(row => row.statId && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value)))
              .map(row => ({ label: formatStatWithVal(row.statId, parseNum(row.value)), rows: [row] }));
        const candidates = skillLevelBlocked
          ? allCandidates.filter(candidate => !candidate.rows.some(isSkillRow))
          : allCandidates;
        const skillExcluded = skillLevelBlocked && candidates.length < allCandidates.length;
        if (skillExcluded && candidates.length === 0) {
          container.innerHTML = skillWarningHTML();
          updateShareActionsVisibility();
          return;
        }
        const skillNoteHTML = skillExcluded ? skillWarningHTML() : '';
        const allCandidateRows = candidates.flatMap(candidate => candidate.rows);
        const activeIds = new Set(allCandidateRows.map(row => row.statId));
        const hasBoss = activeIds.has('bossDmg');
        const hasNormal = activeIds.has('normalDmg');
        const splitBossNormal = hasBoss && hasNormal;
        const warnings = getContextualWarnings(activeIds, { splitMode: splitBossNormal });

        if (candidates.length === 0) {
          container.innerHTML = renderStatusBox({ status: 'empty', message: '계산할 스탯을 선택하고 수치를 입력해 주세요.' }) + onePctRefHTML;
          updateShareActionsVisibility();
          return;
        }

        const calculated = [];
        const pending = [];
        const scenarioNotices = [];
        for (const candidate of candidates) {
          const labelWithVal = candidate.label;
          if (splitBossNormal) {
            const bossPair = evalScenarioPair([], candidate.rows, effectiveCurrent, 'boss');
            const normalPair = evalScenarioPair([], candidate.rows, effectiveCurrent, 'normal');
            if (bossPair.r0.status === 'ok' && normalPair.r0.status === 'ok') {
              const sortPair = appState.tabA.sortMode === 'normal' ? normalPair : bossPair;
              calculated.push({ ...candidate, labelWithVal, pair: sortPair, bossPair, normalPair,
                sortKey: (sortPair.r0.ratePct + sortPair.r3.ratePct) / 2 });
              scenarioNotices.push(...(bossPair.r0.notices || []), ...(normalPair.r0.notices || []));
            } else {
              pending.push({ labelWithVal, res: bossPair.r0.status !== 'ok' ? bossPair.r0 : normalPair.r0 });
            }
          } else {
            const pair = evalScenarioPair([], candidate.rows, effectiveCurrent, 'default');
            if (pair.r0.status === 'ok') {
              calculated.push({ ...candidate, labelWithVal, pair, sortKey: (pair.r0.ratePct + pair.r3.ratePct) / 2 });
              scenarioNotices.push(...(pair.r0.notices || []));
            } else pending.push({ labelWithVal, res: pair.r0 });
          }
        }

        const allWarnings = [...new Set([...scenarioNotices, ...warnings])];

        if (calculated.length === 0) {
          const firstErr = pending[0]?.res || { status: 'empty', message: '계산할 옵션을 입력해 주세요.' };
          container.innerHTML = renderStatusBox(firstErr) + onePctRefHTML + renderWarningsHTML(allWarnings) + skillNoteHTML;
          updateShareActionsVisibility();
          return;
        }

        let mainHTML = '';
        const formulaSections = [];
        calculated.sort((a, b) => b.sortKey - a.sortKey);
        const sortToggleHTML = splitBossNormal ? `
          <div class="result-sort-toggle" role="group" aria-label="보스/일반 기준 정렬">
            <button type="button" class="${appState.tabA.sortMode !== 'normal' ? 'active' : ''}" data-sort-mode="boss">보스 기준 정렬</button>
            <button type="button" class="${appState.tabA.sortMode === 'normal' ? 'active' : ''}" data-sort-mode="normal">일반 기준 정렬</button>
          </div>
        ` : '';

        if (!splitBossNormal && !composite && candidates.length === 1 && calculated.length === 1) {
          const item = calculated[0];
          const { r0, r3, isRange, appliedRelics } = item.pair;
          mainHTML = `
            <div class="hero-box ${getRateBoxClassRange(r0.ratePct, r3.ratePct)}">
              <div class="hero-label">${highlightUniqueNames(item.labelWithVal)} · 최종 DPS 상승률</div>
              <div class="hero-value tabular-nums ${getRateColorClassRange(r0.ratePct, r3.ratePct)}">${formatPercentRange(r0.ratePct, r3.ratePct)}</div>
              ${renderAppliedRelicsHTML(appliedRelics, isRange)}
            </div>
          `;
          pushPairFormula(formulaSections, '', item.pair);
        } else {
          mainHTML = `
            <div class="rank-list">
              ${calculated.map((item, idx) => {
                const { r0, r3, isRange, appliedRelics } = item.pair;
                const primaryIsNormal = appState.tabA.sortMode === 'normal';
                const primaryPair = primaryIsNormal ? item.normalPair : item.bossPair;
                const secondaryPair = primaryIsNormal ? item.bossPair : item.normalPair;
                return `
                  <div class="rank-item ${idx === 0 ? 'rank-first' : ''} ${splitBossNormal ? 'rank-dual' : ''}">
                    <div class="rank-left">
                      <span class="rank-badge">${idx + 1}위</span>
                      <span class="rank-name">${highlightUniqueNames(item.labelWithVal)}${composite && item.rows.some(row => isSpecialPotentialStat(STAT_MAP[row.statId])) ? ` <small>(${highlightUniqueNames(formatShareStatRows(item.rows))})</small>` : ''}</span>
                    </div>
                    ${splitBossNormal ? `
                      <div class="rank-dual-values tabular-nums">
                        <div class="rank-dual-primary ${getRateColorClassRange(primaryPair.r0.ratePct, primaryPair.r3.ratePct)}">
                          <span class="rank-dual-label">${primaryIsNormal ? '일반' : '보스'}</span>
                          <span>${formatPercentRange(primaryPair.r0.ratePct, primaryPair.r3.ratePct)}</span>
                        </div>
                        <div class="rank-dual-secondary">
                          <span>${primaryIsNormal ? '보스' : '일반'}</span>
                          <span>${formatPercentRange(secondaryPair.r0.ratePct, secondaryPair.r3.ratePct)}</span>
                        </div>
                        ${renderAppliedRelicsHTML([...new Set([...(item.bossPair.appliedRelics || []), ...(item.normalPair.appliedRelics || [])])], item.bossPair.isRange || item.normalPair.isRange)}
                      </div>
                    ` : `
                      <span class="rank-val tabular-nums ${getRateColorClassRange(r0.ratePct, r3.ratePct)}">
                        ${formatPercentRange(r0.ratePct, r3.ratePct)}
                        ${renderAppliedRelicsHTML(appliedRelics, isRange)}
                      </span>
                    `}
                  </div>
                `;
              }).join('')}
            </div>
          `;
          calculated.forEach((item, idx) => {
            if (splitBossNormal) {
              pushPairFormula(formulaSections, `보스 기준 · ${idx + 1}위 · ${item.labelWithVal}`, item.bossPair);
              pushPairFormula(formulaSections, `일반 기준 · ${idx + 1}위 · ${item.labelWithVal}`, item.normalPair);
            } else pushPairFormula(formulaSections, `${idx + 1}위 · ${item.labelWithVal}`, item.pair);
          });
        }

        lastShareData = {
          tab: 'A',
          tabTitle: '효율 계산/비교',
          composite,
          presetName: activePresetName,
          relicSummary,
          equippedRelics,
          splitBossNormal,
          sortMode: appState.tabA.sortMode || 'boss',
          aItems: calculated.map(item => ({
            label: composite ? item.labelWithVal : formatShareStatRows(item.rows),
            rateText: formatPercentRange(item.pair.r0.ratePct, item.pair.r3.ratePct),
            isRange: item.bossPair ? item.bossPair.isRange || item.normalPair.isRange : item.pair.isRange,
            appliedRelics: item.bossPair
              ? [...new Set([...(item.bossPair.appliedRelics || []), ...(item.normalPair.appliedRelics || [])])]
              : item.pair.appliedRelics || [],
            colorType: getRateColorTypeRange(item.pair.r0.ratePct, item.pair.r3.ratePct),
            bossRateText: item.bossPair && formatPercentRange(item.bossPair.r0.ratePct, item.bossPair.r3.ratePct),
            normalRateText: item.normalPair && formatPercentRange(item.normalPair.r0.ratePct, item.normalPair.r3.ratePct),
            bossIsRange: item.bossPair?.isRange || false,
            normalIsRange: item.normalPair?.isRange || false,
            optionName: composite ? item.labelWithVal : null,
            details: composite ? item.rows.map(formatShareStatRow) : [],
            rows: item.rows.map(row => ({ statId: row.statId, value: String(row.value) })),
          })),
        };
        updateShareActionsVisibility();

        const pendingHTML = pending.length > 0 ? `
          <div class="pending-box">
            ${pending.map(p => `<div>• <strong>${p.labelWithVal}</strong>: ${p.res.message}</div>`).join('')}
          </div>
        ` : '';
        const relicNoticesHTML = renderRelicNoticesHTML(activeIds, effectiveCurrent);

        container.innerHTML = `
          ${sortToggleHTML}
          ${mainHTML}
          ${pendingHTML}
          ${relicNoticesHTML}
          ${renderWarningsHTML(allWarnings)}
          ${onePctRefHTML}
          ${renderFormulaAccordionHTML(formulaSections)}
          ${skillNoteHTML}
        `;
        return;
      }

      /* -----------------------------------------------------------------------
         탭 B: 스탯 비교 (한쪽 내부에 보뎀+일뎀 공존 시만 분리, 좌우 각각은 단일 비교)
      ----------------------------------------------------------------------- */
      if (appState.activeTab === 'B') {
        const ratioRefHTML = renderRatioRefBoxHTML();
        const aHasBoss = appState.tabB.optionA.some(r => r.statId === 'bossDmg' && parseNum(r.value) > 0);
        const aHasNorm = appState.tabB.optionA.some(r => r.statId === 'normalDmg' && parseNum(r.value) > 0);
        const bHasBoss = appState.tabB.optionB.some(r => r.statId === 'bossDmg' && parseNum(r.value) > 0);
        const bHasNorm = appState.tabB.optionB.some(r => r.statId === 'normalDmg' && parseNum(r.value) > 0);
        const splitBossNormal = (aHasBoss && aHasNorm) || (bHasBoss && bHasNorm);

        const activeIds = new Set(
          activeRows.filter(r => r.statId && parseNum(r.value) > 0).map(r => r.statId)
        );
        const warnings = getContextualWarnings(activeIds, { splitMode: splitBossNormal });

        if (splitBossNormal) {
          const bossA = evalScenarioPair([], appState.tabB.optionA, effectiveCurrent, 'boss');
          const bossB = evalScenarioPair([], appState.tabB.optionB, effectiveCurrent, 'boss');
          const normA = evalScenarioPair([], appState.tabB.optionA, effectiveCurrent, 'normal');
          const normB = evalScenarioPair([], appState.tabB.optionB, effectiveCurrent, 'normal');

          const scenarioNotices = [
            ...(bossA.r0.notices || []), ...(bossB.r0.notices || []),
            ...(normA.r0.notices || []), ...(normB.r0.notices || []),
          ];
          const allWarnings = [...new Set([...scenarioNotices, ...warnings])];
          const hasAnyOk = (bossA.r0.status === 'ok' && bossB.r0.status === 'ok') ||
                           (normA.r0.status === 'ok' && normB.r0.status === 'ok');
          const relicNoticesHTML = hasAnyOk ? renderRelicNoticesHTML(activeIds, effectiveCurrent) : '';

          const bBlocks = [
            summarizeComparisonBlock('보스 몬스터 기준 비교', bossA, bossB),
            summarizeComparisonBlock('일반 몬스터 기준 비교', normA, normB),
          ].filter(Boolean);
          if (bBlocks.length > 0) {
            lastShareData = {
              tab: 'B',
              tabTitle: '스탯 비교',
              presetName: activePresetName,
              relicSummary,
              equippedRelics,
              bOptA: appState.tabB.optionA.map(formatShareStatRow).filter(Boolean),
              bOptB: appState.tabB.optionB.map(formatShareStatRow).filter(Boolean),
              bRowsA: appState.tabB.optionA.map(row => ({ statId: row.statId, value: String(row.value) })),
              bRowsB: appState.tabB.optionB.map(row => ({ statId: row.statId, value: String(row.value) })),
              bBlocks,
            };
          }
          updateShareActionsVisibility();

          const formulaSections = [];
          pushPairFormula(formulaSections, '보스 기준 - 옵션 A', bossA);
          pushPairFormula(formulaSections, '보스 기준 - 옵션 B', bossB);
          pushPairFormula(formulaSections, '일반 몬스터 기준 - 옵션 A', normA);
          pushPairFormula(formulaSections, '일반 몬스터 기준 - 옵션 B', normB);

          container.innerHTML = `
            ${renderComparisonBlock('보스 몬스터 기준 비교', bossA, bossB)}
            <div class="split-divider">
              ${renderComparisonBlock('일반 몬스터 기준 비교', normA, normB)}
            </div>
            ${relicNoticesHTML}
            ${renderWarningsHTML(allWarnings)}
            ${ratioRefHTML}
            ${onePctRefHTML}
            ${renderFormulaAccordionHTML(formulaSections)}
          `;
        } else {
          const pairA = evalScenarioPair([], appState.tabB.optionA, effectiveCurrent, 'default');
          const pairB = evalScenarioPair([], appState.tabB.optionB, effectiveCurrent, 'default');
          const allWarnings = [...new Set([...(pairA.r0.notices || []), ...(pairB.r0.notices || []), ...warnings])];
          const relicNoticesHTML = (pairA.r0.status === 'ok' && pairB.r0.status === 'ok')
            ? renderRelicNoticesHTML(activeIds, effectiveCurrent)
            : '';

          const blk = summarizeComparisonBlock('', pairA, pairB);
          if (blk) {
            lastShareData = {
              tab: 'B',
              tabTitle: '스탯 비교',
              presetName: activePresetName,
              relicSummary,
              equippedRelics,
              bOptA: appState.tabB.optionA.map(formatShareStatRow).filter(Boolean),
              bOptB: appState.tabB.optionB.map(formatShareStatRow).filter(Boolean),
              bRowsA: appState.tabB.optionA.map(row => ({ statId: row.statId, value: String(row.value) })),
              bRowsB: appState.tabB.optionB.map(row => ({ statId: row.statId, value: String(row.value) })),
              bBlocks: [blk],
            };
          }
          updateShareActionsVisibility();

          const formulaSections = [];
          pushPairFormula(formulaSections, '옵션 A 계산 과정', pairA);
          pushPairFormula(formulaSections, '옵션 B 계산 과정', pairB);

          container.innerHTML = `
            ${renderComparisonBlock('', pairA, pairB)}
            ${relicNoticesHTML}
            ${renderWarningsHTML(allWarnings)}
            ${ratioRefHTML}
            ${onePctRefHTML}
            ${renderFormulaAccordionHTML(formulaSections)}
          `;
        }
        return;
      }

      /* -----------------------------------------------------------------------
         탭 C: 스탯 교체 (보뎀+일뎀 시 분리 출력 유지, 환산비·손익분기점 제외)
      ----------------------------------------------------------------------- */
      if (appState.activeTab === 'C') {
        const ratioRefHTML = renderRatioRefBoxHTML();
        const hasPositiveBoss = activeRows.some(r => r.statId === 'bossDmg' && parseNum(r.value) > 0);
        const hasPositiveNormal = activeRows.some(r => r.statId === 'normalDmg' && parseNum(r.value) > 0);
        const splitBossNormal = hasPositiveBoss && hasPositiveNormal;

        const activeIds = new Set(
          activeRows.filter(r => r.statId && parseNum(r.value) > 0).map(r => r.statId)
        );
        const warnings = getContextualWarnings(activeIds, { splitMode: splitBossNormal });

        if (splitBossNormal) {
          const pairBoss = evalScenarioPair(appState.tabC.removed, appState.tabC.added, effectiveCurrent, 'boss');
          const pairNorm = evalScenarioPair(appState.tabC.removed, appState.tabC.added, effectiveCurrent, 'normal');
          const allWarnings = [...new Set([...(pairBoss.r0.notices || []), ...(pairNorm.r0.notices || []), ...warnings])];

          if (pairBoss.r0.status !== 'ok' && pairNorm.r0.status !== 'ok') {
            container.innerHTML = renderStatusBox(pairBoss.r0) + ratioRefHTML + onePctRefHTML + renderWarningsHTML(allWarnings);
            updateShareActionsVisibility();
            return;
          }

          const cResults = [];
          if (pairBoss.r0.status === 'ok') {
            cResults.push({
              label: '보스 대상',
              rateText: formatPercentRange(pairBoss.r0.ratePct, pairBoss.r3.ratePct),
              isRange: pairBoss.isRange,
              appliedRelics: pairBoss.appliedRelics || [],
              colorType: getRateColorTypeRange(pairBoss.r0.ratePct, pairBoss.r3.ratePct),
            });
          }
          if (pairNorm.r0.status === 'ok') {
            cResults.push({
              label: '일반 대상',
              rateText: formatPercentRange(pairNorm.r0.ratePct, pairNorm.r3.ratePct),
              isRange: pairNorm.isRange,
              appliedRelics: pairNorm.appliedRelics || [],
              colorType: getRateColorTypeRange(pairNorm.r0.ratePct, pairNorm.r3.ratePct),
            });
          }
          if (cResults.length > 0) {
            lastShareData = {
              tab: 'C',
              tabTitle: '옵션 교체',
              presetName: activePresetName,
              relicSummary,
              equippedRelics,
              cRemoved: appState.tabC.removed.map(formatShareStatRow).filter(Boolean),
              cRemovedRows: appState.tabC.removed.map(row => ({ statId: row.statId, value: String(row.value) })),
              cAdded: appState.tabC.added.map(formatShareStatRow).filter(Boolean),
              cAddedRows: appState.tabC.added.map(row => ({ statId: row.statId, value: String(row.value) })),
              cResults,
            };
          }
          updateShareActionsVisibility();

          const relicNoticesHTML = renderRelicNoticesHTML(activeIds, effectiveCurrent);
          const formulaSections = [];
          pushPairFormula(formulaSections, '보스 몬스터 기준', pairBoss);
          pushPairFormula(formulaSections, '일반 몬스터 기준', pairNorm);
          const sharedRelicIds = [...new Set([
            ...(pairBoss.appliedRelics || []),
            ...(pairNorm.appliedRelics || []),
          ])];
          const sharedRelicsHTML = renderAppliedRelicsHTML(
            sharedRelicIds,
            pairBoss.isRange || pairNorm.isRange,
            true
          );

          container.innerHTML = `
            ${renderSwapSplitSummaryHTML(pairBoss, pairNorm, sharedRelicsHTML)}
            ${relicNoticesHTML}
            ${renderWarningsHTML(allWarnings)}
            ${ratioRefHTML}
            ${onePctRefHTML}
            ${renderFormulaAccordionHTML(formulaSections)}
            ${renderSwapApplyButtonHTML()}
          `;
        } else {
          const pair = evalScenarioPair(appState.tabC.removed, appState.tabC.added, effectiveCurrent, 'default');
          const allWarnings = [...new Set([...(pair.r0.notices || []), ...warnings])];
          if (pair.r0.status !== 'ok') {
            container.innerHTML = renderStatusBox(pair.r0) + ratioRefHTML + onePctRefHTML + renderWarningsHTML(allWarnings);
            updateShareActionsVisibility();
            return;
          }

          lastShareData = {
            tab: 'C',
            tabTitle: '옵션 교체',
            presetName: activePresetName,
            relicSummary,
            equippedRelics,
            cRemoved: appState.tabC.removed.map(formatShareStatRow).filter(Boolean),
            cRemovedRows: appState.tabC.removed.map(row => ({ statId: row.statId, value: String(row.value) })),
            cAdded: appState.tabC.added.map(formatShareStatRow).filter(Boolean),
            cAddedRows: appState.tabC.added.map(row => ({ statId: row.statId, value: String(row.value) })),
            cResults: [{
              label: '교체 후 최종 DPS 변동',
              rateText: formatPercentRange(pair.r0.ratePct, pair.r3.ratePct),
              isRange: pair.isRange,
              appliedRelics: pair.appliedRelics || [],
              colorType: getRateColorTypeRange(pair.r0.ratePct, pair.r3.ratePct),
            }],
          };
          updateShareActionsVisibility();

          const relicNoticesHTML = renderRelicNoticesHTML(activeIds, effectiveCurrent);
          const formulaSections = [];
          pushPairFormula(formulaSections, '', pair);
          container.innerHTML = `
            ${renderSwapSummaryHTML(
              formatPercentRange(pair.r0.ratePct, pair.r3.ratePct),
              getRateBoxClassRange(pair.r0.ratePct, pair.r3.ratePct),
              renderAppliedRelicsHTML(pair.appliedRelics, pair.isRange)
            )}
            ${relicNoticesHTML}
            ${renderWarningsHTML(allWarnings)}
            ${ratioRefHTML}
            ${onePctRefHTML}
            ${renderFormulaAccordionHTML(formulaSections)}
            ${renderSwapApplyButtonHTML()}
          `;
        }
        return;
      }

      /* -----------------------------------------------------------------------
         탭 D: 스탯 환산 (좌 M개 × 우 N개 병렬 그룹 환산)
      ----------------------------------------------------------------------- */
      if (appState.tabD.mode === 'composite') {
        const leftRows = appState.tabD.compositeLeft.filter(row =>
          row.statId && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value))
        );
        const rightRows = appState.tabD.compositeRight.filter(row =>
          row.statId && STAT_MAP[row.statId] && Number.isFinite(parseNum(row.value))
        );
        if (!leftRows.length || !rightRows.length) {
          container.innerHTML = renderStatusBox({ status: 'empty', message: '평가할 옵션과 기준 옵션에 각각 유효한 스탯을 입력해 주세요.' }) + onePctRefHTML;
          updateShareActionsVisibility();
          return;
        }
        const allRows = [...leftRows, ...rightRows];
        const activeIds = new Set(allRows.map(row => row.statId));
        const splitBossNormal = activeIds.has('bossDmg') && activeIds.has('normalDmg');
        const warnings = getContextualWarnings(activeIds, { splitMode: splitBossNormal });
        const modes = splitBossNormal ? [
          { key: 'boss', label: '보스 대상' },
          { key: 'normal', label: '일반 몬스터 대상' },
        ] : [{ key: 'default', label: '' }];
        const neckEq = effectiveCurrent.relics.hexNecklace.equipped &&
          allRows.some(row => row.statId === 'dmg');
        const resultRows = [];
        const formulaSections = [];
        const scenarioNotices = [];
        let impossibleTargetMismatch = false;

        const contributesInMode = (rows, mode) => rows.some(row =>
          mode === 'boss' ? row.statId !== 'normalDmg' : mode === 'normal' ? row.statId !== 'bossDmg' : true
        );
        const modeTitle = mode => mode.label ? `${mode.label} · ` : '';
        const scenarioDetailSteps = (result0, result3, isRange) => {
          const describe = (result, stack) => [
            ...(isRange ? [`육각 수정 목걸이 ${stack}스택 적용`] : []),
            ...(result.steps || []),
            `최종 DPS 배율: ×${result.mult.toFixed(5)} · 증감률: ${formatPercent(result.ratePct)}`,
          ];
          return isRange
            ? [...describe(result0, 0), ...describe(result3, 3)]
            : describe(result0, 0);
        };
        const multiplierText = value => Number.isFinite(value) ? `×${value.toFixed(5)}` : '계산 불가';
        const conversionFormulaStep = (conversion, stackLabel) => {
          const ratio = Number.isFinite(conversion.ratio) ? `${formatRefValue(conversion.ratio)}배` : '계산 불가';
          const targetMult = multiplierText(conversion.targetMult);
          const matchedMult = multiplierText(conversion.rightAtRatio?.mult);
          return `${stackLabel}: 기준 옵션을 N회분으로 스케일링(합연산 v×N, 최종 데미지 ((1+v/100)^N−1)×100, 공속/방관 포화식)해 계산한 배율 f(N)이 평가 옵션 배율 ${targetMult}과 일치하는 N을 70회 이분 탐색 → N=${ratio}; 검산 f(N)=${matchedMult}`;
        };

        for (const mode of modes) {
          if (splitBossNormal &&
              (!contributesInMode(leftRows, mode.key) || !contributesInMode(rightRows, mode.key))) {
            impossibleTargetMismatch = true;
            continue;
          }
          const conversion0 = calcCompositeConversion(leftRows, rightRows, effectiveCurrent, mode.key, { necklaceStack: 0 });
          const conversion3 = neckEq
            ? calcCompositeConversion(leftRows, rightRows, effectiveCurrent, mode.key, { necklaceStack: 3 })
            : conversion0;
          const left0 = calculateScenario([], leftRows, effectiveCurrent, mode.key, { necklaceStack: 0 });
          const left3 = neckEq
            ? calculateScenario([], leftRows, effectiveCurrent, mode.key, { necklaceStack: 3 })
            : left0;
          const right0 = calculateScenario([], rightRows, effectiveCurrent, mode.key, { necklaceStack: 0 });
          const right3 = neckEq
            ? calculateScenario([], rightRows, effectiveCurrent, mode.key, { necklaceStack: 3 })
            : right0;
          const leftIsRange = Math.abs(left0.ratePct - left3.ratePct) > 1e-9;
          const rightIsRange = Math.abs(right0.ratePct - right3.ratePct) > 1e-9;
          const canRange = neckEq && conversion0.status === 'ok' && conversion3.status === 'ok' &&
            Math.abs(conversion0.ratio - conversion3.ratio) > 1e-8;
          const relics = RELICS.map(relic => relic.id).filter(id =>
            (left0.appliedRelics || []).includes(id) || (left3.appliedRelics || []).includes(id) ||
            (conversion0.rightAtRatio?.appliedRelics || []).includes(id) ||
            (conversion3.rightAtRatio?.appliedRelics || []).includes(id)
          );
          const notices = [
            ...(left0.notices || []), ...(left3.notices || []),
            ...(right0.notices || []), ...(right3.notices || []),
            ...(conversion0.rightAtRatio?.notices || []), ...(conversion3.rightAtRatio?.notices || []),
          ];
          scenarioNotices.push(...notices);

          if (left0.status === 'ok' && left3.status === 'ok') {
            formulaSections.push({
              title: `${modeTitle(mode)}① 평가할 옵션 계산 과정`,
              steps: scenarioDetailSteps(left0, left3, leftIsRange),
            });
          }
          if (right0.status === 'ok' && right3.status === 'ok') {
            formulaSections.push({
              title: `${modeTitle(mode)}② 기준 옵션 계산 과정`,
              steps: scenarioDetailSteps(right0, right3, rightIsRange),
            });
          }

          if (conversion0.status === 'ok' && conversion3.status === 'ok' &&
              left0.status === 'ok' && left3.status === 'ok' &&
              right0.status === 'ok' && right3.status === 'ok') {
            const ratioText = canRange
              ? `${formatRefValue(Math.min(conversion0.ratio, conversion3.ratio))}배 ~ ${formatRefValue(Math.max(conversion0.ratio, conversion3.ratio))}배`
              : `${formatRefValue(conversion0.ratio)}배`;
            resultRows.push({
              label: mode.label,
              ratioText,
              leftRateText: formatPercentRange(left0.ratePct, left3.ratePct),
              rightRateText: formatPercentRange(right0.ratePct, right3.ratePct),
              leftIsRange,
              rightIsRange,
              isRange: canRange || leftIsRange || rightIsRange,
              relics,
              colorType: getRateColorTypeRange(left0.ratePct, left3.ratePct),
            });
            formulaSections.push({
              title: `${modeTitle(mode)}③ 환산 배수 계산`,
              steps: neckEq
                ? [
                    conversionFormulaStep(conversion0, '육목 0스택'),
                    conversionFormulaStep(conversion3, '육목 3스택'),
                  ]
                : [
                    `기준 옵션을 N회분으로 스케일링(합연산 v×N, 최종 데미지 ((1+v/100)^N−1)×100, 공속/방관 포화식)해 계산한 배율 f(N)이 평가 옵션 배율 ${multiplierText(conversion0.targetMult)}과 일치하는 N을 70회 이분 탐색 → N=${formatRefValue(conversion0.ratio)}배; 검산 f(N)=${multiplierText(conversion0.rightAtRatio?.mult)}`,
                  ],
            });
          } else {
            const reason = conversion0.reason || conversion3.reason || left0.message || right0.message || '현재 조건에서 환산할 수 없습니다.';
            resultRows.push({
              label: mode.label,
              reason,
              status: [conversion0, conversion3, left0, left3, right0, right3]
                .some(result => ['missing', 'uncalculable'].includes(result.status)) ? 'missing' : 'unavail',
            });
            formulaSections.push({
              title: `${modeTitle(mode)}③ 환산 배수 계산`,
              steps: [`환산할 수 없습니다: ${escapeHTML(reason)}`],
            });
          }
        }

        const allWarnings = [...new Set([...scenarioNotices, ...warnings])];
        const mismatchMessage = splitBossNormal && impossibleTargetMismatch
          ? '보스 데미지와 일반 데미지는 적용 대상이 달라 직접 환산할 수 없습니다.'
          : '';
        if (resultRows.some(row => row.status === 'missing') &&
            resultRows.every(row => row.status === 'missing')) {
          container.innerHTML = renderStatusBox({ status: 'missing' });
          updateShareActionsVisibility();
          return;
        }
        if (mismatchMessage) {
          formulaSections.push({
            title: '③ 환산 배수 계산',
            steps: [mismatchMessage],
          });
        }
        const resultHTML = mismatchMessage
          ? `<div class="status-box error">${mismatchMessage}</div>`
          : resultRows.map(row => row.reason
            ? `<div class="convert-card unavail"><div class="convert-unavail-msg">${escapeHTML(row.label ? `${row.label}: ` : '')}${escapeHTML(row.reason)}</div></div>`
            : `
              <div class="composite-conversion-card">
                <div class="composite-conversion-title">${escapeHTML(row.label || '종합 옵션 환산 결과')}</div>
                <div class="composite-conversion-ratio composite-conversion-sentence tabular-nums"><span class="title-blue">평가 옵션</span>${escapeHTML(`(${formatShareStatRows(leftRows)})`)}은 <span class="title-green">기준 옵션</span>${escapeHTML(`(${formatShareStatRows(rightRows)})`)}의 <strong>${escapeHTML(row.ratioText)}</strong>입니다.</div>
                <div class="composite-conversion-summary tabular-nums">
                  <span>상세: 평가 ${row.leftRateText}${row.leftIsRange ? ' (육목 0~3 스택)' : ''} / 기준 ${row.rightRateText}${row.rightIsRange ? ' (육목 0~3 스택)' : ''}</span>
                </div>
                ${renderAppliedRelicsHTML(row.relics, row.isRange)}
              </div>
            `).join('');

        const shareRows = resultRows.filter(row => !row.reason).map(row => ({
          eqLeft: `${row.label ? row.label + ' · ' : ''}배수`,
          eqRight: `${row.ratioText} (평가 ${row.leftRateText} / 기준 ${row.rightRateText})`,
          isUnavail: false,
          isRange: row.isRange,
          appliedRelics: row.relics,
        }));
        if (shareRows.length || mismatchMessage) {
          lastShareData = {
            tab: 'D',
            tabTitle: '옵션 환산',
            presetName: activePresetName,
            relicSummary,
            equippedRelics,
            dGroups: [{
              baseLabel: '평가할 옵션',
              dpsText: resultRows.find(row => !row.reason)?.leftRateText || '환산 불가',
              rows: mismatchMessage
                ? [{ eqLeft: mismatchMessage, eqRight: '', isUnavail: true, isRange: false, appliedRelics: [] }]
                : shareRows,
            }],
            dComposite: {
              leftRows: leftRows.map(row => ({ statId: row.statId, value: String(row.value) })),
              rightRows: rightRows.map(row => ({ statId: row.statId, value: String(row.value) })),
              results: resultRows,
              mismatchMessage,
            },
          };
        }
        updateShareActionsVisibility();
        const relicNoticesHTML = renderRelicNoticesHTML(activeIds, effectiveCurrent);
        container.innerHTML = `
          <div class="composite-conversion-results">${resultHTML}</div>
          ${relicNoticesHTML}
          ${renderWarningsHTML(allWarnings)}
          ${renderFormulaAccordionHTML(formulaSections)}
        `;
        return;
      }

      const allBases = appState.tabD.baseRows.filter(r =>
        r.statId && STAT_MAP[r.statId] && Number.isFinite(parseNum(r.value))
      );
      const allTargets = [];
      const seenTargets = new Set();
      for (const r of appState.tabD.targetRows) {
        if (r.statId && STAT_MAP[r.statId] && !seenTargets.has(r.statId)) {
          seenTargets.add(r.statId);
          allTargets.push(r.statId);
        }
      }
      const validBases = skillLevelBlocked ? allBases.filter(r => !isSkillRow(r)) : allBases;
      const validTargets = skillLevelBlocked ? allTargets.filter(id => !isSkillRow({ statId: id })) : allTargets;
      const skillExcluded = skillLevelBlocked &&
        (validBases.length < allBases.length || validTargets.length < allTargets.length);
      if (skillExcluded && (validBases.length === 0 || validTargets.length === 0)) {
        container.innerHTML = skillWarningHTML();
        updateShareActionsVisibility();
        return;
      }

      const activeIds = new Set([...validBases.map(r => r.statId), ...validTargets]);
      const warnings = getContextualWarnings(activeIds, { splitMode: false });

      if (validBases.length === 0) {
        container.innerHTML = renderStatusBox({ status: 'empty', message: '기준 스탯을 선택하고 수치를 입력해 주세요.' }) + onePctRefHTML;
        updateShareActionsVisibility();
        return;
      }

      if (validTargets.length === 0) {
        container.innerHTML = renderStatusBox({ status: 'empty', message: '우측에서 환산 대상 스탯을 선택해 주세요.' }) + onePctRefHTML;
        updateShareActionsVisibility();
        return;
      }

      const neckEq = effectiveCurrent.relics.hexNecklace.equipped;
      const groupHTMLs = [];
      const formulaSections = [];
      const scenarioNotices = [];
      const shareDGroups = [];

      for (const baseRow of validBases) {
        const baseVal = parseNum(baseRow.value);
        const baseLabel = formatStatWithVal(baseRow.statId, baseVal);
        const shareBaseLabel = formatShareStatRows([baseRow]);
        const basePair = evalScenarioPair([], [baseRow], effectiveCurrent, 'default');

        if (basePair.r0.status !== 'ok') {
          groupHTMLs.push(`
            <div class="convert-group">
              <div class="convert-group-head">
                <span class="convert-group-title">${highlightUniqueNames(baseLabel)}</span>
              </div>
              <div class="status-box ${basePair.r0.status === 'error' ? 'error' : ''}">${basePair.r0.message}</div>
            </div>
          `);
          continue;
        }

        if (basePair.r0.notices) scenarioNotices.push(...basePair.r0.notices);
        const rate0 = basePair.r0.mult - 1;
        const rate3 = basePair.r3.mult - 1;
        const rowsHTML = [];
        const shareRows = [];
        const convSteps = mergePairSteps(basePair);
        const appendScenarioSteps = (label, result, stack) => {
          if (!result || result.status !== 'ok') return;
          convSteps.push(`${label}${stack === null ? '' : ` · 육목 ${stack}스택`}`);
          convSteps.push(...(result.steps || []));
          convSteps.push(`최종 DPS 배율: ×${result.mult.toFixed(5)} · 증감률: ${formatPercent(result.ratePct)}`);
        };
        if (basePair.isRange) {
          convSteps.push(`기준 스탯 최종 DPS 배율 (육목 0스택): ×${basePair.r0.mult.toFixed(5)} · 증감률: ${formatPercent(basePair.r0.ratePct)}`);
          convSteps.push(`기준 스탯 최종 DPS 배율 (육목 3스택): ×${basePair.r3.mult.toFixed(5)} · 증감률: ${formatPercent(basePair.r3.ratePct)}`);
        } else {
          convSteps.push(`기준 스탯 최종 DPS 배율: ×${basePair.r0.mult.toFixed(5)} · 증감률: ${formatPercent(basePair.r0.ratePct)}`);
        }

        for (const tId of validTargets) {
          const useNeckRange = neckEq && (baseRow.statId === 'dmg' || tId === 'dmg');
          const zeroRateMissing = rate0 === 0
            ? getMissingRequiredCurrentFields([{ statId: tId }])
            : [];
          const conv0 = zeroRateMissing.length
            ? { status: 'missing', label: REF_DISPLAY_NAMES[tId] || STAT_MAP[tId].name, missing: zeroRateMissing }
            : calcStatForTargetRate(tId, rate0, effectiveCurrent, { necklaceStack: 0 });
          const zeroRateMissing3 = rate3 === 0
            ? getMissingRequiredCurrentFields([{ statId: tId }])
            : [];
          const conv3 = useNeckRange
            ? zeroRateMissing3.length
              ? { status: 'missing', label: REF_DISPLAY_NAMES[tId] || STAT_MAP[tId].name, missing: zeroRateMissing3 }
              : calcStatForTargetRate(tId, rate3, effectiveCurrent, { necklaceStack: 3 })
            : conv0;

          if (conv0.status === 'ok' && conv3.status === 'ok') {
            const diffRange = Math.abs(conv0.value - conv3.value) > 1e-9;
            const targetText = diffRange
              ? `${conv0.label} ${formatValueRange(conv0.value, conv3.value, conv0.unit)}`
              : `${conv0.label} ${formatRefValue(conv0.value)}${conv0.unit}`;
            const targetEval = conv0.value > 0 || tId === 'skill4thLevel' || tId === 'allSkillLevel'
              ? calculateScenario([], [{ statId: tId, value: String(conv0.value) }], effectiveCurrent, 'default', { necklaceStack: 0 })
              : null;
            const targetEval3 = diffRange && conv3.value > 0
              ? calculateScenario([], [{ statId: tId, value: String(conv3.value) }], effectiveCurrent, 'default', { necklaceStack: 3 })
              : targetEval;
            scenarioNotices.push(...(targetEval?.notices || []), ...(targetEval3?.notices || []));
            const mergedRelicSet = new Set([
              ...(basePair.appliedRelics || []),
              ...((targetEval && targetEval.appliedRelics) || []),
            ]);
            const cardRelics = RELICS.map(r => r.id).filter(id => mergedRelicSet.has(id));
            rowsHTML.push(`
              <div class="convert-card">
                <div class="convert-eq tabular-nums">
                  <span>${highlightUniqueNames(baseLabel)}</span>
                  <span class="convert-eq-op">=</span>
                  <span class="convert-eq-target">${highlightUniqueNames(targetText)}</span>
                </div>
                ${renderAppliedRelicsHTML(cardRelics, diffRange, true)}
              </div>
            `);
            shareRows.push({
              eqLeft: shareBaseLabel,
              eqRight: formatShareStatValueRange(tId, conv0.value, conv3.value),
              targetStatId: tId,
              targetValue: conv0.value,
              targetValue3: conv3.value,
              isUnavail: false,
              isRange: diffRange,
              appliedRelics: cardRelics,
            });
            if (targetEval?.status === 'ok') {
              appendScenarioSteps(`환산 대상 ${formatShareStatRows([{ statId: tId, value: String(conv0.value) }])} 계산`, targetEval, diffRange ? 0 : null);
            }
            if (diffRange && targetEval3?.status === 'ok') {
              appendScenarioSteps(`환산 대상 ${formatShareStatRows([{ statId: tId, value: String(conv3.value) }])} 계산`, targetEval3, 3);
            }
            convSteps.push(`환산 결과: ${targetText} · 기준 스탯과 동일한 최종 DPS ${formatPercentRange(basePair.r0.ratePct, basePair.r3.ratePct)}`);
          } else if (conv0.status === 'missing' || conv3.status === 'missing') {
            const miss = conv0.status === 'missing' ? conv0 : conv3;
            rowsHTML.push(`
              <div class="convert-card unavail">
                <div class="field-help"><strong>${miss.label}</strong> 환산에 필요한 현재 스탯을 입력해 주세요: ${miss.missing.join(', ')}</div>
              </div>
            `);
          } else if (conv0.status === 'ok' || conv3.status === 'ok') {
            const okPart = conv0.status === 'ok'
              ? `0스택: ${conv0.label} ${formatRefValue(conv0.value)}${conv0.unit} / 3스택: ${conv3.reason}`
              : `0스택: ${conv0.reason} / 3스택: ${conv3.label} ${formatRefValue(conv3.value)}${conv3.unit}`;
            rowsHTML.push(`
              <div class="convert-card unavail">
                <div class="convert-eq">${highlightUniqueNames(baseLabel)} <span class="convert-eq-op">→</span> ${highlightUniqueNames(conv0.label)}</div>
                <div class="convert-unavail-msg tabular-nums">${okPart}</div>
              </div>
            `);
            shareRows.push({
              eqLeft: `${baseLabel} → ${conv0.label}`,
              eqRight: okPart,
              isUnavail: true,
              isRange: false,
              appliedRelics: [],
            });
          } else {
            rowsHTML.push(`
              <div class="convert-card unavail">
                <div class="convert-eq">${highlightUniqueNames(baseLabel)} <span class="convert-eq-op">→</span> ${highlightUniqueNames(conv0.label)}</div>
                <div class="convert-unavail-msg">${conv0.reason}</div>
              </div>
            `);
            shareRows.push({
              eqLeft: `${baseLabel} → ${conv0.label}`,
              eqRight: conv0.reason,
              isUnavail: true,
              isRange: false,
              appliedRelics: [],
            });
          }
        }

        if (shareRows.length > 0) {
          shareDGroups.push({
            baseLabel: shareBaseLabel,
            dpsText: `${formatPercentRange(basePair.r0.ratePct, basePair.r3.ratePct)}${basePair.isRange ? ' (육목 0~3 스택)' : ''}`,
            baseRateText: formatPercentRange(basePair.r0.ratePct, basePair.r3.ratePct),
            baseRow: { statId: baseRow.statId, value: String(baseRow.value) },
            baseIsRange: basePair.isRange,
            rows: shareRows,
          });
        }

        formulaSections.push({ title: `${baseLabel} 기준 환산`, steps: convSteps });

        groupHTMLs.push(`
          <div class="convert-group">
            <div class="convert-group-head">
              <span class="convert-group-title">${highlightUniqueNames(baseLabel)}</span>
              <span class="convert-dps-pill tabular-nums">최종 DPS <strong>${formatPercentRange(basePair.r0.ratePct, basePair.r3.ratePct)}</strong>${basePair.isRange ? ' (0~3 스택)' : ''}</span>
            </div>
            <div class="convert-rows">
              ${rowsHTML.join('')}
            </div>
          </div>
        `);
      }

      if (shareDGroups.length > 0) {
        lastShareData = {
          tab: 'D',
          tabTitle: '옵션 환산',
          presetName: activePresetName,
          relicSummary,
          equippedRelics,
          dGroups: shareDGroups,
        };
      }
      updateShareActionsVisibility();

      const allWarnings = [...new Set([...scenarioNotices, ...warnings])];
      const relicNoticesHTML = renderRelicNoticesHTML(activeIds, effectiveCurrent);

      container.innerHTML = `
        <div class="convert-groups">
          ${groupHTMLs.join('')}
        </div>
        ${relicNoticesHTML}
        ${renderWarningsHTML(allWarnings)}
        ${onePctRefHTML}
        ${renderFormulaAccordionHTML(formulaSections)}
        ${skillExcluded ? skillWarningHTML() : ''}
      `;
    }

    /* =========================================================================
       10-2. 원버튼 공유 (텍스트 요약 포맷터 & 고해상도 PNG Canvas 렌더러)
    ========================================================================= */
    function buildShareText(data) {
      if (!data) return '';
      const heading = data.tab === 'A'
        ? `[메키 간편계산기 · ${data.composite ? '종합 옵션 효율' : '스탯 효율'}]`
        : `[메키 간편계산기 · ${data.tab === 'C' ? '옵션 교체' : data.tab === 'D' ? '옵션 환산' : '스탯 비교'}]`;
      const lines = [heading, ''];
      const withStackNote = (text, isRange) => `${text}${isRange ? ' (육목 0~3 스택)' : ''}`;

      if (data.tab === 'A') {
        data.aItems.forEach((it, idx) => {
          const subject = data.composite
            ? formatShareNamedRows(it.optionName, it.rows)
            : formatShareStatRows(it.rows);
          const prefix = data.aItems.length > 1 && !data.composite ? `${idx + 1}. ` : '• ';
          if (it.bossRateText) {
            lines.push(`${prefix}${subject}: 보스 대상 최종 DPS ${withStackNote(it.bossRateText, it.bossIsRange)} / 일반 몬스터 대상 최종 DPS ${withStackNote(it.normalRateText, it.normalIsRange)}`);
          } else {
            lines.push(`${prefix}${subject}: 최종 DPS ${withStackNote(it.rateText, it.isRange)}`);
          }
        });
      } else if (data.tab === 'B') {
        lines.push(`• 옵션 A: ${data.bRowsA?.length ? formatShareStatRows(data.bRowsA) : '없음'}`);
        lines.push(`• 옵션 B: ${data.bRowsB?.length ? formatShareStatRows(data.bRowsB) : '없음'}`);
        data.bBlocks.forEach(blk => {
          lines.push('');
          if (blk.title) lines.push(`[${blk.title}]`);
          lines.push(`▶ 옵션 A 최종 DPS ${withStackNote(blk.rateA, blk.isRangeA)} / 옵션 B 최종 DPS ${withStackNote(blk.rateB, blk.isRangeB)}`);
          lines.push(`▶ ${blk.winnerText}`);
        });
      } else if (data.tab === 'C') {
        const removed = formatShareStatRows(data.cRemovedRows);
        const added = formatShareStatRows(data.cAddedRows);
        lines.push(`• 제거: ${removed || '없음'}`);
        lines.push(`• 추가: ${added || '없음'}`);
        lines.push('');
        if (data.cResults.length > 1) {
          data.cResults.forEach(res => {
            lines.push(`▶ ${res.label}: 최종 DPS ${withStackNote(res.rateText, res.isRange)}`);
          });
        } else if (data.cResults[0]) {
          lines.push(`▶ 교체 결과: 최종 DPS ${withStackNote(data.cResults[0].rateText, data.cResults[0].isRange)}`);
        }
      } else if (data.tab === 'D') {
        if (data.dComposite) {
          if (data.dComposite.mismatchMessage) {
            lines.push(`• ${data.dComposite.mismatchMessage}`);
          } else {
            data.dComposite.results.forEach(row => {
              if (row.reason) {
                lines.push(`• ${row.label ? `${row.label}: ` : ''}환산 불가: ${row.reason}`);
                return;
              }
              const sentence = `${formatCompositeOptionLabel('평가 옵션', data.dComposite.leftRows)}은 ${formatCompositeOptionLabel('기준 옵션', data.dComposite.rightRows)}의 ${row.ratioText}입니다.`;
              const details = `상세: 평가 ${withStackNote(row.leftRateText, row.leftIsRange)} / 기준 ${withStackNote(row.rightRateText, row.rightIsRange)}`;
              lines.push(`• ${row.label ? `${row.label}: ` : ''}${sentence}`);
              lines.push(details);
            });
          }
        } else {
          data.dGroups.forEach((grp, gIdx) => {
            if (gIdx > 0) lines.push('');
            grp.rows.forEach(row => {
              if (row.isUnavail) {
                lines.push(`• ${row.eqLeft}: ${row.eqRight}`);
              } else if (row.targetStatId) {
                const targetName = SHARE_STAT_LABELS[row.targetStatId] || STAT_MAP[row.targetStatId].name;
                const targetValue = row.isRange
                  ? `${formatShareStatValue(row.targetStatId, row.targetValue)} ~ ${formatShareStatValue(row.targetStatId, row.targetValue3)}`
                  : formatShareStatValue(row.targetStatId, row.targetValue);
                lines.push(`• ${formatShareStatRows([grp.baseRow])} = ${targetName} ${targetValue} (최종 DPS ${withStackNote(grp.baseRateText, grp.baseIsRange)})`);
              }
            });
          });
        }
      }

      return lines.join('\n');
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    function wrapCanvasLines(ctx, text, maxWidth) {
      const rawLines = String(text || '').split('\n');
      const result = [];
      for (const raw of rawLines) {
        if (!raw) { result.push(''); continue; }
        const words = raw.split(' ');
        let line = '';
        for (const word of words) {
          const test = line ? `${line} ${word}` : word;
          if (ctx.measureText(test).width <= maxWidth) {
            line = test;
          } else {
            if (line) result.push(line);
            if (ctx.measureText(word).width <= maxWidth) {
              line = word;
            } else {
              let chunk = '';
              for (const ch of word) {
                if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                  result.push(chunk);
                  chunk = ch;
                } else {
                  chunk += ch;
                }
              }
              line = chunk;
            }
          }
        }
        if (line) result.push(line);
      }
      return result.length ? result : [''];
    }

    function wrapSpecialPotentialCanvasLines(ctx, text, maxWidth) {
      const protectedText = String(text || '').replace(getSpecialPotentialPattern(), name => name.replace(/ /g, '\u00a0'));
      return wrapCanvasLines(ctx, protectedText, maxWidth).map(line => line.replace(/\u00a0/g, ' '));
    }

    function getSharePalette() {
      const isDark = document.documentElement.classList.contains('dark');
      if (isDark) {
        return {
          outerBg: '#0b1120',
          cardBg: '#141d2e',
          subBg: '#0f172a',
          border: '#3b4b63',
          subtle: '#263348',
          text: '#ffffff',
          textSub: '#cbd5e1',
          textMuted: '#94a3b8',
          accent: '#60a5fa',
          accentBg: '#172554',
          accentBorder: '#3b82f6',
          accentText: '#bfdbfe',
          gain: '#4ade80',
          gainBg: 'rgba(22, 163, 74, 0.22)',
          gainBorder: '#22c55e',
          loss: '#f87171',
          lossBg: 'rgba(220, 38, 38, 0.22)',
          lossBorder: '#ef4444',
          badgeFirstBg: '#22c55e',
          badgeFirstText: '#052e16',
        };
      }
      return {
        outerBg: '#e2e8f0',
        cardBg: '#ffffff',
        subBg: '#f8fafc',
        border: '#cbd5e1',
        subtle: '#e2e8f0',
        text: '#0f172a',
        textSub: '#334155',
        textMuted: '#64748b',
        accent: '#1d4ed8',
        accentBg: '#eff6ff',
        accentBorder: '#93c5fd',
        accentText: '#1e3a8a',
        gain: '#15803d',
        gainBg: '#dcfce7',
        gainBorder: '#86efac',
        loss: '#b91c1c',
        lossBg: '#fee2e2',
        lossBorder: '#fca5a5',
        badgeFirstBg: '#15803d',
        badgeFirstText: '#ffffff',
      };
    }

    const relicImageCache = {};

    function loadRelicImage(relicId) {
      if (relicImageCache[relicId] !== undefined) {
        return Promise.resolve(relicImageCache[relicId]);
      }
      const meta = RELIC_MAP[relicId];
      if (!meta || !meta.img || location.protocol === 'file:') {
        relicImageCache[relicId] = null;
        return Promise.resolve(null);
      }
      return new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          relicImageCache[relicId] = img;
          resolve(img);
        };
        img.onerror = () => {
          relicImageCache[relicId] = null;
          resolve(null);
        };
        img.src = meta.img;
      });
    }

    async function preloadRelicImages(ids) {
      const unique = [...new Set(ids.filter(id => RELIC_MAP[id]))];
      await Promise.all(unique.map(loadRelicImage));
    }

    function getCanvasRelicBadgeSpec(appliedRelics, isRange) {
      const ids = Array.isArray(appliedRelics) ? appliedRelics : [];
      const otherIds = RELICS.map(r => r.id).filter(id => id !== 'hexNecklace' && ids.includes(id));
      const hasNeck = Boolean(isRange);
      if (!hasNeck && otherIds.length === 0) return null;
      if (hasNeck && otherIds.length === 0) {
        return { icons: ['hexNecklace'], text: '0~3 스택' };
      }
      if (!hasNeck && otherIds.length > 0) {
        return { icons: otherIds, text: '효과 포함' };
      }
      return { icons: ['hexNecklace', ...otherIds], text: '0~3 스택 · 효과 포함' };
    }

    /**
     * 공유용 요약 카드 Canvas 생성 (2x 고해상도 · 2-pass 자동 높이 산출 · 유물 미니 아이콘 지원)
     */
    async function renderShareCanvas(data) {
      const neededIds = [];
      (data.equippedRelics || []).forEach(r => neededIds.push(r.id));
      if (data.aItems) data.aItems.forEach(it => { (it.appliedRelics || []).forEach(id => neededIds.push(id)); if (it.isRange) neededIds.push('hexNecklace'); });
      if (data.bBlocks) data.bBlocks.forEach(b => {
        (b.relicsA || []).forEach(id => neededIds.push(id));
        (b.relicsB || []).forEach(id => neededIds.push(id));
        if (b.isRangeA || b.isRangeB) neededIds.push('hexNecklace');
      });
      if (data.cResults) data.cResults.forEach(r => { (r.appliedRelics || []).forEach(id => neededIds.push(id)); if (r.isRange) neededIds.push('hexNecklace'); });
      if (data.dGroups) data.dGroups.forEach(g => g.rows.forEach(r => { (r.appliedRelics || []).forEach(id => neededIds.push(id)); if (r.isRange) neededIds.push('hexNecklace'); }));
      await preloadRelicImages(neededIds);

      const W = 680;
      const dpr = 2;
      const padOuter = 18;
      const cardX = padOuter;
      const cardW = W - padOuter * 2;
      const innerX = cardX + 24;
      const innerW = cardW - 48;
      const fontStack = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif';
      const P = getSharePalette();

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      function setFont(weight, size) {
        ctx.font = `${weight} ${size}px ${fontStack}`;
      }

      function drawSpecialPotentialText(text, x, y, baseColor) {
        const pattern = getSpecialPotentialPattern();
        const color = getComputedStyle(document.documentElement).getPropertyValue('--unique-potential-color').trim();
        const align = ctx.textAlign;
        let position = x - (align === 'center' ? ctx.measureText(text).width / 2 : align === 'right' ? ctx.measureText(text).width : 0);
        let cursor = 0;
        ctx.textAlign = 'left';
        for (const match of text.matchAll(pattern)) {
          const before = text.slice(cursor, match.index);
          ctx.fillStyle = baseColor;
          ctx.fillText(before, position, y);
          position += ctx.measureText(before).width;
          ctx.fillStyle = color;
          ctx.fillText(match[0], position, y);
          position += ctx.measureText(match[0]).width;
          cursor = match.index + match[0].length;
        }
        ctx.fillStyle = baseColor;
        ctx.fillText(text.slice(cursor), position, y);
        ctx.textAlign = align;
      }

      function rateColor(type) {
        if (type === 'gain') return P.gain;
        if (type === 'loss') return P.loss;
        return P.text;
      }

      function boxStyle(type) {
        if (type === 'gain') return { bg: P.gainBg, border: P.gainBorder };
        if (type === 'loss') return { bg: P.lossBg, border: P.lossBorder };
        return { bg: P.subBg, border: P.border };
      }

      function drawMiniRelicIcon(relicId, x, y, size) {
        const meta = RELIC_MAP[relicId];
        if (!meta) return;
        const img = relicImageCache[relicId];
        drawRoundedRect(ctx, x, y, size, size, 4);
        ctx.fillStyle = P.cardBg;
        ctx.fill();
        if (img) {
          ctx.save();
          drawRoundedRect(ctx, x, y, size, size, 4);
          ctx.clip();
          ctx.drawImage(img, x, y, size, size);
          ctx.restore();
        } else {
          setFont(600, Math.round(size * 0.72));
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = P.text;
          ctx.fillText(meta.fallback || '★', x + size / 2, y + size / 2 + 0.5);
        }
        drawRoundedRect(ctx, x, y, size, size, 4);
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = P.border;
        ctx.stroke();
      }

      function drawRelicBadgeRow(spec, anchorX, centerY, align = 'center', fontSize = 12, color = P.textSub) {
        if (!spec) return;
        const iconSize = 15;
        const iconGap = 4;
        setFont(700, fontSize);
        const textW = ctx.measureText(spec.text).width;
        const iconsW = spec.icons.length * iconSize + Math.max(0, spec.icons.length - 1) * iconGap;
        const totalW = iconsW + 5 + textW;
        let curX = align === 'center' ? (anchorX - totalW / 2) : (align === 'right' ? (anchorX - totalW) : anchorX);

        spec.icons.forEach((id, idx) => {
          drawMiniRelicIcon(id, curX, centerY - iconSize / 2, iconSize);
          curX += iconSize + (idx < spec.icons.length - 1 ? iconGap : 5);
        });

        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(spec.text, curX, centerY + 0.5);
      }

      function layoutAndDraw(draw) {
        let y = padOuter;

        if (draw) {
          ctx.fillStyle = P.outerBg;
          ctx.fillRect(0, 0, W, canvas._logicalHeight);

          drawRoundedRect(ctx, cardX, padOuter, cardW, canvas._logicalHeight - padOuter * 2, 18);
          ctx.fillStyle = P.cardBg;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = P.border;
          ctx.stroke();
        }

        y += 22;

        // 1) 상단 헤더: 탭 배지
        setFont(800, 14);
        const tabLabel = `메키 간편계산기 · ${data.tab === 'A'
          ? (data.composite ? '종합 옵션 효율' : '스탯 효율')
          : data.tab === 'C' ? '옵션 교체' : data.tab === 'D' ? '옵션 환산' : '스탯 비교'}`;
        const tabPillW = ctx.measureText(tabLabel).width + 24;
        if (draw) {
          drawRoundedRect(ctx, innerX, y, tabPillW, 28, 999);
          ctx.fillStyle = P.accentBg;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = P.accentBorder;
          ctx.stroke();
          ctx.fillStyle = P.accent;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          ctx.fillText(tabLabel, innerX + 12, y + 14.5);
        }
        y += 34;

        // 2) 장착 유물 요약 바 (미니 유물 아이콘 + ⭐N 칩)
        const eqList = data.equippedRelics || [];
        const relicBoxH = 42;
        if (draw) {
          drawRoundedRect(ctx, innerX, y, innerW, relicBoxH, 11);
          ctx.fillStyle = P.subBg;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = P.subtle;
          ctx.stroke();

          setFont(700, 13);
          ctx.fillStyle = P.textSub;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          const labelTxt = '장착 유물';
          ctx.fillText(labelTxt, innerX + 14, y + relicBoxH / 2 + 0.5);

          let cx = innerX + 14 + ctx.measureText(labelTxt).width + 12;
          if (eqList.length === 0) {
            setFont(600, 13);
            ctx.fillStyle = P.textMuted;
            ctx.fillText('없음', cx, y + relicBoxH / 2 + 0.5);
          } else {
            eqList.forEach(item => {
              const starTxt = `⭐${item.star}`;
              setFont(800, 12.5);
              const starW = ctx.measureText(starTxt).width;
              const chipW = 6 + 18 + 5 + starW + 8;
              const chipH = 26;
              const chipY = y + (relicBoxH - chipH) / 2;

              drawRoundedRect(ctx, cx, chipY, chipW, chipH, 999);
              ctx.fillStyle = P.cardBg;
              ctx.fill();
              ctx.lineWidth = 1;
              ctx.strokeStyle = P.border;
              ctx.stroke();

              drawMiniRelicIcon(item.id, cx + 5, chipY + 4, 18);

              ctx.fillStyle = '#d97706';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(starTxt, cx + 28, chipY + chipH / 2 + 0.5);

              cx += chipW + 7;
            });
          }
        }
        y += relicBoxH + 16;

        // 3) 탭별 대상 + 핵심 결과 본문
        if (data.tab === 'A') {
          if (data.aItems.length === 1) {
            const it = data.aItems[0];
            const st = boxStyle(it.colorType);
            const spec = getCanvasRelicBadgeSpec(it.appliedRelics, it.isRange);
            setFont(600, 11.5);
            const detailsLines = it.details?.length
              ? wrapSpecialPotentialCanvasLines(ctx, it.details.join(' + '), innerW - 40)
              : [];
            const detailsHeight = detailsLines.length ? detailsLines.length * 14 + 4 : 0;
            const h = (it.bossRateText ? (spec ? 132 : 112) : (spec ? 116 : 96)) + detailsHeight;
            if (draw) {
              drawRoundedRect(ctx, innerX, y, innerW, h, 14);
              ctx.fillStyle = st.bg;
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = st.border;
              ctx.stroke();

              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              setFont(700, 15);
              ctx.fillStyle = P.text;
              drawSpecialPotentialText(`${it.label} · 최종 DPS 상승률`, innerX + innerW / 2, y + 14, P.text);
              if (detailsLines.length) {
                setFont(600, 11.5);
                ctx.fillStyle = P.textMuted;
                detailsLines.forEach((line, idx) => drawSpecialPotentialText(line, innerX + innerW / 2, y + 35 + idx * 14, P.textMuted));
              }

              const valueY = detailsLines.length ? y + 37 + detailsHeight : y + 46;
              setFont(800, it.bossRateText ? 20 : 32);
              ctx.fillStyle = rateColor(it.colorType);
              if (it.bossRateText) {
                ctx.fillText(`보스 ${it.bossRateText}`, innerX + innerW / 2, valueY);
                ctx.fillText(`일반 ${it.normalRateText}`, innerX + innerW / 2, valueY + 25);
              } else ctx.fillText(it.rateText, innerX + innerW / 2, valueY);

              if (spec) {
                drawRelicBadgeRow(spec, innerX + innerW / 2, y + h - 12, 'center', 12.5, P.textSub);
              }
            }
            y += h;
          } else {
            data.aItems.forEach((it, idx) => {
              const isFirst = idx === 0;
              const spec = getCanvasRelicBadgeSpec(it.appliedRelics, it.isRange);
              setFont(600, 10.5);
              const detailsLines = it.details?.length
                ? wrapSpecialPotentialCanvasLines(ctx, it.details.join(' + '), innerW - 150)
                : [];
              const detailsHeight = detailsLines.length ? detailsLines.length * 12 + 4 : 0;
              const rowH = (it.bossRateText ? (spec ? 82 : 68) : (spec ? 66 : 52)) + detailsHeight;
              if (draw) {
                drawRoundedRect(ctx, innerX, y, innerW, rowH, 12);
                ctx.fillStyle = isFirst ? P.gainBg : P.subBg;
                ctx.fill();
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = isFirst ? P.gainBorder : P.border;
                ctx.stroke();

                drawRoundedRect(ctx, innerX + 14, y + (rowH - 26) / 2, 46, 26, 999);
                ctx.fillStyle = isFirst ? P.badgeFirstBg : P.cardBg;
                ctx.fill();
                if (!isFirst) {
                  ctx.lineWidth = 1;
                  ctx.strokeStyle = P.border;
                  ctx.stroke();
                }
                setFont(800, 12.5);
                ctx.fillStyle = isFirst ? P.badgeFirstText : P.textSub;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${idx + 1}위`, innerX + 37, y + rowH / 2 + 0.5);

                setFont(700, 15.5);
                ctx.fillStyle = P.text;
                ctx.textAlign = 'left';
                drawSpecialPotentialText(it.label, innerX + 72, y + (detailsLines.length ? 18 : rowH / 2 + 0.5), P.text);
                if (detailsLines.length) {
                  setFont(600, 10.5);
                  ctx.fillStyle = P.textMuted;
                  detailsLines.forEach((line, lineIdx) => drawSpecialPotentialText(line, innerX + 72, y + 34 + lineIdx * 12, P.textMuted));
                }

                ctx.textAlign = 'right';
                setFont(800, it.bossRateText ? 13 : 19);
                ctx.fillStyle = rateColor(it.colorType);
                if (it.bossRateText) {
                  ctx.fillText(`보스 ${it.bossRateText}`, innerX + innerW - 16, y + (detailsLines.length ? 15 : 16));
                  ctx.fillText(`일반 ${it.normalRateText}`, innerX + innerW - 16, y + (detailsLines.length ? 34 : 35));
                } else ctx.fillText(it.rateText, innerX + innerW - 16, detailsLines.length || spec ? y + 23 : y + rowH / 2 + 0.5);
                if (spec) {
                  drawRelicBadgeRow(spec, innerX + innerW - 16, y + rowH - 10, 'right', 11.5, P.textMuted);
                }
              }
              y += rowH + (idx < data.aItems.length - 1 ? 8 : 0);
            });
          }
        } else if (data.tab === 'B') {
          const colGap = 14;
          const colW = (innerW - colGap) / 2;
          setFont(600, 14);
          const aLines = data.bOptA.length
            ? data.bOptA.flatMap((s, i) => wrapCanvasLines(ctx, (i > 0 ? '+ ' : '') + s, colW - 28))
            : ['없음'];
          const bLines = data.bOptB.length
            ? data.bOptB.flatMap((s, i) => wrapCanvasLines(ctx, (i > 0 ? '+ ' : '') + s, colW - 28))
            : ['없음'];
          const targetBoxH = Math.max(aLines.length, bLines.length) * 21 + 46;

          if (draw) {
            drawRoundedRect(ctx, innerX, y, colW, targetBoxH, 13);
            ctx.fillStyle = P.accentBg;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = P.accentBorder;
            ctx.stroke();
            setFont(800, 14);
            ctx.fillStyle = P.accentText;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText('옵션 A', innerX + 14, y + 12);
            setFont(600, 14);
            ctx.fillStyle = P.text;
            aLines.forEach((ln, i) => ctx.fillText(ln, innerX + 14, y + 36 + i * 21));

            const bx = innerX + colW + colGap;
            drawRoundedRect(ctx, bx, y, colW, targetBoxH, 13);
            ctx.fillStyle = P.gainBg;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = P.gainBorder;
            ctx.stroke();
            setFont(800, 14);
            ctx.fillStyle = P.gain;
            ctx.fillText('옵션 B', bx + 14, y + 12);
            setFont(600, 14);
            ctx.fillStyle = P.text;
            bLines.forEach((ln, i) => ctx.fillText(ln, bx + 14, y + 36 + i * 21));
          }
          y += targetBoxH + 14;

          data.bBlocks.forEach((blk, bIdx) => {
            if (bIdx > 0) y += 14;
            if (blk.title) {
              if (draw) {
                setFont(800, 14.5);
                ctx.fillStyle = P.text;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(blk.title, innerX, y);
              }
              y += 24;
            }

            const specA = getCanvasRelicBadgeSpec(blk.relicsA, blk.isRangeA);
            const specB = getCanvasRelicBadgeSpec(blk.relicsB, blk.isRangeB);
            const cardH = (specA || specB) ? 100 : 80;
            if (draw) {
              const bx = innerX + colW + colGap;
              drawRoundedRect(ctx, innerX, y, colW, cardH, 13);
              ctx.fillStyle = blk.winnerType === 'a' ? P.accentBg : P.subBg;
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = blk.winnerType === 'a' ? P.accent : P.border;
              ctx.stroke();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              setFont(700, 13.5);
              ctx.fillStyle = P.textSub;
              ctx.fillText('옵션 A', innerX + colW / 2, y + 13);
              setFont(800, blk.rateA.length > 13 ? 21 : 25);
              ctx.fillStyle = rateColor(blk.colorA);
              ctx.fillText(blk.rateA, innerX + colW / 2, y + 37);
              if (specA) {
                drawRelicBadgeRow(specA, innerX + colW / 2, y + 79, 'center', 11.5, P.textMuted);
              }

              drawRoundedRect(ctx, bx, y, colW, cardH, 13);
              ctx.fillStyle = blk.winnerType === 'b' ? P.gainBg : P.subBg;
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = blk.winnerType === 'b' ? P.gainBorder : P.border;
              ctx.stroke();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              setFont(700, 13.5);
              ctx.fillStyle = P.textSub;
              ctx.fillText('옵션 B', bx + colW / 2, y + 13);
              setFont(800, blk.rateB.length > 13 ? 21 : 25);
              ctx.fillStyle = rateColor(blk.colorB);
              ctx.fillText(blk.rateB, bx + colW / 2, y + 37);
              if (specB) {
                drawRelicBadgeRow(specB, bx + colW / 2, y + 79, 'center', 11.5, P.textMuted);
              }
            }
            y += cardH + 10;

            setFont(800, 15);
            const wLines = wrapCanvasLines(ctx, blk.winnerText, innerW - 32);
            const wBoxH = wLines.length * 22 + 22;
            if (draw) {
              drawRoundedRect(ctx, innerX, y, innerW, wBoxH, 12);
              ctx.fillStyle = blk.winnerType === 'a' ? P.accentBg : (blk.winnerType === 'b' ? P.gainBg : P.subBg);
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = blk.winnerType === 'a' ? P.accentBorder : (blk.winnerType === 'b' ? P.gainBorder : P.border);
              ctx.stroke();

              ctx.fillStyle = blk.winnerType === 'a' ? P.accentText : (blk.winnerType === 'b' ? P.gain : P.text);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              wLines.forEach((ln, i) => ctx.fillText(ln, innerX + innerW / 2, y + 12 + i * 22));
            }
            y += wBoxH;
          });
        } else if (data.tab === 'C') {
          const colGap = 14;
          const colW = (innerW - colGap) / 2;
          setFont(600, 14);
          const remTitle = '빠질 옵션 (현재)';
          const addTitle = '추가될 옵션 (신규)';
          const remTitleLines = wrapCanvasLines(ctx, remTitle, colW - 28);
          const addTitleLines = wrapCanvasLines(ctx, addTitle, colW - 28);
          const titleLines = Math.max(remTitleLines.length, addTitleLines.length);
          const remLines = data.cRemoved.length
            ? data.cRemoved.flatMap((s, i) => wrapCanvasLines(ctx, (i > 0 ? '+ ' : '') + s, colW - 28))
            : ['없음 (단순 추가)'];
          const addLines = data.cAdded.length
            ? data.cAdded.flatMap((s, i) => wrapCanvasLines(ctx, (i > 0 ? '+ ' : '') + s, colW - 28))
            : ['없음 (단순 제거)'];
          const targetContentY = 12 + titleLines * 17 + 7;
          const targetBoxH = Math.max(remLines.length, addLines.length) * 21 + targetContentY + 10;

          if (draw) {
            drawRoundedRect(ctx, innerX, y, colW, targetBoxH, 13);
            ctx.fillStyle = P.lossBg;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = P.lossBorder;
            ctx.stroke();
            setFont(800, 14);
            ctx.fillStyle = P.loss;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            remTitleLines.forEach((line, index) => ctx.fillText(line, innerX + 14, y + 12 + index * 17));
            setFont(600, 14);
            ctx.fillStyle = P.text;
            remLines.forEach((ln, i) => ctx.fillText(ln, innerX + 14, y + targetContentY + i * 21));

            const ax = innerX + colW + colGap;
            drawRoundedRect(ctx, ax, y, colW, targetBoxH, 13);
            ctx.fillStyle = P.gainBg;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = P.gainBorder;
            ctx.stroke();
            setFont(800, 14);
            ctx.fillStyle = P.gain;
            addTitleLines.forEach((line, index) => ctx.fillText(line, ax + 14, y + 12 + index * 17));
            setFont(600, 14);
            ctx.fillStyle = P.text;
            addLines.forEach((ln, i) => ctx.fillText(ln, ax + 14, y + targetContentY + i * 21));
          }
          y += targetBoxH + 14;

          if (data.cResults.length === 1) {
            const res = data.cResults[0];
            const st = boxStyle(res.colorType);
            const spec = getCanvasRelicBadgeSpec(res.appliedRelics, res.isRange);
            const h = spec ? 116 : 96;
            if (draw) {
              drawRoundedRect(ctx, innerX, y, innerW, h, 14);
              ctx.fillStyle = st.bg;
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = st.border;
              ctx.stroke();

              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              setFont(700, 15);
              ctx.fillStyle = P.text;
              ctx.fillText(res.label, innerX + innerW / 2, y + 18);

              setFont(800, 32);
              ctx.fillStyle = rateColor(res.colorType);
              ctx.fillText(res.rateText, innerX + innerW / 2, y + 46);

              if (spec) {
                drawRelicBadgeRow(spec, innerX + innerW / 2, y + 94, 'center', 12.5, P.textSub);
              }
            }
            y += h;
          } else {
            const specs = data.cResults.map(r => getCanvasRelicBadgeSpec(r.appliedRelics, r.isRange));
            if (data.cResults.length === 2) {
              const rowH = specs.some(Boolean) ? 52 : 38;
              const h = rowH * 2;
              if (draw) {
                drawRoundedRect(ctx, innerX, y, innerW, h, 14);
                ctx.fillStyle = P.subBg;
                ctx.fill();
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = P.border;
                ctx.stroke();
                data.cResults.forEach((res, idx) => {
                  const rowY = y + idx * rowH;
                  if (idx > 0) {
                    ctx.strokeStyle = P.subtle;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(innerX + 12, rowY);
                    ctx.lineTo(innerX + innerW - 12, rowY);
                    ctx.stroke();
                  }
                  setFont(700, 14);
                  ctx.fillStyle = P.text;
                  ctx.textAlign = 'left';
                  ctx.textBaseline = 'middle';
                  ctx.fillText(res.label, innerX + 14, rowY + (specs[idx] ? 17 : rowH / 2));
                  setFont(800, res.rateText.length > 13 ? 18 : 21);
                  ctx.fillStyle = rateColor(res.colorType);
                  ctx.textAlign = 'right';
                  ctx.fillText(res.rateText, innerX + innerW - 14, rowY + (specs[idx] ? 17 : rowH / 2));
                  if (specs[idx]) drawRelicBadgeRow(specs[idx], innerX + 14, rowY + 39, 'left', 10.5, P.textMuted);
                });
              }
              y += h;
            } else {
              const h = specs.some(Boolean) ? 108 : 88;
              if (draw) {
                data.cResults.forEach((res, idx) => {
                  const rx = innerX + idx * (colW + colGap);
                  const st = boxStyle(res.colorType);
                  drawRoundedRect(ctx, rx, y, colW, h, 14);
                  ctx.fillStyle = st.bg;
                  ctx.fill();
                  ctx.lineWidth = 1.5;
                  ctx.strokeStyle = st.border;
                  ctx.stroke();
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'top';
                  setFont(700, 14);
                  ctx.fillStyle = P.text;
                  ctx.fillText(res.label, rx + colW / 2, y + 15);
                  setFont(800, res.rateText.length > 13 ? 21 : 26);
                  ctx.fillStyle = rateColor(res.colorType);
                  ctx.fillText(res.rateText, rx + colW / 2, y + 42);
                  if (specs[idx]) drawRelicBadgeRow(specs[idx], rx + colW / 2, y + 84, 'center', 11.5, P.textSub);
                });
              }
              y += h;
            }
          }
        } else if (data.tab === 'D') {
          if (data.dComposite) {
            const compositeResults = data.dComposite.results.length
              ? data.dComposite.results
              : [{ reason: data.dComposite.mismatchMessage || '현재 조건에서 환산할 수 없습니다.' }];
            compositeResults.forEach((row, rowIdx) => {
              if (rowIdx > 0) y += 10;
              const sentence = row.reason
                ? (data.dComposite.mismatchMessage || `${row.label ? `${row.label}: ` : ''}환산 불가: ${row.reason}`)
                : `${row.label ? `${row.label}: ` : ''}${formatCompositeOptionLabel('평가 옵션', data.dComposite.leftRows)}은 ${formatCompositeOptionLabel('기준 옵션', data.dComposite.rightRows)}의 ${row.ratioText}입니다.`;
              const detail = row.reason
                ? ''
                : `상세: 평가 ${row.leftRateText}${row.leftIsRange ? ' (육목 0~3 스택)' : ''} / 기준 ${row.rightRateText}${row.rightIsRange ? ' (육목 0~3 스택)' : ''}`;
              setFont(700, 14);
              const sentenceLines = wrapCanvasLines(ctx, sentence, innerW - 40);
              const detailLines = detail ? wrapCanvasLines(ctx, detail, innerW - 40) : [];
              const spec = row.reason ? null : getCanvasRelicBadgeSpec(row.relics, row.isRange);
              const h = 28 + sentenceLines.length * 20 + detailLines.length * 18 + (spec ? 30 : 10);
              if (draw) {
                drawRoundedRect(ctx, innerX, y, innerW, h, 14);
                ctx.fillStyle = row.reason ? P.lossBg : P.subBg;
                ctx.fill();
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = row.reason ? P.lossBorder : P.border;
                ctx.stroke();
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillStyle = row.reason ? P.loss : P.text;
                setFont(700, 14);
                sentenceLines.forEach((line, index) => ctx.fillText(line, innerX + 16, y + 13 + index * 20));
                if (detailLines.length) {
                  ctx.fillStyle = P.textSub;
                  setFont(600, 12.5);
                  detailLines.forEach((line, index) => ctx.fillText(line, innerX + 16, y + 13 + sentenceLines.length * 20 + index * 18));
                }
                if (spec) {
                  drawRelicBadgeRow(spec, innerX + 16, y + h - 15, 'left', 10.5, P.textMuted);
                }
              }
              y += h;
            });
          } else data.dGroups.forEach((grp, gIdx) => {
            if (gIdx > 0) y += 12;
            const rowSpecs = grp.rows.map(r => r.isUnavail ? null : getCanvasRelicBadgeSpec(r.appliedRelics, r.isRange));
            const rowHeights = grp.rows.map((r, rIdx) => {
              setFont(700, 15);
              const txt = r.isUnavail ? `${r.eqLeft}: ${r.eqRight}` : `${r.eqLeft} = ${r.eqRight}`;
              const lines = wrapCanvasLines(ctx, txt, innerW - 56);
              return lines.length * 22 + (rowSpecs[rIdx] ? 40 : 22);
            });
            const grpH = 48 + rowHeights.reduce((a, b) => a + b, 0) + Math.max(0, grp.rows.length - 1) * 8 + 14;

            if (draw) {
              drawRoundedRect(ctx, innerX, y, innerW, grpH, 14);
              ctx.fillStyle = P.subBg;
              ctx.fill();
              ctx.lineWidth = 1.3;
              ctx.strokeStyle = P.border;
              ctx.stroke();

              setFont(800, 15);
              ctx.fillStyle = P.text;
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(grp.baseLabel, innerX + 16, y + 25);

              setFont(700, 13);
              ctx.fillStyle = P.gain;
              ctx.textAlign = 'right';
              ctx.fillText(`최종 DPS ${grp.dpsText}`, innerX + innerW - 16, y + 25);

              ctx.strokeStyle = P.subtle;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(innerX + 14, y + 42);
              ctx.lineTo(innerX + innerW - 14, y + 42);
              ctx.stroke();
            }

            let ry = y + 50;
            grp.rows.forEach((r, rIdx) => {
              const rh = rowHeights[rIdx];
              const spec = rowSpecs[rIdx];
              if (draw) {
                drawRoundedRect(ctx, innerX + 14, ry, innerW - 28, rh, 10);
                ctx.fillStyle = P.cardBg;
                ctx.fill();
                ctx.lineWidth = 1.2;
                ctx.strokeStyle = r.isUnavail ? P.border : P.accentBorder;
                ctx.stroke();

                setFont(700, 15);
                const fullTxt = r.isUnavail ? `${r.eqLeft}: ${r.eqRight}` : `${r.eqLeft} = ${r.eqRight}`;
                const lines = wrapCanvasLines(ctx, fullTxt, innerW - 56);
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillStyle = r.isUnavail ? P.loss : P.text;

                if (!r.isUnavail && lines.length === 1) {
                  const leftPart = `${r.eqLeft} = `;
                  ctx.fillStyle = P.text;
                  ctx.fillText(leftPart, innerX + 28, ry + 11);
                  const lw = ctx.measureText(leftPart).width;
                  setFont(800, 15.5);
                  ctx.fillStyle = P.accent;
                  ctx.fillText(r.eqRight, innerX + 28 + lw, ry + 11);
                } else {
                  lines.forEach((ln, li) => ctx.fillText(ln, innerX + 28, ry + 11 + li * 22));
                }

                if (spec) {
                  drawRelicBadgeRow(spec, innerX + 28, ry + rh - 16, 'left', 11.5, P.textMuted);
                }
              }
              ry += rh + 8;
            });

            y += grpH;
          });
        }

        // 4) 하단 푸터 워터마크
        y += 18;
        if (draw) {
          ctx.strokeStyle = P.subtle;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(innerX, y);
          ctx.lineTo(innerX + innerW, y);
          ctx.stroke();

          setFont(600, 12);
          ctx.fillStyle = P.textMuted;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          ctx.fillText(`메이플키우기 스탯 효율 간편계산기 ${APP_VERSION}`, innerX, y + 10);
          ctx.textAlign = 'right';
          ctx.fillText('meki-simplecalc.github.io', innerX + innerW, y + 10);
        }

        y += 38 + padOuter;
        return y;
      }

      // 1차 측정 패스
      const totalH = Math.ceil(layoutAndDraw(false));
      canvas._logicalHeight = totalH;
      canvas.width = W * dpr;
      canvas.height = totalH * dpr;
      ctx.scale(dpr, dpr);

      // 2차 렌더링 패스
      layoutAndDraw(true);
      return canvas;
    }

    async function copyPlainText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (e) {}
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) {
        return false;
      }
    }

    /* =========================================================================
       11. 탭 전환 & 이벤트 위임
    ========================================================================= */
    function updateTabSlider(animate = true) {
      const nav = document.getElementById('tab-nav');
      const slider = document.getElementById('tab-slider');
      if (!nav || !slider) return;
      const activeBtn = nav.querySelector(`.tab-btn[data-tab="${appState.activeTab}"]`);
      if (!activeBtn) return;

      const x = activeBtn.offsetLeft;
      const y = activeBtn.offsetTop;
      const w = activeBtn.offsetWidth;
      const h = activeBtn.offsetHeight;
      if (w <= 0 || h <= 0) return;

      const shouldAnimate = animate && slider.classList.contains('ready');
      if (!shouldAnimate) {
        slider.classList.add('no-anim');
      }
      slider.style.width = w + 'px';
      slider.style.height = h + 'px';
      slider.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      slider.classList.add('ready');

      if (!shouldAnimate) {
        slider.getBoundingClientRect();
        slider.classList.remove('no-anim');
      }
    }

    function updateModeSegmentSliders() {
      const pending = pendingModeSliderTransition;
      pendingModeSliderTransition = null;

      document.querySelectorAll('.mode-segment[data-mode-segment]').forEach(segment => {
        const slider = segment.querySelector('.mode-segment-slider');
        const activeMode = segment.dataset.activeMode;
        const target = segment.dataset.modeSegment;
        if (!slider || !activeMode) return;

        const setPosition = mode => {
          const button = segment.querySelector(`.mode-segment-btn[data-mode="${mode}"]`);
          if (!button) return;
          const segmentRect = segment.getBoundingClientRect();
          const buttonRect = button.getBoundingClientRect();
          slider.style.width = `${buttonRect.width}px`;
          slider.style.height = `${buttonRect.height}px`;
          slider.style.transform = `translate3d(${buttonRect.left - segmentRect.left - segment.clientLeft}px, ${buttonRect.top - segmentRect.top - segment.clientTop}px, 0)`;
        };

        const canAnimate = pending && pending.target === target && pending.from !== activeMode;
        if (canAnimate) {
          slider.classList.add('no-anim');
          setPosition(pending.from);
          slider.classList.add('ready');
          slider.getBoundingClientRect();
          slider.classList.remove('no-anim');
          requestAnimationFrame(() => {
            if (slider.isConnected) setPosition(activeMode);
          });
        } else {
          slider.classList.add('no-anim');
          setPosition(activeMode);
          slider.classList.add('ready');
          slider.getBoundingClientRect();
          slider.classList.remove('no-anim');
        }
      });
    }

    function updateTabButtons(animateSlider = true) {
      const nav = document.getElementById('tab-nav');
      const guide = document.getElementById('tab-guide-container');
      if (nav) nav.dataset.activeTab = appState.activeTab;
      if (guide) guide.dataset.activeTab = appState.activeTab;

      document.querySelectorAll('.tab-btn').forEach(btn => {
        const isAct = btn.dataset.tab === appState.activeTab;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });

      requestAnimationFrame(() => updateTabSlider(animateSlider));
    }

    function getRowListByKey(listKey) {
      if (listKey === 'A') return appState.tabA.rows;
      if (listKey.startsWith('A_OPT_')) {
        return appState.tabA.options.find(option => option.uid === listKey.slice(6))?.rows || [];
      }
      if (listKey === 'B_A') return appState.tabB.optionA;
      if (listKey === 'B_B') return appState.tabB.optionB;
      if (listKey === 'C_REM') return appState.tabC.removed;
      if (listKey === 'C_ADD') return appState.tabC.added;
      if (listKey === 'D_BASE') return appState.tabD.baseRows;
      if (listKey === 'D_TGT') return appState.tabD.targetRows;
      if (listKey === 'D_COMP_LEFT') return appState.tabD.compositeLeft;
      if (listKey === 'D_COMP_RIGHT') return appState.tabD.compositeRight;
      return [];
    }

    function renderAll(forceStep2 = false) {
      updateTabButtons();
      renderTabGuide();
      renderStep1();
      renderStep2(forceStep2);
      renderStep3();
      requestAnimationFrame(updateStickyTabState);
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.activeTab = btn.dataset.tab;
        appState.openAccordionUid = null;
        updateTabHash();
        renderAll(true);
      });
    });

    // Step 1 현재 탭 입력 즉시 초기화
    document.getElementById('btn-reset-step1').addEventListener('click', () => {
      resetTabInputs(appState.activeTab);
      appState.openAccordionUid = null;
      renderAll(true);
    });

    // Step 2 전체 접기/펴기 버튼
    document.getElementById('btn-toggle-step2').addEventListener('click', () => {
      appState.step2Collapsed = !appState.step2Collapsed;
      updateStep2CollapseUI();
    });

    // Step 3 텍스트 복사 버튼
    let shareTextBtnTimer = null;
    document.getElementById('btn-share-text').addEventListener('click', async () => {
      if (!lastShareData) return;
      const btn = document.getElementById('btn-share-text');
      const text = buildShareText(lastShareData);
      const ok = await copyPlainText(text);
      if (shareTextBtnTimer) clearTimeout(shareTextBtnTimer);
      btn.textContent = ok ? '✓ 복사됨!' : '복사 실패';
      if (ok) btn.classList.add('btn-copy-success');
      shareTextBtnTimer = setTimeout(() => {
        btn.textContent = '📋 텍스트 복사';
        btn.classList.remove('btn-copy-success');
      }, 2000);
    });

    let shareLinkBtnTimer = null;
    let shareLinkToastTimer = null;
    document.getElementById('btn-share-link').addEventListener('click', async () => {
      if (!lastShareData) return;
      const btn = document.getElementById('btn-share-link');
      const toast = document.getElementById('share-link-toast');
      try {
        const url = new URL(location.href);
        url.hash = `s=${encodeUtf8Base64Url(JSON.stringify(buildShareLinkPayload()))}`;
        const ok = await copyPlainText(url.toString());
        if (toast) {
          toast.textContent = ok ? '공유 링크를 복사했습니다.' : '링크를 복사하지 못했습니다.';
          toast.classList.toggle('error', !ok);
          toast.classList.remove('hidden');
          if (shareLinkToastTimer) clearTimeout(shareLinkToastTimer);
          shareLinkToastTimer = setTimeout(() => toast.classList.add('hidden'), 2400);
        }
        if (shareLinkBtnTimer) clearTimeout(shareLinkBtnTimer);
        btn.textContent = ok ? '✓ 링크 복사됨' : '복사 실패';
        if (ok) btn.classList.add('btn-copy-success');
        shareLinkBtnTimer = setTimeout(() => {
          btn.textContent = '🔗 링크 복사';
          btn.classList.remove('btn-copy-success');
        }, 2200);
      } catch (error) {
        btn.textContent = '링크 생성 실패';
        if (toast) {
          toast.textContent = '공유 링크를 생성하지 못했습니다.';
          toast.classList.add('error');
          toast.classList.remove('hidden');
          if (shareLinkToastTimer) clearTimeout(shareLinkToastTimer);
          shareLinkToastTimer = setTimeout(() => toast.classList.add('hidden'), 2400);
        }
        setTimeout(() => { btn.textContent = '🔗 링크 복사'; }, 2200);
      }
    });

    document.getElementById('btn-return-to-my-data').addEventListener('click', restoreLocalViewSnapshot);

    document.getElementById('tab-guide-container').addEventListener('click', e => {
      if (e.target.closest('#btn-tab-guide-help')) {
        const activeTab = appState.activeTab;
        openTabGuideModal(activeTab);
      }
    });
    const scenarioGuideModal = document.getElementById('scenario-guide-modal');
    scenarioGuideModal.addEventListener('click', e => {
      if (e.target === scenarioGuideModal) {
        closeScenarioGuideModal();
        return;
      }
      const tabButton = e.target.closest('[data-example-tab]');
      if (tabButton) {
        activeExampleGuideTab = tabButton.dataset.exampleTab;
        renderScenarioGuideCards();
        return;
      }
    });
    document.getElementById('btn-scenario-guide-about').addEventListener('click', e => {
      const target = e.currentTarget.dataset.aboutTarget;
      closeScenarioGuideModal();
      openAboutPage(target);
    });
    document.getElementById('btn-scenario-guide-close-x').addEventListener('click', closeScenarioGuideModal);

    // Step 3 결과 이미지 공유 모달
    const shareImageModal = document.getElementById('share-image-modal');
    const sharePreviewImg = document.getElementById('share-preview-img');
    const shareModalStatus = document.getElementById('share-modal-status');
    let currentShareCanvas = null;

    function setShareModalStatus(msg, isWarn = false) {
      if (!msg) {
        shareModalStatus.classList.add('hidden');
        return;
      }
      shareModalStatus.textContent = msg;
      shareModalStatus.classList.toggle('warn', isWarn);
      shareModalStatus.classList.remove('hidden');
    }

    async function openShareImageModal() {
      if (!lastShareData) return;
      currentShareCanvas = await renderShareCanvas(lastShareData);
      sharePreviewImg.src = currentShareCanvas.toDataURL('image/png');
      setShareModalStatus('');
      shareImageModal.classList.add('open');
      updateFloatingResultChip();
    }

    function closeShareImageModal() {
      shareImageModal.classList.remove('open');
      updateFloatingResultChip();
    }

    // ============ 가이드 모달 ============
    const guideModal = document.getElementById('guide-modal');
    const guideModalChips = document.getElementById('guide-modal-chips');
    const guideImage = document.getElementById('guide-image');
    const guideStepBadge = document.getElementById('guide-step-badge');
    const guideStepTitle = document.getElementById('guide-step-title');
    const guideStepBody = document.getElementById('guide-step-body');
    const guidePageIndicator = document.getElementById('guide-page-indicator');
    const btnGuidePrev = document.getElementById('btn-guide-prev');
    const btnGuideNext = document.getElementById('btn-guide-next');

    let currentGuideSlides = [];
    let currentGuideSlideIndex = 0;
    // Image 참조를 보관해야 Safari에서 GC로 요청이 취소되지 않음
    const preloadedGuideImages = new Map();

    function preloadGuideImages(slides, priorityIndex = 0) {
      if (slides.length === 0) return;
      for (let offset = 1; offset <= slides.length; offset++) {
        const url = slides[(priorityIndex + offset) % slides.length].image;
        if (preloadedGuideImages.has(url)) continue;
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        preloadedGuideImages.set(url, img);
      }
    }

    function renderGuideUIChips(text) {
      const div = document.createElement('div');
      div.innerHTML = text
        .replace(/\*([^*]+)\*/g, '<span class="guide-ui-chip">$1</span>')
        .replace(/\n/g, '<br>');
      return div;
    }

    function renderGuideSlide() {
      if (currentGuideSlides.length === 0) return;
      const slide = currentGuideSlides[currentGuideSlideIndex];
      
      // 각 3단계 흐름 내에서의 단계 계산 (1, 2, 3)
      const stepWithinGroup = (currentGuideSlideIndex % 3) + 1;
      guideStepBadge.textContent = `Step ${stepWithinGroup}`;
      
      // 제목에서 "Step X. " 접두사 제거
      let titleText = slide.title;
      if (titleText.match(/^Step \d+\. /)) {
        titleText = titleText.replace(/^Step \d+\. /, '');
      }
      guideStepTitle.textContent = titleText;
      
      guideStepBody.innerHTML = '';
      guideStepBody.appendChild(renderGuideUIChips(slide.body));
      const existingFallback = guideImage.parentElement.querySelector('.guide-image-fallback');
      if (existingFallback) existingFallback.remove();
      guideImage.style.display = '';
      guideImage.src = slide.image;
      guideImage.alt = slide.title;
      guideImage.onerror = function() {
        this.style.display = 'none';
        const parent = this.parentElement;
        if (!parent.querySelector('.guide-image-fallback')) {
          const fallback = document.createElement('div');
          fallback.className = 'guide-image-fallback';
          fallback.innerHTML = `<div class="fallback-box"><div class="fallback-text">${slide.image}</div></div>`;
          parent.appendChild(fallback);
        }
      };
      guidePageIndicator.textContent = `${currentGuideSlideIndex + 1} / ${currentGuideSlides.length}`;
      
      // 마지막 페이지: 확인 버튼
      const isLastPage = currentGuideSlideIndex === currentGuideSlides.length - 1;
      btnGuidePrev.disabled = currentGuideSlideIndex === 0;
      btnGuidePrev.classList.toggle('disabled-btn', currentGuideSlideIndex === 0);
      
      if (isLastPage) {
        btnGuideNext.textContent = '확인';
        btnGuideNext.classList.add('btn-confirm');
      } else {
        btnGuideNext.textContent = '다음';
        btnGuideNext.classList.remove('btn-confirm');
      }
      
      // 상단 칩 하이라이트 동기화 (A탭 3칩, D탭 2칩)
      updateGuideChipHighlight();
    }

    function updateGuideChipHighlight() {
      const chips = guideModalChips.querySelectorAll('.guide-chip');
      if (chips.length === 0) return;
      
      let variantChips = [];
      if (currentGuideSlides[0]?.tab === 'A') {
        variantChips = [
          { pages: [0, 1, 2] },      // 단일 스탯
          { pages: [3, 4, 5] },      // 여러 스탯 비교
          { pages: [6, 7, 8] },      // 종합 옵션
        ];
      } else if (currentGuideSlides[0]?.tab === 'D') {
        variantChips = [
          { pages: [0, 1, 2] },      // 개별 스탯
          { pages: [3, 4, 5] },      // 종합 옵션
        ];
      }
      
      chips.forEach((chip, i) => {
        const isActive = variantChips[i] && variantChips[i].pages.includes(currentGuideSlideIndex);
        chip.classList.toggle('active', isActive);
        chip.setAttribute('aria-pressed', isActive);
      });
    }

    function openGuideModal(slides, startIndex = 0) {
      currentGuideSlides = slides;
      currentGuideSlideIndex = Math.max(0, Math.min(startIndex, slides.length - 1));
      renderGuideSlide();
      preloadGuideImages(currentGuideSlides, currentGuideSlideIndex);
      guideModal.classList.add('open');
    }

    function closeGuideModal() {
      guideModal.classList.remove('open');
    }

    function guideNextSlide() {
      if (currentGuideSlideIndex < currentGuideSlides.length - 1) {
        currentGuideSlideIndex++;
        renderGuideSlide();
      } else if (currentGuideSlideIndex === currentGuideSlides.length - 1) {
        // 마지막 페이지: 확인 버튼 → 모달 닫기
        closeGuideModal();
      }
    }

    function guidePrevSlide() {
      if (currentGuideSlideIndex > 0) {
        currentGuideSlideIndex--;
        renderGuideSlide();
      }
    }

    btnGuidePrev.addEventListener('click', guidePrevSlide);
    btnGuideNext.addEventListener('click', guideNextSlide);
    document.getElementById('btn-guide-modal-close-x').addEventListener('click', closeGuideModal);
    guideModal.addEventListener('click', e => {
      if (e.target === guideModal) closeGuideModal();
    });

    // 키보드 네비게이션
    document.addEventListener('keydown', e => {
      if (!guideModal.classList.contains('open')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); guidePrevSlide(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); guideNextSlide(); }
      else if (e.key === 'Escape') closeGuideModal();
    });

    // 탭별 `?` 버튼 클릭 핸들러 (연속 페이지네이션: A 9p, C 3p, D 6p)
    function openTabGuideModal(tabName) {
      let slides = [];
      let variantChips = [];
      let startPageIndex = 0;

      if (tabName === 'A') {
        // A탭: 9개 슬라이드 (1-3 단일, 4-6 여러, 7-9 종합) + 3개 칩
        slides = GUIDE_SLIDES.filter(s => s.tab === 'A');
        variantChips = [
          { label: '단일 스탯', pages: [0, 1, 2] },      // 인덱스 0-2
          { label: '여러 스탯 비교', pages: [3, 4, 5] },  // 인덱스 3-5
          { label: '종합 옵션', pages: [6, 7, 8] },       // 인덱스 6-8
        ];
        
        const mode = appState.tabA.mode;
        if (mode === 'group') {
          startPageIndex = 3;
        } else if (mode === 'composite') {
          startPageIndex = 6;
        } else {
          startPageIndex = 0;
        }
      } else if (tabName === 'C') {
        // C탭: 3개 슬라이드 (1-3 옵션 교체), 칩 없음
        slides = GUIDE_SLIDES.filter(s => s.tab === 'C');
        variantChips = [];
        startPageIndex = 0;
      } else if (tabName === 'D') {
        // D탭: 6개 슬라이드 (1-3 개별, 4-6 종합) + 2개 칩
        slides = GUIDE_SLIDES.filter(s => s.tab === 'D');
        variantChips = [
          { label: '개별 스탯', pages: [0, 1, 2] },       // 인덱스 0-2
          { label: '종합 옵션', pages: [3, 4, 5] },       // 인덱스 3-5
        ];
        
        const mode = appState.tabD.mode;
        if (mode === 'composite') {
          startPageIndex = 3;
        } else {
          startPageIndex = 0;
        }
      }

      if (slides.length > 0) {
        currentGuideSlides = slides;
        currentGuideSlideIndex = startPageIndex;
        
        // 칩 렌더링
        guideModalChips.innerHTML = '';
        if (variantChips.length > 0) {
          variantChips.forEach((variant, chipIndex) => {
            const chip = document.createElement('button');
            chip.className = `guide-chip ${variant.pages.includes(startPageIndex) ? 'active' : ''}`;
            chip.type = 'button';
            chip.textContent = variant.label;
            chip.addEventListener('click', () => {
              currentGuideSlideIndex = variant.pages[0];
              renderGuideSlide();
            });
            guideModalChips.appendChild(chip);
          });
        }
        
        renderGuideSlide();
        preloadGuideImages(currentGuideSlides, currentGuideSlideIndex);
        guideModal.classList.add('open');
      }
    }

    // #about 3 Step 구성 뷰어 초기화
    // #about 3 Step 구성 뷰어
    function renderAbout3StepsViewer() {
      const container = document.getElementById('about-3steps-viewer');
      if (!container) return;
      
      const singleSlides = GUIDE_SLIDES.filter(s => s.id.startsWith('a-single'));
      let currentPageIndex = 0;
      
      const viewer = document.createElement('div');
      viewer.className = 'guide-viewer-about-inner';
      
      // 이미지 프레임
      const imageFrame = document.createElement('div');
      imageFrame.className = 'guide-image-frame';
      const img = document.createElement('img');
      img.src = singleSlides[0].image;
      img.alt = singleSlides[0].title;
      img.className = 'guide-image';
      img.onerror = function() {
        this.style.display = 'none';
        const fallback = document.createElement('div');
        fallback.className = 'guide-image-fallback';
        fallback.innerHTML = `<div class="fallback-box"><div class="fallback-text">${this.src}</div></div>`;
        this.parentElement.appendChild(fallback);
      };
      imageFrame.appendChild(img);
      
      // 제목, 본문, 네비게이션
      const content = document.createElement('div');
      content.className = 'guide-content-about';
      
      const stepHeader = document.createElement('div');
      stepHeader.className = 'guide-step-header';
      const stepBadge = document.createElement('span');
      stepBadge.className = 'guide-step-badge';
      stepBadge.textContent = 'Step 1';
      const stepTitle = document.createElement('h4');
      stepTitle.className = 'guide-step-title-about';
      stepHeader.appendChild(stepBadge);
      stepHeader.appendChild(stepTitle);
      
      const stepBody = document.createElement('div');
      stepBody.className = 'guide-step-body-about';
      
      const navBar = document.createElement('div');
      navBar.className = 'guide-nav-bar';
      const btnPrev = document.createElement('button');
      btnPrev.type = 'button';
      btnPrev.className = 'btn btn-sm';
      btnPrev.textContent = '이전';
      const pageIndicator = document.createElement('span');
      pageIndicator.className = 'guide-page-indicator';
      const btnNext = document.createElement('button');
      btnNext.type = 'button';
      btnNext.className = 'btn btn-sm';
      btnNext.textContent = '다음';
      navBar.appendChild(btnPrev);
      navBar.appendChild(pageIndicator);
      navBar.appendChild(btnNext);
      
      content.appendChild(stepHeader);
      content.appendChild(stepBody);
      content.appendChild(navBar);
      
      viewer.appendChild(imageFrame);
      viewer.appendChild(content);
      container.innerHTML = '';
      container.appendChild(viewer);
      
      // 페이지 업데이트 함수
      const updatePage = () => {
        const slide = singleSlides[currentPageIndex];
        const stepWithinGroup = (currentPageIndex % 3) + 1;
        stepBadge.textContent = `Step ${stepWithinGroup}`;
        
        let titleText = slide.title;
        if (titleText.match(/^Step \d+\. /)) {
          titleText = titleText.replace(/^Step \d+\. /, '');
        }
        stepTitle.textContent = titleText;
        
        stepBody.innerHTML = '';
        stepBody.appendChild(renderGuideUIChips(slide.body));
        
        img.src = slide.image;
        img.alt = slide.title;
        
        // 이미지 폴백 제거
        const existingFallback = imageFrame.querySelector('.guide-image-fallback');
        if (existingFallback) existingFallback.remove();
        if (img.style.display === 'none') img.style.display = '';
        
        pageIndicator.textContent = `${currentPageIndex + 1} / ${singleSlides.length}`;
        
        btnPrev.disabled = currentPageIndex === 0;
        btnPrev.classList.toggle('disabled-btn', currentPageIndex === 0);
        btnNext.disabled = currentPageIndex === singleSlides.length - 1;
        btnNext.classList.toggle('disabled-btn', currentPageIndex === singleSlides.length - 1);
      };
      
      btnPrev.addEventListener('click', () => {
        if (currentPageIndex > 0) {
          currentPageIndex--;
          updatePage();
        }
      });
      
      btnNext.addEventListener('click', () => {
        if (currentPageIndex < singleSlides.length - 1) {
          currentPageIndex++;
          updatePage();
        }
      });
      
      // 초기 페이지
      updatePage();
    }

    document.getElementById('btn-share-image').addEventListener('click', openShareImageModal);
    document.getElementById('btn-share-close').addEventListener('click', closeShareImageModal);
    document.getElementById('btn-share-close-x').addEventListener('click', closeShareImageModal);
    shareImageModal.addEventListener('click', e => {
      if (e.target === shareImageModal) closeShareImageModal();
    });

    document.getElementById('btn-share-copy-img').addEventListener('click', async () => {
      if (!currentShareCanvas || !lastShareData) return;
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        setShareModalStatus('현재 브라우저에서는 이미지 직접 복사를 지원하지 않습니다. 아래 [PNG 저장] 버튼을 이용해 주세요.', true);
        return;
      }
      try {
        const blob = await new Promise(resolve => currentShareCanvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('blob error');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setShareModalStatus('클립보드에 이미지가 복사되었습니다! 카톡·디스코드 등에 바로 붙여넣기(Ctrl+V)하세요.');
      } catch (e) {
        setShareModalStatus('클립보드 접근이 제한되었습니다. [PNG 저장] 버튼을 눌러 저장해 주세요.', true);
      }
    });

    document.getElementById('btn-share-download-img').addEventListener('click', () => {
      if (!currentShareCanvas || !lastShareData) return;
      const filename = `maple_calc_${lastShareData.tab}.png`;
      const link = document.createElement('a');
      link.download = filename;
      link.href = currentShareCanvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setShareModalStatus(`이미지(${filename})를 저장했습니다.`);
    });

    // Step 1 클릭 이벤트 위임 (아코디언 · 스탯 선택 · 행 추가/삭제 · 맞바꾸기 · 크확 100% 미만 토글)
    document.getElementById('step1-container').addEventListener('click', e => {
      const modeBtn = e.target.closest('[data-mode-target]');
      if (modeBtn) {
        const target = modeBtn.dataset.modeTarget;
        const segment = modeBtn.closest('.mode-segment');
        pendingModeSliderTransition = {
          target,
          from: segment?.dataset.activeMode || modeBtn.dataset.mode,
        };
        if (target === 'A') appState.tabA.mode = modeBtn.dataset.mode;
        if (target === 'D') appState.tabD.mode = modeBtn.dataset.mode;
        appState.openAccordionUid = null;
        updateTabHash();
        renderAll(true);
        return;
      }

      if (e.target.closest('#btn-add-composite-option')) {
        appState.tabA.options.push({
          uid: `opt_${optionIdSeq++}`,
          name: getCompositeOptionDefaultName(appState.tabA.options.length),
          rows: [createRow('', '')],
        });
        renderAll(true);
        return;
      }

      const removeOption = e.target.closest('[data-remove-option]');
      if (removeOption) {
        if (appState.tabA.options.length > 1) {
          appState.tabA.options = appState.tabA.options.filter(option => option.uid !== removeOption.dataset.removeOption);
          renderAll(true);
        }
        return;
      }

      if (e.target.closest('#btn-swap-c')) {
        const tmp = appState.tabC.removed;
        appState.tabC.removed = appState.tabC.added;
        appState.tabC.added = tmp;
        appState.openAccordionUid = null;
        renderStep1();
        renderStep2();
        renderStep3();
        return;
      }

      if (e.target.closest('#btn-toggle-crit-under100')) {
        appState.current.critRateUnder100 = !appState.current.critRateUnder100;
        saveCurrentState();
        renderStep1();
        renderStep2(true);
        renderStep3();
        return;
      }

      const addBtn = e.target.closest('.btn-add-row');
      if (addBtn) {
        const list = getRowListByKey(addBtn.dataset.list);
        list.push(createRow('', ''));
        appState.openAccordionUid = null;
        renderStep1();
        renderStep2();
        renderStep3();
        return;
      }

      const remBtn = e.target.closest('.btn-remove-row');
      if (remBtn) {
        const list = getRowListByKey(remBtn.dataset.list);
        const uid = remBtn.dataset.uid;
        const idx = list.findIndex(r => r.uid === uid);
        if (idx !== -1) list.splice(idx, 1);
        if (appState.openAccordionUid === uid) appState.openAccordionUid = null;
        renderStep1();
        renderStep2();
        renderStep3();
        return;
      }

      const trigger = e.target.closest('.accordion-trigger');
      if (trigger) {
        const uid = trigger.dataset.uid;
        appState.openAccordionUid = appState.openAccordionUid === uid ? null : uid;
        renderStep1();
        return;
      }

      const optBtn = e.target.closest('.accordion-option');
      if (optBtn) {
        const list = getRowListByKey(optBtn.dataset.list);
        const row = list.find(r => r.uid === optBtn.dataset.uid);
        if (row) {
          const nextStatId = optBtn.dataset.stat;
          row.statId = nextStatId;
          const meta = STAT_MAP[nextStatId];
          if (row.value && meta) {
            row.value = meta.isFlat ? formatCommaInput(row.value) : sanitizeDecimalInput(row.value);
          }
        }
        appState.openAccordionUid = null;
        renderStep1();
        renderStep2();
        renderStep3();
      }
    });

    // Step 1 수치 입력 이벤트 위임
    document.getElementById('step1-container').addEventListener('input', e => {
      const optionNameInput = e.target.closest('[data-option-name]');
      if (optionNameInput) {
        const option = appState.tabA.options.find(item => item.uid === optionNameInput.dataset.optionName);
        if (option) {
          option.name = optionNameInput.value.trim() || getCompositeOptionDefaultName(appState.tabA.options.indexOf(option));
          saveStep1State();
          renderStep3();
        }
        return;
      }

      const inp = e.target.closest('.row-value-input');
      if (!inp) return;
      const list = getRowListByKey(inp.dataset.list);
      const row = list.find(r => r.uid === inp.dataset.uid);
      if (!row) return;
      const formatted = inp.dataset.flat === '1'
        ? formatCommaInput(inp.value)
        : sanitizeDecimalInput(inp.value);
      if (inp.value !== formatted) inp.value = formatted;
      row.value = formatted;
      saveStep1State();
      renderStep3();
    });

    const presetManagementModal = document.getElementById('preset-management-modal');
    const presetManagementContent = document.getElementById('preset-management-content');
    function commitManagementRelicStar(input) {
      const relic = RELIC_MAP[input.dataset.managementRelicStar];
      const relicState = relic && appState.current.relics[relic.id];
      if (!relic || !relicState || appState.sharedView) return;

      const digits = input.value.replace(/[^0-9]/g, '');
      const star = digits === ''
        ? 0
        : Math.min(relic.maxStar, Math.max(0, parseInt(digits, 10) || 0));
      const normalized = String(star);
      const starChanged = relicState.star !== star;
      input.value = normalized;
      if (starChanged) {
        relicState.star = star;
        saveCurrentState();
      }
      input.closest('.preset-relic-row')
        ?.querySelectorAll('[data-management-relic-star-delta]')
        .forEach(button => {
          button.disabled = button.dataset.delta === '-1'
            ? star <= 0 || appState.sharedView
            : star >= relic.maxStar || appState.sharedView;
        });
      if (!starChanged) return;
      renderRelicBar();
      renderStep3();
    }

    document.getElementById('btn-preset-management').addEventListener('click', () => {
      openPresetManagementModal('stats');
    });
    document.getElementById('btn-preset-management-close').addEventListener('click', closePresetManagementModal);
    document.getElementById('btn-preset-management-close-x').addEventListener('click', closePresetManagementModal);
    presetManagementModal.addEventListener('click', async e => {
      if (e.target === presetManagementModal) closePresetManagementModal();
      const ratioChoice = e.target.closest('[data-ratio-choice]');
      if (ratioChoice && !appState.sharedView) {
        selectDamageRatio(Number(ratioChoice.dataset.ratioChoice));
        return;
      }
      const tab = e.target.closest('[data-management-section]');
      if (e.target.closest('[data-management-preset-rename]') && !appState.sharedView) {
        presetManagementRenaming = true;
        presetManagementNameAccordionOpen = false;
        renderPresetManagementSelector();
        const input = document.getElementById('management-preset-name');
        input.focus();
        input.select();
        return;
      }
      if (e.target.closest('[data-management-preset-name-cancel]')) {
        presetManagementRenaming = false;
        presetManagementNameAccordionOpen = false;
        renderPresetManagementSelector();
        presetManagementModal.querySelector('[data-management-preset-rename]')?.focus();
        return;
      }
      if (e.target.closest('[data-management-preset-name-save]')) {
        const input = document.getElementById('management-preset-name');
        if (!renameActivePreset(input?.value)) {
          input?.setAttribute('aria-invalid', 'true');
          input?.focus();
          return;
        }
        presetManagementRenaming = false;
        presetManagementNameAccordionOpen = false;
        renderPresetManagementSelector();
        presetManagementModal.querySelector('[data-management-preset-rename]')?.focus();
        return;
      }
      if (e.target.closest('[data-management-preset-name-accordion]')) {
        presetManagementNameAccordionOpen = !presetManagementNameAccordionOpen;
        renderPresetManagementSelector();
        presetManagementModal.querySelector('[data-management-preset-name-accordion]')?.focus();
        return;
      }
      const suggestedName = e.target.closest('[data-management-preset-name-option]');
      if (suggestedName && !appState.sharedView) {
        const name = suggestedName.dataset.managementPresetNameOption;
        if (renameActivePreset(name)) {
          presetManagementRenaming = false;
          presetManagementNameAccordionOpen = false;
          renderPresetManagementSelector();
          presetManagementModal.querySelector('[data-management-preset-rename]')?.focus();
        }
        return;
      }
      if (e.target.closest('[data-management-preset-add]')) {
        presetManagementRenaming = false;
        document.getElementById('btn-preset-add')?.click();
        renderPresetManagementContent();
        bindPresetManagementScrollAreas();
        return;
      }
      if (e.target.closest('[data-management-preset-delete]')) {
        presetManagementRenaming = false;
        document.getElementById('btn-preset-delete')?.click();
        renderPresetManagementContent();
        bindPresetManagementScrollAreas();
        return;
      }
      const relicToggle = e.target.closest('[data-management-relic-toggle]');
      if (relicToggle) {
        if (appState.sharedView) return;
        const relicId = relicToggle.dataset.managementRelicToggle;
        const relicState = appState.current.relics[relicId];
        if (!relicState) return;
        relicState.equipped = !relicState.equipped;
        saveCurrentState();
        renderPresetManagementContent();
        renderRelicBar();
        renderStep3();
        bindPresetManagementScrollAreas();
        return;
      }
      const relicStarDelta = e.target.closest('[data-management-relic-star-delta]');
      if (relicStarDelta) {
        e.stopPropagation();
        if (appState.sharedView) return;
        const relicId = relicStarDelta.dataset.managementRelicStarDelta;
        const relic = RELIC_MAP[relicId];
        const relicState = appState.current.relics[relicId];
        if (!relic || !relicState) return;
        const delta = Number(relicStarDelta.dataset.delta);
        relicState.star = Math.min(relic.maxStar, Math.max(0, relicState.star + delta));
        saveCurrentState();
        renderPresetManagementContent();
        renderRelicBar();
        renderStep3();
        bindPresetManagementScrollAreas();
        return;
      }
      if (e.target.closest('#btn-preset-management-reset-all')) {
        if (appState.sharedView) return;
        closePresetManagementModal();
        openResetModal('all');
        return;
      }
      if (tab) {
        appState.presetManagementSection = tab.dataset.managementSection;
        renderPresetManagementContent();
        resetPresetManagementScrollPosition();
        bindPresetManagementScrollAreas();
        requestAnimationFrame(resetPresetManagementScrollPosition);
        return;
      }
      const sortButton = e.target.closest('[data-interval-sort], [data-interval-sort-toggle]');
      if (sortButton) {
        presetIntervalSort = sortButton.hasAttribute('data-interval-sort-toggle')
          ? (presetIntervalSort === 'default' ? 'efficiency' : 'default')
          : sortButton.dataset.intervalSort;
        updatePresetIntervalOrdering();
        return;
      }
      if (e.target.closest('[data-reset-intervals]')) {
        if (appState.sharedView) return;
        openResetModal('intervals');
        return;
      }
      if (e.target.closest('[data-preset-code-copy]')) {
        const code = packCurrentPresetCode();
        const ok = await copyPlainText(code);
        presetCodeStatus = ok ? '현재 선택한 프리셋 코드를 복사했습니다.' : '프리셋 코드를 복사하지 못했습니다.';
        presetCodeStatusError = !ok;
        renderPresetManagementContent();
        bindPresetManagementScrollAreas();
        return;
      }
      if (e.target.closest('[data-preset-code-import]')) {
        if (appState.sharedView) return;
        const input = document.getElementById('preset-code-input');
        presetCodeInputText = input.value;
        try {
          const decoded = decodePresetCode(presetCodeInputText);
          const matchingPreset = appState.presets.find(
            preset => preset.name.trim().toLocaleLowerCase() === decoded.name.trim().toLocaleLowerCase()
          );
          if (matchingPreset && !confirm(`“${decoded.name}” 프리셋이 이미 있습니다. 코드 내용으로 덮어쓸까요?`)) {
            presetCodeStatus = '프리셋 불러오기를 취소했습니다.';
            presetCodeStatusError = false;
            renderPresetManagementContent();
            bindPresetManagementScrollAreas();
            return;
          }
          if (!matchingPreset && appState.presets.length >= MAX_PRESETS) {
            presetCodeStatus = `프리셋은 최대 ${MAX_PRESETS}개까지 사용할 수 있습니다.`;
            presetCodeStatusError = true;
            renderPresetManagementContent();
            bindPresetManagementScrollAreas();
            return;
          }

          if (matchingPreset) {
            matchingPreset.name = decoded.name;
            matchingPreset.data = decoded.data;
            appState.activePresetId = matchingPreset.id;
            appState.current = matchingPreset.data;
          } else {
            const added = createPreset(decoded.name, decoded.data);
            appState.presets.push(added);
            appState.activePresetId = added.id;
            appState.current = added.data;
          }
          saveCurrentState();
          presetCodeInputText = '';
          presetCodeStatus = matchingPreset
            ? '기존 프리셋을 코드 내용으로 덮어쓰고 활성화했습니다.'
            : '코드를 새 프리셋으로 불러오고 활성화했습니다.';
          presetCodeStatusError = false;
          appState.presetManagementSection = 'stats';
          renderAll(true);
          renderPresetManagementContent();
          presetManagementContent.scrollTop = 0;
          bindPresetManagementScrollAreas();
          if (presetCodeStatusTimer) clearTimeout(presetCodeStatusTimer);
          const importedStatus = presetCodeStatus;
          presetCodeStatusTimer = setTimeout(() => {
            if (presetCodeStatus === importedStatus) {
              presetCodeStatus = '';
              renderPresetManagementContent();
              bindPresetManagementScrollAreas();
            }
          }, 2600);
        } catch (error) {
          presetCodeInputText = input.value;
          presetCodeStatus = error.message || '프리셋 코드를 읽지 못했습니다.';
          presetCodeStatusError = true;
          renderPresetManagementContent();
          bindPresetManagementScrollAreas();
        }
      }
    });
    presetManagementModal.addEventListener('input', e => {
      const currentStatInput = e.target.closest('[data-management-current-stat]');
      if (currentStatInput) {
        const statId = currentStatInput.dataset.managementCurrentStat;
        const formatted = currentStatInput.dataset.flat === '1'
          ? formatCommaInput(currentStatInput.value)
          : sanitizeDecimalInput(currentStatInput.value);
        if (currentStatInput.value !== formatted) currentStatInput.value = formatted;
        appState.current.stats[statId] = formatted;
        saveCurrentState();
        updatePresetIntervalResults();
        renderStep2(true);
        renderStep3();
        return;
      }

      if (e.target.id === 'management-basic-ratio' || e.target.id === 'management-skill-ratio') {
        updateDamageRatioFromInput(e.target, e.target.id === 'management-basic-ratio' ? 'basic' : 'skill');
        return;
      }

      const intervalInput = e.target.closest('[data-interval-stat]');
      if (intervalInput) {
        const statId = intervalInput.dataset.intervalStat;
        const cleaned = sanitizeDecimalInput(intervalInput.value);
        if (intervalInput.value !== cleaned) intervalInput.value = cleaned;
        intervalDeltaInputs[statId] = cleaned;
        const delta = parseNum(cleaned);
        const output = presetManagementContent.querySelector(`[data-interval-result="${statId}"]`);
        if (Number.isFinite(delta) && delta > 0) {
          intervalDeltas[statId] = delta;
          if (saveIntervalDeltaValues()) {
            if (output) updatePresetIntervalResults();
            const status = document.getElementById('preset-interval-status');
            if (status) {
              status.textContent = '';
              status.classList.add('hidden');
            }
          } else {
            const status = document.getElementById('preset-interval-status');
            if (status) {
              status.textContent = intervalStorageError;
              status.classList.remove('hidden');
              status.classList.add('error');
            }
          }
        } else if (output) updatePresetIntervalResults();
        return;
      }
      if (e.target.id === 'preset-code-input') {
        presetCodeInputText = e.target.value;
        return;
      }
      const starInput = e.target.closest('[data-management-relic-star]');
      if (starInput) {
        const relic = RELIC_MAP[starInput.dataset.managementRelicStar];
        if (!relic) return;
        const digits = starInput.value.replace(/[^0-9]/g, '');
        if (starInput.value !== digits) starInput.value = digits;
        if (digits === '') return;
        const value = parseInt(digits, 10) || 0;
        const star = Math.min(relic.maxStar, Math.max(0, value));
        if (value > relic.maxStar) starInput.value = String(star);
        const relicState = appState.current.relics[relic.id];
        if (!relicState || relicState.star === star) return;
        relicState.star = star;
        saveCurrentState();
        starInput.closest('.preset-relic-row')
          ?.querySelectorAll('[data-management-relic-star-delta]')
          .forEach(button => {
            button.disabled = button.dataset.delta === '-1'
              ? star <= 0
              : star >= relic.maxStar;
          });
        renderRelicBar();
        renderStep3();
        return;
      }
    });
    let presetIntervalOrderFrame = null;
    function schedulePresetIntervalOrdering() {
      if (presetIntervalOrderFrame !== null) cancelAnimationFrame(presetIntervalOrderFrame);
      presetIntervalOrderFrame = requestAnimationFrame(() => {
        presetIntervalOrderFrame = null;
        if (presetManagementModal.classList.contains('open')) updatePresetIntervalOrdering();
      });
    }

    presetManagementModal.addEventListener('focusout', e => {
      if (e.target.closest('[data-management-current-stat], [data-interval-stat], #management-basic-ratio, #management-skill-ratio')) schedulePresetIntervalOrdering();
    });

    presetManagementModal.addEventListener('change', e => {
      if (e.target.closest('[data-management-current-stat], [data-interval-stat]')) schedulePresetIntervalOrdering();
      const ratioInput = e.target.closest('#management-basic-ratio, #management-skill-ratio');
      if (ratioInput) {
        restoreInvalidDamageRatio(ratioInput, ratioInput.id === 'management-basic-ratio' ? 'basic' : 'skill');
        return;
      }
      const presetSelect = e.target.closest('#preset-management-preset');
      if (presetSelect && !appState.sharedView) {
        presetManagementRenaming = false;
        const selectedPreset = appState.presets.find(preset => preset.id === presetSelect.value);
        if (selectedPreset && selectedPreset.id !== appState.activePresetId) {
          appState.activePresetId = selectedPreset.id;
          appState.current = selectedPreset.data;
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          saveCurrentState();
          renderAll(true);
          renderPresetManagementContent();
          bindPresetManagementScrollAreas();
        }
        return;
      }

      const critUnder100Input = e.target.closest('[data-management-crit-under-100]');
      if (critUnder100Input) {
        appState.current.critRateUnder100 = critUnder100Input.checked;
        saveCurrentState();
        renderStep2(true);
        renderStep3();
        renderPresetManagementContent();
        bindPresetManagementScrollAreas();
        return;
      }

      const starInput = e.target.closest('[data-management-relic-star]');
      if (starInput) {
        commitManagementRelicStar(starInput);
      }
    });
    presetManagementModal.addEventListener('focusout', e => {
      const starInput = e.target.closest('[data-management-relic-star]');
      if (starInput) commitManagementRelicStar(starInput);
    });

    // Step 2 현재 스탯 & 딜 비중 입력 이벤트 위임
    document.getElementById('step2-container').addEventListener('input', e => {
      if (e.target.id === 'input-char-level') {
        const value = e.target.value.replace(/[^0-9]/g, '');
        e.target.value = value;
        appState.current.charLevel = value;
        saveCurrentState();
        renderStep3();
        return;
      }
      const statInp = e.target.closest('.current-stat-input');
      if (statInp) {
        const key = statInp.dataset.key;
        const formatted = statInp.dataset.flat === '1'
          ? formatCommaInput(statInp.value)
          : sanitizeDecimalInput(statInp.value);
        if (statInp.value !== formatted) statInp.value = formatted;
        appState.current.stats[key] = formatted;
        saveCurrentState();
        renderStep3();
        return;
      }

      if (e.target.id === 'input-basic-ratio' || e.target.id === 'input-skill-ratio') {
        updateDamageRatioFromInput(e.target, e.target.id === 'input-basic-ratio' ? 'basic' : 'skill');
      }
    });
    document.getElementById('step2-container').addEventListener('change', e => {
      const ratioInput = e.target.closest('#input-basic-ratio, #input-skill-ratio');
      if (ratioInput) {
        restoreInvalidDamageRatio(ratioInput, ratioInput.id === 'input-basic-ratio' ? 'basic' : 'skill');
      }
    });

    document.getElementById('step2-container').addEventListener('click', e => {
      const ratioChoice = e.target.closest('[data-ratio-choice]');
      if (ratioChoice) selectDamageRatio(Number(ratioChoice.dataset.ratioChoice));
    });

    // Step 2 상단 프리셋 관리 바 이벤트 위임
    document.getElementById('preset-bar-container').addEventListener('click', e => {
      if (appState.sharedView) return;

      const pill = e.target.closest('.preset-pill');
      if (pill) {
        const targetId = pill.dataset.presetId;
        if (targetId && targetId !== appState.activePresetId) {
          const found = appState.presets.find(p => p.id === targetId);
          if (found) {
            appState.activePresetId = found.id;
            appState.current = found.data;
            appState.presetPanelMode = null;
            appState.presetNameAccordionOpen = false;
            saveCurrentState();
            renderAll(true);
          }
        }
        return;
      }

      if (e.target.closest('#btn-preset-add')) {
        if (appState.presets.length >= MAX_PRESETS) return;
        const newPreset = createPreset(`프리셋 ${appState.presets.length + 1}`, getDefaultCurrentState());
        appState.presets.push(newPreset);
        appState.activePresetId = newPreset.id;
        appState.current = newPreset.data;
        appState.presetPanelMode = null;
        appState.presetNameAccordionOpen = false;
        saveCurrentState();
        renderAll(true);
        return;
      }

      if (e.target.closest('#btn-preset-rename-toggle')) {
        const willOpen = appState.presetPanelMode !== 'rename';
        appState.presetPanelMode = willOpen ? 'rename' : null;
        appState.presetNameAccordionOpen = false;
        renderPresetBar();
        if (willOpen) {
          const inp = document.getElementById('input-preset-name');
          if (inp) { inp.focus(); inp.select(); }
        }
        return;
      }

      if (e.target.closest('#btn-preset-copy-toggle')) {
        appState.presetPanelMode = appState.presetPanelMode === 'copy' ? null : 'copy';
        appState.presetNameAccordionOpen = false;
        renderPresetBar();
        return;
      }

      if (e.target.closest('#btn-preset-panel-close')) {
        appState.presetPanelMode = null;
        appState.presetNameAccordionOpen = false;
        renderPresetBar();
        return;
      }

      if (e.target.closest('#btn-preset-name-acc')) {
        appState.presetNameAccordionOpen = !appState.presetNameAccordionOpen;
        renderPresetBar();
        return;
      }

      const nameOpt = e.target.closest('.preset-name-option');
      if (nameOpt) {
        const chosen = (nameOpt.dataset.presetOpt || '').trim();
        if (chosen) {
          const activePreset = getActivePreset();
          activePreset.name = chosen;
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          saveCurrentState();
          renderPresetBar();
          showPresetToast(`프리셋 이름을 [${chosen}](으)로 변경했습니다.`);
        }
        return;
      }

      if (e.target.closest('#btn-preset-name-save')) {
        const inp = document.getElementById('input-preset-name');
        const nextName = inp ? inp.value.trim() : '';
        if (nextName) {
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          renameActivePreset(nextName);
          showPresetToast(`프리셋 이름을 [${nextName}](으)로 변경했습니다.`);
        }
        return;
      }

      if (e.target.closest('#btn-preset-delete')) {
        if (appState.presets.length <= 1) return;
        const idx = appState.presets.findIndex(p => p.id === appState.activePresetId);
        if (idx !== -1) {
          const removedName = appState.presets[idx].name;
          if (!window.confirm(`[${removedName}] 프리셋을 삭제할까요?`)) return;
          appState.presets.splice(idx, 1);
          const nextPreset = appState.presets[Math.max(0, idx - 1)] || appState.presets[0];
          appState.activePresetId = nextPreset.id;
          appState.current = nextPreset.data;
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          saveCurrentState();
          renderAll(true);
          showPresetToast(`[${removedName}] 프리셋을 삭제했습니다.`);
        }
        return;
      }

      const copyBtn = e.target.closest('.preset-copy-target');
      if (copyBtn) {
        const targetId = copyBtn.dataset.copyTo;
        const activePreset = getActivePreset();
        if (targetId === '__new__') {
          if (appState.presets.length >= MAX_PRESETS) return;
          const copyName = `${activePreset.name} (복사)`.slice(0, 20);
          const newPreset = createPreset(copyName, cloneCurrentState(activePreset.data));
          appState.presets.push(newPreset);
          appState.activePresetId = newPreset.id;
          appState.current = newPreset.data;
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          saveCurrentState();
          renderAll(true);
          showPresetToast(`[${copyName}] 프리셋으로 복제했습니다.`);
        } else {
          const targetPreset = appState.presets.find(p => p.id === targetId);
          if (targetPreset) {
            targetPreset.data = cloneCurrentState(activePreset.data);
            appState.presetPanelMode = null;
            appState.presetNameAccordionOpen = false;
            saveCurrentState();
            renderPresetBar();
            showPresetToast(`[${targetPreset.name}] 프리셋에 복사했습니다.`);
          }
        }
      }
    });

    document.getElementById('preset-bar-container').addEventListener('keydown', e => {
      if (e.target.id === 'input-preset-name' && e.key === 'Enter') {
        e.preventDefault();
        const saveBtn = document.getElementById('btn-preset-name-save');
        if (saveBtn) saveBtn.click();
      }
    });

    // Step 2 하단 유물 바 이벤트 위임 (장착 ON/OFF · ⭐ 각성 버튼/직접 입력)
    const relicBarContainer = document.getElementById('relic-bar-container');

    relicBarContainer.addEventListener('click', e => {
      if (e.target.closest('#btn-open-all-relic-settings')) {
        openPresetManagementModal('relics');
        return;
      }

      if (e.target.closest('.relic-star-val')) {
        e.stopPropagation();
        return;
      }

      const starBtn = e.target.closest('.relic-star-btn');
      if (starBtn) {
        e.stopPropagation();
        const relicId = starBtn.dataset.relicStar;
        const delta = parseInt(starBtn.dataset.delta, 10) || 0;
        const meta = RELIC_MAP[relicId];
        const st = appState.current.relics[relicId];
        if (meta && st) {
          st.star = Math.min(meta.maxStar, Math.max(0, st.star + delta));
          saveCurrentState();
          renderRelicBar();
          renderStep3();
        }
        return;
      }

      const toggleBtn = e.target.closest('[data-relic-toggle]');
      if (toggleBtn) {
        const relicId = toggleBtn.dataset.relicToggle;
        const st = appState.current.relics[relicId];
        if (st) {
          st.equipped = !st.equipped;
          saveCurrentState();
          renderStep1();
          renderStep2(true);
          renderStep3();
        }
      }
    });

    relicBarContainer.addEventListener('focusin', e => {
      const inp = e.target.closest('.relic-star-input');
      if (inp) inp.select();
    });

    relicBarContainer.addEventListener('input', e => {
      const inp = e.target.closest('.relic-star-input');
      if (!inp) return;
      const relicId = inp.dataset.relicStarInput;
      const meta = RELIC_MAP[relicId];
      const st = appState.current.relics[relicId];
      if (!meta || !st) return;

      const digits = inp.value.replace(/[^0-9]/g, '');
      if (digits === '') {
        inp.value = '';
        return;
      }

      const clamped = Math.min(meta.maxStar, Math.max(0, parseInt(digits, 10) || 0));
      inp.value = String(clamped);
      st.star = clamped;
      saveCurrentState();

      // 포커스를 유지하면서 카드 내부 상태·계산 결과 즉시 반영
      const card = inp.closest('.relic-card');
      if (card) {
        const minusBtn = card.querySelector('.relic-star-btn[data-delta="-1"]');
        const plusBtn = card.querySelector('.relic-star-btn[data-delta="1"]');
        const effectEl = card.querySelector('.relic-effect-text');
        if (minusBtn) minusBtn.disabled = clamped <= 0;
        if (plusBtn) plusBtn.disabled = clamped >= meta.maxStar;
        if (effectEl) effectEl.textContent = meta.summaryFn(clamped);
      }
      renderStep3();
    });

    relicBarContainer.addEventListener('focusout', e => {
      const inp = e.target.closest('.relic-star-input');
      if (!inp) return;
      const relicId = inp.dataset.relicStarInput;
      const meta = RELIC_MAP[relicId];
      const st = appState.current.relics[relicId];
      if (!meta || !st) return;

      if (inp.value.trim() === '') {
        st.star = 0;
        saveCurrentState();
      }
      renderRelicBar();
      renderStep3();
    });

    relicBarContainer.addEventListener('keydown', e => {
      const inp = e.target.closest('.relic-star-input');
      if (!inp) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        inp.blur();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const relicId = inp.dataset.relicStarInput;
        const meta = RELIC_MAP[relicId];
        const st = appState.current.relics[relicId];
        if (!meta || !st) return;
        const delta = e.key === 'ArrowUp' ? 1 : -1;
        const next = Math.min(meta.maxStar, Math.max(0, st.star + delta));
        if (next !== st.star) {
          st.star = next;
          inp.value = String(next);
          saveCurrentState();
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    });

    document.getElementById('step3-container').addEventListener('click', e => {
      const aboutButton = e.target.closest('[data-about-target]');
      if (aboutButton) {
        openAboutPage(aboutButton.dataset.aboutTarget);
        return;
      }
      if (e.target.closest('#btn-open-swap-apply')) {
        openSwapApplyModal();
        return;
      }
      const sortBtn = e.target.closest('[data-sort-mode]');
      if (sortBtn) {
        appState.tabA.sortMode = sortBtn.dataset.sortMode;
        saveStep1State();
        renderStep3();
        return;
      }
      if (e.target.closest('[data-open-warnings-modal]')) {
        openWarningsModal();
        return;
      }
      if (e.target.closest('#btn-toggle-formula')) {
        appState.formulaOpen = !appState.formulaOpen;
        renderStep3();
      }
    });

    /* =========================================================================
       12. 테마 토글, 초기화 모달, 패치노트 모달
    ========================================================================= */
    function getSavedTheme() {
      try {
        const t = localStorage.getItem(STORAGE_KEY_THEME);
        if (t === 'dark' || t === 'light') return t;
      } catch (e) {}
      return null;
    }

    function getSystemTheme() {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function applyTheme(theme, save = true) {
      const isDark = theme === 'dark';
      document.documentElement.classList.toggle('dark', isDark);
      document.getElementById('theme-icon-sun').classList.toggle('hidden', !isDark);
      document.getElementById('theme-icon-moon').classList.toggle('hidden', isDark);
      const toggleBtn = document.getElementById('btn-theme-toggle');
      if (toggleBtn) {
        const labelText = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';
        toggleBtn.setAttribute('title', labelText);
        toggleBtn.setAttribute('aria-label', labelText);
      }
      if (save) {
        try {
          localStorage.setItem(STORAGE_KEY_THEME, theme);
        } catch (e) {}
      }
    }

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.classList.contains('dark');
      applyTheme(isDark ? 'light' : 'dark', true);
    });

    if (window.matchMedia) {
      const themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSystemThemeChange = e => {
        if (getSavedTheme() === null) applyTheme(e.matches ? 'dark' : 'light', false);
      };
      if (themeMediaQuery.addEventListener) {
        themeMediaQuery.addEventListener('change', handleSystemThemeChange);
      } else if (themeMediaQuery.addListener) {
        themeMediaQuery.addListener(handleSystemThemeChange);
      }
    }

    document.addEventListener('click', e => {
      if (appState.openAccordionUid !== null) {
        const openRow = e.target.closest(`.stat-row[data-uid="${appState.openAccordionUid}"]`);
        if (!openRow) {
          appState.openAccordionUid = null;
          renderStep1();
        }
      }
    });

    // 초기화 확인 모달
    const resetModal = document.getElementById('reset-modal');
    const modalTitleEl = document.getElementById('modal-title');
    const modalDescEl = document.getElementById('modal-desc');
    let intervalResetReturnFocus = null;

    function openResetModal(mode) {
      appState.pendingResetMode = mode;
      const activePreset = getActivePreset();
      if (mode === 'intervals') {
        intervalResetReturnFocus = document.activeElement;
        modalTitleEl.textContent = '기준 단위 초기화';
        modalDescEl.textContent = '모든 스탯의 기준 단위를 기본값으로 되돌릴까요?';
      } else if (mode === 'all') {
        modalTitleEl.textContent = '전체 초기화';
        modalDescEl.textContent = '모든 탭(효율 계산/비교 · 옵션 교체 · 옵션 환산)의 계산 대상 입력값과 저장된 전체 프리셋(스탯·유물)을 전부 초기화할까요?';
      } else {
        modalTitleEl.textContent = '현재 프리셋 초기화';
        modalDescEl.textContent = `현재 선택된 [${activePreset.name}] 프리셋의 현재 스탯, 공격·스킬 비중, 관련 옵션과 유물 설정을 기본값으로 초기화할까요?`;
      }
      resetModal.classList.add('open');
      updateFloatingResultChip();
      if (mode === 'intervals') document.getElementById('btn-modal-cancel').focus();
    }

    function closeResetModal() {
      const restoreFocus = resetModal.classList.contains('open') && appState.pendingResetMode === 'intervals';
      resetModal.classList.remove('open');
      updateFloatingResultChip();
      if (restoreFocus && intervalResetReturnFocus?.isConnected) intervalResetReturnFocus.focus();
      if (restoreFocus) intervalResetReturnFocus = null;
    }

    document.getElementById('btn-step2-reset').addEventListener('click', () => {
      if (appState.sharedView) return;
      openResetModal('current');
    });
    document.getElementById('btn-modal-cancel').addEventListener('click', closeResetModal);
    resetModal.addEventListener('click', e => {
      if (e.target === resetModal) closeResetModal();
    });

    document.getElementById('btn-modal-confirm').addEventListener('click', () => {
      if (appState.pendingResetMode === 'intervals') {
        intervalDeltas = { ...DEFAULT_INTERVAL_DELTAS };
        intervalDeltaInputs = Object.fromEntries(STATS.map(stat => [stat.id, String(intervalDeltas[stat.id])]));
        const saved = saveIntervalDeltaValues();
        presetManagementContent.querySelectorAll('[data-interval-stat]').forEach(input => {
          input.value = intervalDeltaInputs[input.dataset.intervalStat];
        });
        const status = document.getElementById('preset-interval-status');
        if (status) {
          status.textContent = saved ? '' : intervalStorageError;
          status.classList.toggle('hidden', saved);
          status.classList.toggle('error', !saved);
        }
        updatePresetIntervalResults();
        updatePresetIntervalOrdering();
        closeResetModal();
        return;
      }
      if (appState.pendingResetMode === 'all') {
        resetTabInputs('A');
        resetTabInputs('B');
        resetTabInputs('C');
        resetTabInputs('D');
        appState.openAccordionUid = null;
        const fresh = getDefaultPresetsBundle();
        appState.presets = fresh.presets;
        appState.activePresetId = fresh.activePresetId;
        appState.current = fresh.presets[0].data;
        appState.presetPanelMode = null;
        appState.presetNameAccordionOpen = false;
      } else {
        const activePreset = getActivePreset();
        activePreset.data = getDefaultCurrentState();
        appState.current = activePreset.data;
      }
      saveCurrentState();
      closeResetModal();
      renderAll(true);
    });

    // 계산 주의사항 모달
    const warningsModal = document.getElementById('warnings-modal');
    const warningsModalTitle = document.getElementById('warnings-modal-title');
    const warningsModalList = document.getElementById('warnings-modal-list');

    function openWarningsModal() {
      if (!currentWarnings.length || !warningsModal || !warningsModalList) return;
      if (warningsModalTitle) {
        warningsModalTitle.textContent = `계산 시 주의사항 (${currentWarnings.length}건)`;
      }
      warningsModalList.innerHTML = currentWarnings.map(msg => `
        <div class="warning-item">
          <svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>${msg}</span>
        </div>
      `).join('');
      warningsModal.classList.add('open');
      updateFloatingResultChip();
    }

    function closeWarningsModal() {
      if (!warningsModal) return;
      warningsModal.classList.remove('open');
      updateFloatingResultChip();
    }

    document.getElementById('btn-warnings-close').addEventListener('click', closeWarningsModal);
    document.getElementById('btn-warnings-close-x').addEventListener('click', closeWarningsModal);
    warningsModal.addEventListener('click', e => {
      if (e.target === warningsModal) closeWarningsModal();
    });

    const applySwapModal = document.getElementById('apply-swap-modal');
    const applySwapContent = document.getElementById('apply-swap-content');
    function closeSwapApplyModal() {
      applySwapModal.classList.remove('open');
      updateFloatingResultChip();
    }

    function openSwapApplyModal() {
      if (!pendingSwapApply || pendingSwapApply.changes.length === 0) return;
      applySwapContent.innerHTML = `
        <div class="apply-swap-table-wrap">
          <table class="apply-swap-table">
            <thead><tr><th>스탯명</th><th>현재 값</th><th>변경 후 값</th></tr></thead>
            <tbody>
              ${pendingSwapApply.changes.map(change => {
                const stat = STAT_MAP[change.statId];
                const unit = stat.unit;
                const links = change.links.map(link => `<span class="link-badge">${escapeHTML(link)}</span>`).join('');
                return `<tr>
                  <td>${escapeHTML(stat.name)}${links}</td>
                  <td class="tabular-nums">${formatRefValue(change.before)}${unit}</td>
                  <td class="tabular-nums"><strong>${formatRefValue(change.after)}${unit}</strong></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${pendingSwapApply.hasFinalDmg
          ? '<p class="apply-swap-note">※ 최종 데미지 %는 프리셋에 저장되지 않는 스탯이라 반영에서 제외됩니다.</p>'
          : ''}
      `;
      applySwapModal.classList.add('open');
      updateFloatingResultChip();
    }

    document.getElementById('btn-apply-swap-close-x').addEventListener('click', closeSwapApplyModal);
    document.getElementById('btn-apply-swap-cancel').addEventListener('click', closeSwapApplyModal);
    document.getElementById('btn-apply-swap-confirm').addEventListener('click', () => {
      if (!pendingSwapApply || pendingSwapApply.changes.length === 0) return;
      for (const change of pendingSwapApply.changes) {
        const stat = STAT_MAP[change.statId];
        appState.current.stats[change.statId] = stat.isFlat
          ? formatCommaInput(String(change.after))
          : String(change.after);
      }
      saveCurrentState();
      closeSwapApplyModal();
      renderStep2(true);
      renderStep3();
      showPresetToast('교체 후 수치를 현재 프리셋에 적용했습니다.');
    });
    applySwapModal.addEventListener('click', e => {
      if (e.target === applySwapModal) closeSwapApplyModal();
    });

    document.getElementById('btn-patch-notes').addEventListener('click', () => openAboutPage('about-patch-notes'));
    document.addEventListener('keydown', e => {
      if (resetModal.classList.contains('open') && appState.pendingResetMode === 'intervals') {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeResetModal();
        } else if (e.key === 'Tab') {
          const cancel = document.getElementById('btn-modal-cancel');
          const confirm = document.getElementById('btn-modal-confirm');
          if (!resetModal.contains(document.activeElement) || (e.shiftKey && document.activeElement === cancel) || (!e.shiftKey && document.activeElement === confirm)) {
            e.preventDefault();
            (e.shiftKey ? confirm : cancel).focus();
          }
        }
        return;
      }
      if (presetManagementRenaming && presetManagementModal.classList.contains('open') &&
          (e.key === 'Escape' || (e.key === 'Enter' && e.target.id === 'management-preset-name'))) {
        e.preventDefault();
        e.stopPropagation();
        presetManagementModal.querySelector(e.key === 'Enter' ? '[data-management-preset-name-save]' : '[data-management-preset-name-cancel]')?.click();
        return;
      }
      if (e.key === 'Tab' && presetManagementModal.classList.contains('open')) {
        const focusable = getPresetManagementFocusableElements();
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!focusable.includes(document.activeElement) || (e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }
      }
      if (e.key === 'Escape') {
        closeResetModal();
        closeWarningsModal();
        closeSwapApplyModal();
        closeShareImageModal();
        closePresetManagementModal();
        closeScenarioGuideModal();
        if (appState.presetPanelMode) {
          appState.presetPanelMode = null;
          appState.presetNameAccordionOpen = false;
          renderPresetBar();
        }
      }
    });

    /* =========================================================================
       12-2. v1.6.1 UI/UX 개선 로직
             (아코디언 바운스백·페이드 / 상단 탭 고정 / 안내 배너 접기 / 플로팅 결과 칩)
    ========================================================================= */

    // (1) 아코디언 전용 탄성 바운스백 + 하단 스크롤 페이드
    function updateAccordionFade(panel) {
      const wrap = panel && panel.closest('.accordion-panel-wrap');
      if (!wrap) return;
      const hasMore = panel.scrollHeight > panel.clientHeight + 2 &&
                      (panel.scrollTop + panel.clientHeight < panel.scrollHeight - 2);
      wrap.classList.toggle('has-more-bottom', hasMore);
    }

    function bindScrollBounceArea(panel, { allowVerticalScrollChain = false } = {}) {
      if (!panel || panel.dataset.bounceBound === '1') return;
      panel.dataset.bounceBound = '1';
      let resetTimer = null;
      let wheelOffset = 0;
      let wheelAxis = 'y';
      const applyOffset = (x, y, returning = false) => {
        const targets = panel.children.length ? [...panel.children] : [panel];
        targets.forEach(child => {
          child.classList.toggle('bounce-return', returning);
          child.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : '';
        });
      };
      const scheduleReset = () => {
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          wheelOffset = 0;
          applyOffset(0, 0, true);
        }, 120);
      };
      panel.addEventListener('wheel', event => {
        const canScrollY = panel.scrollHeight > panel.clientHeight + 1;
        const canScrollX = panel.scrollWidth > panel.clientWidth + 1;
        const useY = canScrollY && (!canScrollX || Math.abs(event.deltaY) >= Math.abs(event.deltaX));
        const target = event.target instanceof Element ? event.target : null;
        if (allowVerticalScrollChain && useY &&
            target?.closest('input, textarea, select, .preset-stats-table-wrap')) return;
        const delta = useY ? event.deltaY : event.deltaX;
        const canScroll = useY ? canScrollY : canScrollX;
        if (!canScroll) return;
        wheelAxis = useY ? 'y' : 'x';
        const atStart = useY ? panel.scrollTop <= 0 : panel.scrollLeft <= 0;
        const atEnd = useY
          ? panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1
          : panel.scrollLeft + panel.clientWidth >= panel.scrollWidth - 1;
        if ((atStart && delta < 0) || (atEnd && delta > 0)) {
          event.preventDefault();
          wheelOffset = Math.max(-14, Math.min(14, wheelOffset + (delta < 0 ? 3 : -3)));
          applyOffset(wheelAxis === 'x' ? wheelOffset : 0, wheelAxis === 'y' ? wheelOffset : 0);
          scheduleReset();
        } else if (wheelOffset) {
          wheelOffset = 0;
          applyOffset(0, 0, true);
        }
      }, { passive: false });
      let touchStartY = 0;
      let touchStartX = 0;
      panel.addEventListener('touchstart', event => {
        if (event.touches.length === 1) {
          touchStartY = event.touches[0].clientY;
          touchStartX = event.touches[0].clientX;
        }
      }, { passive: true });
      panel.addEventListener('touchmove', event => {
        if (event.touches.length !== 1) return;
        const deltaY = event.touches[0].clientY - touchStartY;
        const deltaX = event.touches[0].clientX - touchStartX;
        const useY = panel.scrollHeight > panel.clientHeight + 1 &&
          (panel.scrollWidth <= panel.clientWidth + 1 || Math.abs(deltaY) >= Math.abs(deltaX));
        const target = event.target instanceof Element ? event.target : null;
        if (allowVerticalScrollChain && useY &&
            target?.closest('input, textarea, select, .preset-stats-table-wrap')) return;
        const delta = useY ? deltaY : deltaX;
        const canScroll = useY
          ? panel.scrollHeight > panel.clientHeight + 1
          : panel.scrollWidth > panel.clientWidth + 1;
        if (!canScroll) return;
        const atStart = useY ? panel.scrollTop <= 0 : panel.scrollLeft <= 0;
        const atEnd = useY
          ? panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1
          : panel.scrollLeft + panel.clientWidth >= panel.scrollWidth - 1;
        if ((atStart && delta > 0) || (atEnd && delta < 0)) {
          const offset = Math.sign(delta) * Math.min(14, Math.pow(Math.abs(delta), 0.6));
          applyOffset(useY ? 0 : offset, useY ? offset : 0);
        } else applyOffset(0, 0, true);
      }, { passive: true });
      panel.addEventListener('touchend', () => applyOffset(0, 0, true), { passive: true });
      panel.addEventListener('touchcancel', () => applyOffset(0, 0, true), { passive: true });
    }

    function bindAccordionEffects(panel) {
      if (!panel || panel.dataset.v161Bound === '1') return;
      panel.dataset.v161Bound = '1';
      const inner = panel.querySelector('.accordion-panel-inner');
      if (!inner) return;

      const isStatOptionList = Boolean(panel.querySelector('.accordion-option'));
      if (isStatOptionList) {
        let targetScrollTop = null;
        let scrollFrame = 0;

        const cancelWheelScroll = () => {
          if (scrollFrame) cancelAnimationFrame(scrollFrame);
          scrollFrame = 0;
          targetScrollTop = null;
        };

        const animateWheelScroll = () => {
          if (targetScrollTop === null) {
            scrollFrame = 0;
            return;
          }
          const difference = targetScrollTop - panel.scrollTop;
          if (Math.abs(difference) < 0.5) {
            panel.scrollTop = targetScrollTop;
            cancelWheelScroll();
            return;
          }
          panel.scrollTop += difference * 0.35;
          scrollFrame = requestAnimationFrame(animateWheelScroll);
        };

        panel.addEventListener('wheel', event => {
          const reducedMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const deltaY = event.deltaMode === 1
            ? event.deltaY * 24
            : event.deltaMode === 2
              ? event.deltaY * panel.clientHeight
              : event.deltaY;
          if (event.ctrlKey || reducedMotion || Math.abs(deltaY) < 24) {
            cancelWheelScroll();
            return;
          }

          event.preventDefault();
          const maxScrollTop = Math.max(0, panel.scrollHeight - panel.clientHeight);
          const baseTarget = targetScrollTop === null ? panel.scrollTop : targetScrollTop;
          targetScrollTop = Math.max(0, Math.min(maxScrollTop, baseTarget + deltaY * 0.75));
          if (!scrollFrame) scrollFrame = requestAnimationFrame(animateWheelScroll);
        }, { passive: false });

        panel.addEventListener('keydown', cancelWheelScroll, { passive: true });
      }

      const MAX_BOUNCE = 14;
      let wheelResetTimer = null;
      let wheelOffset = 0;

      function applyBounce(offsetPx, withReturn = false) {
        inner.classList.toggle('bounce-return', withReturn);
        inner.style.transform = offsetPx === 0 ? 'translateY(0)' : `translateY(${offsetPx.toFixed(1)}px)`;
      }

      function scheduleReturn() {
        if (wheelResetTimer) clearTimeout(wheelResetTimer);
        wheelResetTimer = setTimeout(() => {
          wheelOffset = 0;
          applyBounce(0, true);
        }, 120);
      }

      panel.addEventListener('scroll', () => {
        updateAccordionFade(panel);
      }, { passive: true });

      // 데스크톱 마우스 휠 바운스백 (맨 위 / 맨 아래 도달 시)
      panel.addEventListener('wheel', e => {
        if (isStatOptionList) return;
        const atTop = panel.scrollTop <= 0;
        const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;
        if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
          e.preventDefault();
          const dir = e.deltaY < 0 ? 1 : -1;
          const step = Math.min(6, Math.max(2, Math.abs(e.deltaY) * 0.08));
          wheelOffset = Math.max(-MAX_BOUNCE, Math.min(MAX_BOUNCE, wheelOffset + dir * step));
          applyBounce(wheelOffset, false);
          scheduleReturn();
        } else if (wheelOffset !== 0) {
          wheelOffset = 0;
          applyBounce(0, true);
        }
      }, { passive: false });

      // 모바일 터치 바운스백 (맨 위 / 맨 아래 도달 시)
      let touchStartY = 0;
      let touchDraggingEdge = false;

      panel.addEventListener('touchstart', e => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartY = e.touches[0].clientY;
        touchDraggingEdge = false;
        inner.classList.remove('bounce-return');
      }, { passive: true });

      panel.addEventListener('touchmove', e => {
        if (!e.touches || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - touchStartY;
        const atTop = panel.scrollTop <= 0;
        const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;

        if ((atTop && dy > 0) || (atBottom && dy < 0)) {
          touchDraggingEdge = true;
          const damped = Math.sign(dy) * Math.min(MAX_BOUNCE, Math.pow(Math.abs(dy), 0.65) * 1.4);
          applyBounce(damped, false);
        } else if (touchDraggingEdge) {
          touchDraggingEdge = false;
          applyBounce(0, true);
        }
      }, { passive: true });

      const resetTouchBounce = () => {
        if (touchDraggingEdge) {
          touchDraggingEdge = false;
          applyBounce(0, true);
        }
      };
      panel.addEventListener('touchend', resetTouchBounce, { passive: true });
      panel.addEventListener('touchcancel', resetTouchBounce, { passive: true });
    }

    function enhanceOpenAccordions(root = document) {
      const openPanels = root.querySelectorAll('.accordion-panel.open');
      openPanels.forEach(panel => {
        bindAccordionEffects(panel);
        requestAnimationFrame(() => updateAccordionFade(panel));
        setTimeout(() => updateAccordionFade(panel), 260);
      });
    }

    // (2) 상단 안내 배너 접기/펴기 + localStorage 유지
    const infoBannerEl = document.getElementById('info-banner');

    function applyBannerCollapsed(collapsed, save = true) {
      if (!infoBannerEl) return;
      infoBannerEl.classList.toggle('is-collapsed', collapsed);
      if (save) {
        try {
          localStorage.setItem(STORAGE_KEY_BANNER, collapsed ? '1' : '0');
        } catch (e) {}
      }
      requestAnimationFrame(updateStickyTabState);
    }

    if (infoBannerEl) {
      infoBannerEl.addEventListener('click', e => {
        if (e.target.closest('[data-banner-toggle]')) {
          const next = !infoBannerEl.classList.contains('is-collapsed');
          applyBannerCollapsed(next, true);
        }
      });
    }

    // (3) 스크롤 시 상단 탭(A·B·C·D) 고정 + 모바일 컴팩트 변형
    const siteHeaderEl = document.querySelector('.site-header');
    const tabNavEl = document.getElementById('tab-nav');
    const tabNavSentinelEl = document.getElementById('tab-nav-sentinel');
    let stickyTicking = false;

    function updateHeaderHeightVar() {
      if (!siteHeaderEl) return 68;
      const h = Math.ceil(siteHeaderEl.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--header-h', h + 'px');
      return h;
    }

    function updateStickyTabState() {
      if (!tabNavEl || !tabNavSentinelEl) return;
      const headerH = updateHeaderHeightVar();
      if (document.body.classList.contains('about-view')) return;
      const sentinelTop = tabNavSentinelEl.getBoundingClientRect().top;
      const isStuck = sentinelTop <= headerH + 8;
      const activeChanged = tabNavEl.classList.contains('is-stuck') !== isStuck;
      tabNavEl.classList.toggle('is-stuck', isStuck);
      if (activeChanged) {
        updateTabSlider(false);
        requestAnimationFrame(() => updateTabSlider(false));
      }
    }

    window.addEventListener('scroll', () => {
      if (!stickyTicking) {
        stickyTicking = true;
        requestAnimationFrame(() => {
          updateStickyTabState();
          updateFloatingResultChip();
          stickyTicking = false;
        });
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      updateStickyTabState();
      updateTabSlider(false);
      updateModeSegmentSliders();
      updateFloatingResultChip();
    }, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        updateTabSlider(false);
        updateModeSegmentSliders();
      });
    }

    if (typeof ResizeObserver !== 'undefined' && siteHeaderEl) {
      const hdrObs = new ResizeObserver(() => updateStickyTabState());
      hdrObs.observe(siteHeaderEl);
    }

    // (4) 하단 실시간 결과 미리보기 플로팅 칩
    const step3CardEl = document.getElementById('step3-card');
    const floatingChipEl = document.getElementById('floating-result-chip');
    let isStep3Visible = true;

    function buildFloatingChipContent(data) {
      if (!data) return null;

      if (data.tab === 'A' && data.aItems && data.aItems.length > 0) {
        const top = data.aItems[0];
        const valCls = top.colorType === 'gain' ? 'chip-val-gain' : (top.colorType === 'loss' ? 'chip-val-loss' : 'chip-val-accent');
        const chipCls = top.colorType === 'gain' ? 'chip-gain' : (top.colorType === 'loss' ? 'chip-loss' : '');
        if (data.aItems.length === 1) {
          return {
            chipCls,
            html: `▶ 결과: <span class="${valCls}">${escapeHTML(top.rateText)}</span> (보기 ↓)`,
          };
        }
        return {
          chipCls,
          html: `▶ 1위: ${escapeHTML(top.label)} <span class="${valCls}">${escapeHTML(top.rateText)}</span> (보기 ↓)`,
        };
      }

      if (data.tab === 'B' && data.bBlocks && data.bBlocks.length > 0) {
        const blk = data.bBlocks[0];
        const valCls = blk.winnerType === 'b' ? 'chip-val-gain' : 'chip-val-accent';
        const chipCls = blk.winnerType === 'b' ? 'chip-gain' : '';
        const prefix = data.bBlocks.length > 1 && blk.title ? '보스 ' : '';
        return {
          chipCls,
          html: `▶ ${prefix}결과: <span class="${valCls}">${escapeHTML(blk.shortWinText || blk.winnerText)}</span> (보기 ↓)`,
        };
      }

      if (data.tab === 'C' && data.cResults && data.cResults.length > 0) {
        if (data.cResults.length === 1) {
          const res = data.cResults[0];
          const valCls = res.colorType === 'gain' ? 'chip-val-gain' : (res.colorType === 'loss' ? 'chip-val-loss' : 'chip-val-accent');
          const chipCls = res.colorType === 'gain' ? 'chip-gain' : (res.colorType === 'loss' ? 'chip-loss' : '');
          return {
            chipCls,
            html: `▶ 결과: <span class="${valCls}">${escapeHTML(res.rateText)}</span> (보기 ↓)`,
          };
        }
        const r0 = data.cResults[0];
        const r1 = data.cResults[1];
        const c0 = r0.colorType === 'gain' ? 'chip-val-gain' : (r0.colorType === 'loss' ? 'chip-val-loss' : 'chip-val-accent');
        const c1 = r1.colorType === 'gain' ? 'chip-val-gain' : (r1.colorType === 'loss' ? 'chip-val-loss' : 'chip-val-accent');
        return {
          chipCls: '',
          html: `▶ 보스 <span class="${c0}">${escapeHTML(r0.rateText)}</span> · 일반 <span class="${c1}">${escapeHTML(r1.rateText)}</span> (보기 ↓)`,
        };
      }

      if (data.tab === 'D' && data.dGroups && data.dGroups.length > 0) {
        let firstOk = null;
        let totalOk = 0;
        for (const g of data.dGroups) {
          for (const r of g.rows) {
            if (!r.isUnavail) {
              if (!firstOk) firstOk = r;
              totalOk++;
            }
          }
        }
        if (firstOk) {
          const extra = totalOk > 1 ? ` 외 ${totalOk - 1}건` : '';
          return {
            chipCls: '',
            html: `▶ 환산: <span class="chip-val-accent">${escapeHTML(firstOk.eqRight)}</span>${extra} (보기 ↓)`,
          };
        }
      }

      return null;
    }

    function checkStep3VisibilityFallback() {
      if (!step3CardEl) return true;
      const rect = step3CardEl.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return rect.top < vh - 60 && rect.bottom > 80;
    }

    function updateFloatingResultChip() {
      if (!floatingChipEl) return;
      if (document.body.classList.contains('about-view')) {
        floatingChipEl.classList.remove('visible', 'chip-gain', 'chip-loss');
        return;
      }
      const visibleNow = typeof IntersectionObserver !== 'undefined' ? isStep3Visible : checkStep3VisibilityFallback();
      const anyModalOpen = Boolean(document.querySelector('.modal-backdrop.open'));
      const preview = (!visibleNow && !anyModalOpen && lastShareData) ? buildFloatingChipContent(lastShareData) : null;

      if (!preview) {
        floatingChipEl.classList.remove('visible', 'chip-gain', 'chip-loss');
        return;
      }

      floatingChipEl.innerHTML = preview.html;
      floatingChipEl.classList.remove('chip-gain', 'chip-loss');
      if (preview.chipCls) floatingChipEl.classList.add(preview.chipCls);
      floatingChipEl.classList.add('visible');
    }

    if (typeof IntersectionObserver !== 'undefined' && step3CardEl) {
      const step3Obs = new IntersectionObserver(entries => {
        for (const entry of entries) {
          isStep3Visible = entry.isIntersecting;
        }
        updateFloatingResultChip();
      }, {
        root: null,
        threshold: 0.05,
        rootMargin: '0px 0px -40px 0px',
      });
      step3Obs.observe(step3CardEl);
    }

    if (floatingChipEl && step3CardEl) {
      floatingChipEl.addEventListener('click', () => {
        step3CardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    /* =========================================================================
       13. 초기 실행
    ========================================================================= */
    let lastCalcScrollY = 0;
    let enteredAboutFromApp = false;
    let pendingAboutScrollTarget = null;
    let activeSharedHash = '';
    let lastSyncedRouteUrl = '';

    function getRouteUrl(hash) {
      return hash || window.location.pathname + window.location.search;
    }

    function getCurrentTabHash() {
      if (appState.activeTab === 'C') return '#swap';
      if (appState.activeTab === 'D') return appState.tabD.mode === 'composite' ? '#conv-group' : '#conv-stat';
      return appState.tabA.mode === 'composite' ? '#eff-group' : '';
    }

    function updateTabHash() {
      if (appState.sharedView || location.hash.startsWith('#s=')) return;
      const hash = getCurrentTabHash();
      if (location.hash !== hash || (!hash && location.href.endsWith('#'))) {
        history.pushState(null, '', getRouteUrl(hash));
      }
    }

    function syncRouteView() {
      lastSyncedRouteUrl = location.href;
      const main = document.querySelector('main.main-container');
      const about = document.getElementById('about-page-view');
      const wasAbout = document.body.classList.contains('about-view');
      const hash = location.hash;
      if (hash !== '#about') clearAboutNavTarget();

      if (hash.startsWith('#s=')) {
        document.body.classList.remove('about-view');
        about.classList.add('hidden');
        main.classList.remove('hidden');
        floatingChipEl.classList.remove('hidden');
        if (hash !== activeSharedHash || !appState.sharedView) {
          if (enterSharedViewFromHash()) {
            activeSharedHash = hash;
            document.getElementById('shared-view-message').textContent =
              '공유된 계산 결과를 보고 있습니다 (내 프리셋에 저장되지 않음)';
            document.getElementById('shared-view-banner').classList.remove('hidden');
            document.getElementById('btn-return-to-my-data').classList.remove('hidden');
          } else {
            activeSharedHash = '';
            history.replaceState(null, '', getRouteUrl(getCurrentTabHash()));
            lastSyncedRouteUrl = location.href;
          }
        }
      } else if (hash === '#about') {
        closeResetModal();
        closeWarningsModal();
        closeSwapApplyModal();
        closeShareImageModal();
        closePresetManagementModal();
        closeScenarioGuideModal();
        document.body.classList.add('about-view');
        main.classList.add('hidden');
        floatingChipEl.classList.add('hidden');
        about.classList.remove('hidden');
        preloadGuideImages(GUIDE_SLIDES.filter(s => s.id.startsWith('a-single')), 0);
        updateHeaderHeightVar();
        const target = pendingAboutScrollTarget;
        pendingAboutScrollTarget = null;
        if (target) {
          requestAnimationFrame(() => {
            if (location.hash === '#about') scrollToAboutSection(target);
          });
        } else {
          window.scrollTo(0, 0);
          requestAnimationFrame(() => updateAboutNavActive(true));
        }
        updateAboutScrollTopBtn();
        return;
      } else {
        if (appState.sharedView) restoreLocalViewSnapshot(false);
        activeSharedHash = '';
        document.body.classList.remove('about-view');
        about.classList.add('hidden');
        main.classList.remove('hidden');
        floatingChipEl.classList.remove('hidden');
        const routes = {
          '': ['A', 'individual'],
          '#eff-stat': ['A', 'individual'], '#eff-group': ['A', 'composite'],
          '#swap': ['C'], '#conv-stat': ['D', 'individual'], '#conv-group': ['D', 'composite'],
          '#eff': ['A', 'individual'], '#conv': ['D', 'individual'],
        };
        const route = routes[hash];
        if (route) {
          appState.activeTab = route[0];
          if (route[0] === 'A') appState.tabA.mode = route[1];
          if (route[0] === 'D') appState.tabD.mode = route[1];
          if (hash === '#eff-stat' || hash === '#eff' || hash === '#conv' || (!hash && location.href.endsWith('#'))) {
            history.replaceState(null, '', getRouteUrl(getCurrentTabHash()));
            lastSyncedRouteUrl = location.href;
          }
        }
      }

      renderAll(true);
      updateFloatingResultChip();
      updateAboutScrollTopBtn();
      if (wasAbout && enteredAboutFromApp) {
        enteredAboutFromApp = false;
        requestAnimationFrame(() => window.scrollTo(0, lastCalcScrollY));
      }
    }

    function openAboutPage(target = null) {
      lastCalcScrollY = window.scrollY;
      enteredAboutFromApp = true;
      pendingAboutScrollTarget = target;
      location.hash = '#about';
    }

    let aboutNavTarget = null;
    let aboutNavSettleTimer = null;

    function clearAboutNavTarget() {
      aboutNavTarget = null;
      if (aboutNavSettleTimer !== null) clearTimeout(aboutNavSettleTimer);
      aboutNavSettleTimer = null;
    }

    function setAboutNavActive(active, reveal = false) {
      const nav = document.querySelector('.about-section-nav');
      const buttons = [...nav.querySelectorAll('button[data-about-section]')];
      const changed = !active.classList.contains('active');
      buttons.forEach(button => {
        const selected = button === active;
        button.classList.toggle('active', selected);
        if (selected) button.setAttribute('aria-current', 'location');
        else button.removeAttribute('aria-current');
      });
      if ((changed || reveal) && nav.scrollWidth > nav.clientWidth) {
        const navRect = nav.getBoundingClientRect();
        const buttonRect = active.getBoundingClientRect();
        if (buttonRect.left < navRect.left || buttonRect.right > navRect.right) {
          nav.scrollTo({ left: nav.scrollLeft + buttonRect.left - navRect.left - (nav.clientWidth - buttonRect.width) / 2, behavior: 'smooth' });
        }
      }
    }

    function updateAboutNavActive(reveal = false) {
      if (!document.body.classList.contains('about-view') || aboutNavTarget) return;
      const nav = document.querySelector('.about-section-nav');
      const buttons = [...nav.querySelectorAll('button[data-about-section]')];
      const threshold = nav.getBoundingClientRect().bottom + 32;
      let active = buttons[0];
      if (window.scrollY > 1) {
        for (const button of buttons) {
          const section = document.getElementById(button.dataset.aboutSection);
          if (section && section.getBoundingClientRect().top <= threshold) active = button;
        }
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = buttons[buttons.length - 1];
      }
      setAboutNavActive(active, reveal);
    }

    function settleAboutNavTarget() {
      clearAboutNavTarget();
      updateAboutNavActive();
    }

    function scheduleAboutNavSettle() {
      if (aboutNavSettleTimer !== null) clearTimeout(aboutNavSettleTimer);
      aboutNavSettleTimer = setTimeout(settleAboutNavTarget, 180);
    }

    function scrollToAboutSection(id) {
      const section = document.getElementById(id);
      if (!section) return;
      const button = [...document.querySelectorAll('.about-section-nav button[data-about-section]')]
        .find(item => item.dataset.aboutSection === id);
      if (button) {
        aboutNavTarget = id;
        setAboutNavActive(button, true);
        scheduleAboutNavSettle();
      }
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const aboutScrollTopBtn = document.getElementById('btn-about-scroll-top');

    function updateAboutScrollTopBtn() {
      if (!aboutScrollTopBtn) return;
      const visible = document.body.classList.contains('about-view') && window.scrollY >= 300;
      aboutScrollTopBtn.classList.toggle('visible', visible);
    }

    if (aboutScrollTopBtn) aboutScrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    document.querySelectorAll('[data-brand-home]').forEach(trigger => {
      trigger.addEventListener('click', () => {
        const hadOpenAccordion = appState.openAccordionUid !== null;
        appState.openAccordionUid = null;
        if (appState.sharedView || appState.activeTab !== 'A' || appState.tabA.mode !== 'individual' || location.hash !== '') {
          const homeUrl = getRouteUrl('');
          if (location.hash !== '' || location.href.endsWith('#')) history.pushState(null, '', homeUrl);
          syncRouteView();
        } else if (hadOpenAccordion) {
          // 여기서 null로 만들면 document 클릭 핸들러가 다시 그리지 않음
          renderStep1();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        const mainEl = document.querySelector('main.main-container');
        if (mainEl) {
          mainEl.classList.remove('is-home-transition');
          void mainEl.offsetWidth; // 리플로우를 강제해야 애니메이션이 다시 재생됨
          mainEl.classList.add('is-home-transition');
          mainEl.addEventListener('animationend', () => mainEl.classList.remove('is-home-transition'), { once: true });
        }
      });
    });

    let aboutNavScrollPending = false;
    window.addEventListener('scroll', () => {
      if (!document.body.classList.contains('about-view')) return;
      if (aboutNavTarget) scheduleAboutNavSettle();
      if (aboutNavScrollPending) return;
      aboutNavScrollPending = true;
      requestAnimationFrame(() => { aboutNavScrollPending = false; updateAboutNavActive(); updateAboutScrollTopBtn(); });
    }, { passive: true });
    window.addEventListener('scrollend', () => {
      if (aboutNavTarget && document.body.classList.contains('about-view')) settleAboutNavTarget();
    });
    document.getElementById('btn-about-calculator').addEventListener('click', () => openAboutPage());
    document.getElementById('btn-about-back').addEventListener('click', () => {
      if (!appState.sharedView && appState.activeTab === 'A' && appState.tabA.mode === 'individual') {
        history.pushState(null, '', getRouteUrl(''));
        syncRouteView();
      } else if (enteredAboutFromApp) {
        history.back();
      } else {
        history.replaceState(null, '', getRouteUrl(getCurrentTabHash()));
        syncRouteView();
      }
    });
    document.getElementById('about-page-view').addEventListener('click', event => {
      const sectionButton = event.target.closest('[data-about-section]');
      if (sectionButton) {
        event.preventDefault();
        scrollToAboutSection(sectionButton.dataset.aboutSection);
        return;
      }
      const tabButton = event.target.closest('[data-go-tab]');
      if (tabButton) {
        enteredAboutFromApp = false;
        const target = tabButton.dataset.goTab === '#eff-stat' ? '' : tabButton.dataset.goTab;
        history.pushState(null, '', getRouteUrl(target));
        syncRouteView();
        window.scrollTo(0, 0);
      }
    });
    window.addEventListener('popstate', syncRouteView);
    window.addEventListener('hashchange', () => {
      if (location.href !== lastSyncedRouteUrl) syncRouteView();
    });

    (function init() {
      document.querySelectorAll('[data-app-version]').forEach(element => { element.textContent = APP_VERSION; });
      const aboutPatchContent = document.getElementById('about-patch-content');
      aboutPatchContent.appendChild(document.getElementById('patch-notes-template').content.cloneNode(true));
      renderAbout3StepsViewer();
      const savedTheme = getSavedTheme();
      let savedBannerCollapsed = false;
      try {
        const savedBanner = localStorage.getItem(STORAGE_KEY_BANNER);
        savedBannerCollapsed = savedBanner === null ? false : savedBanner === '1';
      } catch (e) {}
      applyTheme(savedTheme || getSystemTheme(), false);
      applyBannerCollapsed(savedBannerCollapsed, false);
      syncRouteView();
      updateStickyTabState();
      updateTabSlider(false);
      updateFloatingResultChip();
      updateAboutScrollTopBtn();
    })();
