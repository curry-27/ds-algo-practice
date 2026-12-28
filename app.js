/* =========================================================================
   数据结构与算法 · 动画刷题助手 主控脚本 (app.js)
   ========================================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'ds_anim_study_v1';

  const $ = id => document.getElementById(id);
  const escHtml = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function formatRichText(text) {
    return escHtml(text).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  }


  let toastTimer = null;
  function showToast(msg) {
    const el = $('toastBox');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  // ==================== 持久化状态 ====================
  const defaultStore = {
    theme: 'light',
    totalAnswered: 0,
    totalCorrect: 0,
    streak: 0,
    catStats: {
      linear: { total: 0, correct: 0 },
      stack: { total: 0, correct: 0 },
      tree: { total: 0, correct: 0 },
      sort: { total: 0, correct: 0 },
      graph: { total: 0, correct: 0 }
    },
    wrongIds: [],
    wrongSnapshots: {}, // 保存动态题快照，方便错题重刷
    wrongRightStreak: {}, // 错题连对计数（跨天复测通过后移出错题本）
    favIds: [],
    favSnapshots: {},
    customQuestions: [],
    remoteBankUrl: './remote_bank_sample.json',
    aiCfg: {
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-2.5-flash',
      apiKey: ''
    }
  };

  function tryReuseSameOriginAiKey() {
    try {
      const mathRaw = localStorage.getItem('tongji_math_pro_ai_v2');
      if (mathRaw) {
        const parsed = JSON.parse(mathRaw);
        if (parsed && parsed.apiKey && String(parsed.apiKey).trim()) {
          return {
            baseUrl: parsed.baseUrl || 'https://generativelanguage.googleapis.com/v1beta',
            model: parsed.model || 'gemini-2.5-flash',
            apiKey: String(parsed.apiKey).trim(),
            fromShared: true
          };
        }
      }
    } catch (e) {}
    return null;
  }

  function loadStore() {
    let merged;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) merged = JSON.parse(JSON.stringify(defaultStore));
      else {
        const parsed = JSON.parse(raw);
        merged = Object.assign(JSON.parse(JSON.stringify(defaultStore)), parsed, {
          catStats: Object.assign(JSON.parse(JSON.stringify(defaultStore.catStats)), parsed.catStats || {}),
          aiCfg: Object.assign(JSON.parse(JSON.stringify(defaultStore.aiCfg)), parsed.aiCfg || {})
        });
      }
    } catch (e) {
      merged = JSON.parse(JSON.stringify(defaultStore));
    }
    if (!merged.aiCfg.baseUrl) merged.aiCfg.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    if (!merged.aiCfg.model || merged.aiCfg.model === 'deepseek-chat') {
      if (merged.aiCfg.baseUrl.includes('googleapis.com')) merged.aiCfg.model = 'gemini-2.5-flash';
    }
    if (!merged.aiCfg.apiKey) {
      const shared = tryReuseSameOriginAiKey();
      if (shared) {
        merged.aiCfg = { baseUrl: shared.baseUrl, model: shared.model, apiKey: shared.apiKey };
        merged._reusedSharedKey = true;
      }
    }
    return merged;
  }

  const store = loadStore();
  function saveStore(opts) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
    catch (e) { showToast('进度保存失败，请导出备份并检查浏览器空间'); throw e; }
    if (!(opts && opts.skipSync) && window.SuiteCloudSync) {
      window.SuiteCloudSync.notifyLocalChange();
    }
  }

  // ==================== 导航与主题 ====================
  let currentView = 'animate';

  function switchView(view) {
    currentView = view;
    stopAnimPlay();
    document.querySelectorAll('.view-panel').forEach(p => p.classList.toggle('active', p.id === 'view-' + view));
    document.querySelectorAll('.nav-tab, .mob-tab').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    if (view === 'review') renderReviewView();
    if (view === 'practice') {
      updatePracticeStats();
      if (!practice.currentQ) loadNextQuestion();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function applyTheme(t) {
    store.theme = t;
    document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
    $('btnThemeToggle').textContent = t === 'dark' ? '浅色' : '深色';
    saveStore();
    renderAnimStep();
  }

  function updateBadges() {
    const cnt = store.wrongIds.length;
    $('wrongBadgeDesktop').textContent = cnt;
    const mob = $('wrongBadgeMobile');
    mob.textContent = cnt;
    mob.classList.toggle('hidden', cnt === 0);
  }

  // ==================== 模块一：单步动画引擎与 SVG 渲染器 ====================
  const animState = {
    cat: 'all',
    algoId: 'linked-list',
    subMode: 'insert',
    steps: [],
    code: [],
    meta: {},
    idx: 0,
    timer: null,
    speedMs: 800
  };

  function getSvgPalette() {
    const dark = store.theme === 'dark';
    return {
      text: dark ? '#f1f5f9' : '#0f172a',
      muted: dark ? '#94a3b8' : '#64748b',
      boxFill: dark ? '#1e293b' : '#ffffff',
      boxStroke: dark ? '#475569' : '#cbd5e1',
      primary: '#0d9488',
      primarySoft: dark ? '#134e4a' : '#ccfbf1',
      accent: '#6366f1',
      accentSoft: dark ? '#312e81' : '#e0e7ff',
      warn: '#f59e0b',
      warnSoft: dark ? '#78350f' : '#fef3c7',
      danger: '#ef4444',
      dangerSoft: dark ? '#7f1d1d' : '#fee2e2',
      success: '#10b981',
      successSoft: dark ? '#064e3b' : '#d1fae5',
      edge: dark ? '#475569' : '#94a3b8'
    };
  }

  function stopAnimPlay() {
    if (animState.timer) {
      clearInterval(animState.timer);
      animState.timer = null;
    }
    const btn = $('btnPlay');
    if (btn) btn.textContent = '▶ 播放';
  }

  function renderAlgoStrip() {
    const list = DS_ALGORITHMS.CATALOG.filter(a => animState.cat === 'all' || a.cat === animState.cat);
    const wrap = $('algoStrip');
    wrap.innerHTML = list.map(a => `
      <button class="algo-item ${a.id === animState.algoId ? 'active' : ''}" data-id="${a.id}">
        <div class="algo-item-cat">${escHtml(a.catName)}</div>
        <div class="algo-item-name">${escHtml(a.name)}</div>
      </button>
    `).join('');
  }

  function selectAlgorithm(algoId, override) {
    stopAnimPlay();
    const spec = DS_ALGORITHMS.getById(algoId);
    animState.algoId = spec.id;
    animState.subMode = (override && override.subMode) || (spec.subModes[0] ? spec.subModes[0].id : '');

    $('animTitle').textContent = spec.name;
    $('animSubtitle').textContent = spec.subtitle;

    // 渲染子模式切换
    const subWrap = $('animSubModes');
    if (spec.subModes && spec.subModes.length) {
      subWrap.classList.remove('hidden');
      subWrap.innerHTML = spec.subModes.map(m =>
        `<button class="seg-btn ${m.id === animState.subMode ? 'active' : ''}" data-sub="${m.id}">${escHtml(m.label)}</button>`
      ).join('');
    } else {
      subWrap.classList.add('hidden');
      subWrap.innerHTML = '';
    }

    // 渲染预设数据
    const presetWrap = $('animPresets');
    presetWrap.innerHTML = (spec.presets || []).map((p, i) =>
      `<button class="preset-chip" data-pidx="${i}">预设：${escHtml(p.label)}</button>`
    ).join('');

    // 配置输入框
    $('animInputLabel').textContent = spec.inputLabel || '输入数据';
    if (spec.inputType === 'select') {
      $('animInputMain').classList.add('hidden');
      const sel = $('animInputSelect');
      sel.classList.remove('hidden');
      sel.innerHTML = spec.inputOptions.map(o => `<option value="${escHtml(o.id)}">${escHtml(o.label)}</option>`).join('');
      sel.value = (override && override.input) || spec.defaultInput;
    } else {
      $('animInputSelect').classList.add('hidden');
      $('animInputMain').classList.remove('hidden');
      $('animInputMain').value = (override && override.input != null) ? override.input : spec.defaultInput;
    }

    if (spec.extra1Label) {
      $('fieldExtra1Wrap').classList.remove('hidden');
      $('animExtra1Label').textContent = spec.extra1Label;
      $('animExtra1').value = (override && override.extra1 != null) ? override.extra1 : (spec.defaultExtra1 || '');
    } else {
      $('fieldExtra1Wrap').classList.add('hidden');
    }

    if (spec.extra2Label) {
      $('fieldExtra2Wrap').classList.remove('hidden');
      $('animExtra2Label').textContent = spec.extra2Label;
      $('animExtra2').value = (override && override.extra2 != null) ? override.extra2 : (spec.defaultExtra2 || '');
    } else {
      $('fieldExtra2Wrap').classList.add('hidden');
    }

    renderAlgoStrip();
    rebuildAnimSteps();
  }

  function rebuildAnimSteps() {
    stopAnimPlay();
    const spec = DS_ALGORITHMS.getById(animState.algoId);
    const inputVal = spec.inputType === 'select' ? $('animInputSelect').value : $('animInputMain').value;
    const cfg = {
      subMode: animState.subMode,
      input: inputVal,
      extra1: $('animExtra1').value,
      extra2: $('animExtra2').value
    };
    const res = spec.build(cfg);
    animState.code = res.code || [];
    animState.steps = res.steps || [];
    animState.meta = res.meta || {};
    animState.idx = 0;

    $('animComplexityTags').innerHTML = `
      <span class="cx-tag">时间 ${escHtml(animState.meta.time || '-')}</span>
      <span class="cx-tag">空间 ${escHtml(animState.meta.space || '-')}</span>
    `;
    $('animExamTip').textContent = '408 要点：' + (animState.meta.note || '');

    const slider = $('animSlider');
    slider.max = Math.max(0, animState.steps.length - 1);
    slider.value = 0;

    renderAnimStep();
  }

  function randomizeAnimInput() {
    const id = animState.algoId;
    const r = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
    if (id === 'sorting' || id === 'heap' || id === 'bst') {
      const len = id === 'sorting' ? 7 : 7;
      const set = new Set();
      while (set.size < len) set.add(r(10, 95));
      const arr = Array.from(set);
      $('animInputMain').value = arr.join(', ');
      if (id === 'bst') $('animExtra1').value = String(arr[r(0, arr.length - 1)]);
    } else if (id === 'huffman') {
      const arr = Array.from({ length: 5 }, () => r(2, 19));
      $('animInputMain').value = arr.join(', ');
    } else if (id === 'binary-search') {
      const set = new Set();
      while (set.size < 9) set.add(r(5, 95));
      const arr = Array.from(set).sort((a, b) => a - b);
      $('animInputMain').value = arr.join(', ');
      $('animExtra1').value = String(Math.random() < 0.75 ? arr[r(0, arr.length - 1)] : r(10, 90));
    } else if (id === 'linked-list' || id === 'seq-list') {
      const arr = Array.from({ length: 4 }, () => r(10, 80));
      $('animInputMain').value = arr.join(', ');
      $('animExtra1').value = String(r(11, 99));
      $('animExtra2').value = String(r(1, 4));
    } else if (id === 'circular-queue') {
      const ops = [];
      for (let i = 0; i < 9; i++) {
        ops.push(Math.random() < 0.68 ? `E:${r(10, 99)}` : 'D');
      }
      $('animInputMain').value = ops.join(', ');
    } else if (id === 'stack-expr') {
      const infixes = ['a+b*c-d/e', '(a+b)*(c-d)', 'a*(b+c)-d/e', 'a+b*(c-d)-e/f'];
      const brks = ['{[()()]}', '(([]){})', '{[(])}', '(()))'];
      $('animInputMain').value = animState.subMode === 'bracket'
        ? brks[r(0, brks.length - 1)]
        : infixes[r(0, infixes.length - 1)];
    } else if (id === 'tree-traversal') {
      const trees = ['A, B, C, D, E, #, F', '1, 2, 3, 4, 5, 6, 7', 'A, B, C, #, D, E, F'];
      $('animInputMain').value = trees[r(0, trees.length - 1)];
    } else if (id === 'kmp') {
      const matchSamples = ['ABABABCABA, ABABC', 'AABAACAADAABAABA, AABA', 'BABABABCBAB, ABABC'];
      const nextSamples = ['ABAABCAC', 'ABABAAAB', 'ABCABCA'];
      $('animInputMain').value = animState.subMode === 'next'
        ? nextSamples[r(0, nextSamples.length - 1)]
        : matchSamples[r(0, matchSamples.length - 1)];
    } else if (id === 'avl') {
      const avlSamples = ['30, 20, 10', '10, 20, 30', '30, 10, 20', '10, 30, 20', '40, 20, 50, 10, 30, 25'];
      $('animInputMain').value = avlSamples[r(0, avlSamples.length - 1)];
    } else if (id === 'kruskal') {
      if (animState.subMode === 'union-find') {
        $('animInputMain').value = 'U:5-4, U:4-3, U:3-2, U:2-0, F:5, U:1-3, F:1';
      } else {
        $('animInputMain').value = Math.random() < 0.5 ? 'classic5' : 'network6';
      }
    } else if (id === 'graph-traversal' || id === 'graph-algo') {
      const sel = $('animInputSelect');
      const nextOpt = sel.options[r(0, sel.options.length - 1)].value;
      sel.value = nextOpt;
      $('animExtra1').value = String(r(0, 4));
    }
    rebuildAnimSteps();
    showToast('已随机生成一组新数据');
  }

  function renderAnimStep() {
    if (!animState.steps.length) return;
    const step = animState.steps[animState.idx];
    $('animStepCounter').textContent = `第 ${animState.idx + 1} / ${animState.steps.length} 步`;
    $('animSlider').value = animState.idx;
    $('animStepDesc').textContent = step.desc || '';

    // 变量监视胶囊
    const vars = step.vars || {};
    $('animVarChips').innerHTML = Object.keys(vars).map(k =>
      `<span class="var-chip">${escHtml(k)}: <b>${escHtml(vars[k])}</b></span>`
    ).join('');

    // 同步代码高亮 + 手机同屏当前执行代码条
    const activeLines = Array.isArray(step.activeLine) ? step.activeLine : [step.activeLine];
    const primaryLine = activeLines[0] || 1;
    const liveBadge = $('liveLineBadge');
    const liveText = $('liveCodeText');
    if (liveBadge && liveText) {
      liveBadge.textContent = 'L' + primaryLine;
      liveText.textContent = (animState.code[primaryLine - 1] || '').trim() || '// 执行中';
    }
    $('animCodeLines').innerHTML = animState.code.map((line, i) => {
      const ln = i + 1;
      const isAct = activeLines.includes(ln);
      return `<div class="code-line ${isAct ? 'active' : ''}"><span class="line-no">${ln}</span><span>${escHtml(line)}</span></div>`;
    }).join('');

    // 渲染矢量画布与附加数据条
    drawSvgStep(step);
  }

  // ==================== 矢量画布渲染分发 ====================
  function drawSvgStep(step) {
    const svg = $('animSvg');
    const extraBox = $('stageExtraBox');
    extraBox.classList.add('hidden');
    extraBox.innerHTML = '';

    const P = getSvgPalette();
    const defs = `
      <defs>
        <marker id="arrowMain" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.edge}"></path>
        </marker>
        <marker id="arrowPrimary" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.primary}"></path>
        </marker>
        <marker id="arrowWarn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.warn}"></path>
        </marker>
        <marker id="arrowDanger" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.danger}"></path>
        </marker>
      </defs>`;

    let body = '';

    if (step.type === 'seq-list') {
      const cap = step.cap || 8;
      const cellW = Math.min(68, Math.floor(580 / cap));
      const startX = (640 - cap * cellW) / 2;
      const y = 115;
      for (let i = 0; i < cap; i++) {
        const x = startX + i * cellW;
        const val = i < step.arr.length ? step.arr[i] : null;
        let fill = P.boxFill, stroke = P.boxStroke;
        if (i === step.insertedIdx) { fill = P.successSoft; stroke = P.success; }
        else if (i === step.deletedIdx) { fill = P.dangerSoft; stroke = P.danger; }
        else if (i === step.activeIdx) { fill = P.warnSoft; stroke = P.warn; }
        else if (i === step.movedIdx) { fill = P.primarySoft; stroke = P.primary; }
        else if (i === step.targetIdx) { fill = P.accentSoft; stroke = P.accent; }

        body += `<rect x="${x}" y="${y}" width="${cellW - 4}" height="52" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2" />`;
        body += `<text x="${x + (cellW - 4) / 2}" y="${y + 32}" text-anchor="middle" font-size="16" font-weight="700" fill="${val === null ? P.muted : P.text}">${val === null ? '·' : escHtml(val)}</text>`;
        body += `<text x="${x + (cellW - 4) / 2}" y="${y + 72}" text-anchor="middle" font-size="11" fill="${P.muted}">[${i}]</text>`;
        body += `<text x="${x + (cellW - 4) / 2}" y="${y - 10}" text-anchor="middle" font-size="10.5" fill="${P.muted}">第${i + 1}位</text>`;
      }
      if (step.arrowFrom != null && step.arrowTo != null) {
        const fx = startX + step.arrowFrom * cellW + (cellW - 4) / 2;
        const tx = startX + step.arrowTo * cellW + (cellW - 4) / 2;
        const midX = (fx + tx) / 2;
        body += `<path d="M ${fx} ${y - 26} Q ${midX} ${y - 62} ${tx} ${y - 26}" fill="none" stroke="${P.primary}" stroke-width="2.6" marker-end="url(#arrowPrimary)" />`;
        body += `<text x="${midX}" y="${y - 54}" text-anchor="middle" font-size="12" font-weight="700" fill="${P.primary}">搬移</text>`;
      }
    } else if (step.type === 'linked-list') {
      const nodes = step.nodes || [];
      const count = nodes.length;
      const gap = Math.min(106, Math.floor(560 / Math.max(1, count)));
      const boxW = Math.min(72, gap - 26);
      const startX = Math.max(24, (640 - count * gap) / 2);
      const y = 92;

      nodes.forEach((nd, idx) => {
        const x = startX + idx * gap;
        const isP = idx === step.pIdx;
        const isQ = idx === step.qIdx;
        const isHi = idx === step.highlightIdx;
        let fill = nd.isHead ? P.accentSoft : P.boxFill;
        let stroke = nd.isHead ? P.accent : P.boxStroke;
        if (isHi) { fill = P.successSoft; stroke = P.success; }
        if (isQ) { fill = P.dangerSoft; stroke = P.danger; }
        if (isP) { stroke = P.primary; }

        body += `<rect x="${x}" y="${y}" width="${boxW}" height="40" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2.2" />`;
        body += `<line x1="${x + boxW * 0.68}" y1="${y}" x2="${x + boxW * 0.68}" y2="${y + 40}" stroke="${stroke}" stroke-width="1.3" />`;
        body += `<text x="${x + boxW * 0.34}" y="${y + 25}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${P.text}">${escHtml(nd.label)}</text>`;
        body += `<circle cx="${x + boxW * 0.84}" cy="${y + 20}" r="3.2" fill="${stroke}" />`;

        if (isP) {
          body += `<text x="${x + boxW / 2}" y="${y - 24}" text-anchor="middle" font-size="13" font-weight="700" fill="${P.primary}">p</text>`;
          body += `<line x1="${x + boxW / 2}" y1="${y - 18}" x2="${x + boxW / 2}" y2="${y - 3}" stroke="${P.primary}" stroke-width="2" marker-end="url(#arrowPrimary)" />`;
        }
        if (isQ) {
          body += `<text x="${x + boxW / 2}" y="${y + 72}" text-anchor="middle" font-size="13" font-weight="700" fill="${P.danger}">待删 q</text>`;
          body += `<line x1="${x + boxW / 2}" y1="${y + 58}" x2="${x + boxW / 2}" y2="${y + 43}" stroke="${P.danger}" stroke-width="2" marker-end="url(#arrowDanger)" />`;
        }

        // 绘制正常 next 箭头
        if (idx < count - 1) {
          const fl = step.floatingNode;
          const brokenByInsert = fl && fl.afterIdx === idx && fl.linkedPrev;
          const brokenByDel = step.bypassQ && idx === step.pIdx;
          const nextX = startX + (idx + 1) * gap;
          body += `<line x1="${x + boxW}" y1="${y + 20}" x2="${nextX - 2}" y2="${y + 20}" stroke="${(brokenByInsert || brokenByDel) ? P.danger : P.edge}" stroke-width="2" stroke-dasharray="${(brokenByInsert || brokenByDel) ? '4 4' : ''}" marker-end="url(#arrowMain)" opacity="${(brokenByInsert || brokenByDel) ? 0.35 : 1}" />`;
        } else {
          body += `<text x="${x + boxW + 22}" y="${y + 24}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.muted}">NULL</text>`;
          body += `<line x1="${x + boxW}" y1="${y + 20}" x2="${x + boxW + 6}" y2="${y + 20}" stroke="${P.edge}" stroke-width="1.8" />`;
        }
      });

      // 删除时的跨接弧线
      if (step.bypassQ && step.pIdx >= 0) {
        const px = startX + step.pIdx * gap + boxW * 0.84;
        const afterQIdx = step.qIdx + 1;
        const tx = afterQIdx < count ? startX + afterQIdx * gap + boxW * 0.3 : startX + (count - 1) * gap + boxW + 22;
        const mx = (px + tx) / 2;
        body += `<path d="M ${px} ${y} Q ${mx} ${y - 54} ${tx} ${y - 2}" fill="none" stroke="${P.primary}" stroke-width="2.8" marker-end="url(#arrowPrimary)" />`;
        body += `<text x="${mx}" y="${y - 40}" text-anchor="middle" font-size="12" font-weight="700" fill="${P.primary}">p->next = q->next</text>`;
      }

      // 插入时的悬浮新结点 s
      if (step.floatingNode) {
        const fl = step.floatingNode;
        const pX = startX + fl.afterIdx * gap;
        const sX = pX + gap * 0.45;
        const sY = y + 92;
        body += `<rect x="${sX}" y="${sY}" width="${boxW}" height="40" rx="8" fill="${P.successSoft}" stroke="${P.success}" stroke-width="2.4" />`;
        body += `<text x="${sX + boxW * 0.36}" y="${sY + 25}" text-anchor="middle" font-size="14" font-weight="700" fill="${P.text}">${escHtml(fl.label)}</text>`;
        body += `<text x="${sX + boxW / 2}" y="${sY + 56}" text-anchor="middle" font-size="12" font-weight="700" fill="${P.success}">新结点 s</text>`;

        if (fl.linkedNext) {
          const nextIdx = fl.afterIdx + 1;
          const targetX = nextIdx < count ? startX + nextIdx * gap + boxW * 0.35 : startX + (count - 1) * gap + boxW + 20;
          body += `<path d="M ${sX + boxW} ${sY + 18} Q ${targetX + 8} ${sY + 10} ${targetX} ${y + 42}" fill="none" stroke="${P.primary}" stroke-width="2.6" marker-end="url(#arrowPrimary)" />`;
          body += `<text x="${sX + boxW + 46}" y="${sY + 34}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.primary}">① s->next=p->next</text>`;
        }
        if (fl.linkedPrev) {
          body += `<path d="M ${pX + boxW * 0.84} ${y + 40} Q ${pX + boxW * 0.84} ${sY + 18} ${sX - 2} ${sY + 20}" fill="none" stroke="${P.warn}" stroke-width="2.6" marker-end="url(#arrowWarn)" />`;
          body += `<text x="${pX + 18}" y="${sY + 22}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.warn}">② p->next=s</text>`;
        }
      }
    } else if (step.type === 'kmp') {
      if (step.mode === 'next') {
        const pat = step.pattern || '';
        const m = pat.length;
        const cw = Math.min(54, Math.floor(560 / Math.max(1, m)));
        const sx = (640 - m * cw) / 2;
        body += `<text x="20" y="28" font-size="12.5" font-weight="700" fill="${P.muted}">模式串 P[] 与 next[] 推导（0-indexed）：</text>`;
        for (let idx = 0; idx < m; idx++) {
          const x = sx + idx * cw;
          const isI = idx === step.i;
          const isK = idx === step.k;
          let fill = P.boxFill, stroke = P.boxStroke;
          if (isI) { fill = step.mismatch ? P.dangerSoft : P.primarySoft; stroke = step.mismatch ? P.danger : P.primary; }
          else if (isK) { fill = P.warnSoft; stroke = P.warn; }
          body += `<rect x="${x}" y="58" width="${cw - 4}" height="42" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="2.2" />`;
          body += `<text x="${x + (cw - 4) / 2}" y="84" text-anchor="middle" font-size="16" font-weight="800" fill="${P.text}">${escHtml(pat[idx])}</text>`;
          body += `<text x="${x + (cw - 4) / 2}" y="48" text-anchor="middle" font-size="11.5" font-weight="700" fill="${isI ? P.primary : isK ? P.warn : P.muted}">${isI ? 'i=' + idx : isK ? 'k=' + idx : '[' + idx + ']'}</text>`;

          // next[] 格子
          const nv = step.next[idx];
          body += `<rect x="${x}" y="128" width="${cw - 4}" height="38" rx="7" fill="${nv != null ? P.accentSoft : P.boxFill}" stroke="${nv != null ? P.accent : P.boxStroke}" stroke-width="1.8" />`;
          body += `<text x="${x + (cw - 4) / 2}" y="152" text-anchor="middle" font-size="14.5" font-weight="800" fill="${nv != null ? P.accent : P.muted}">${nv != null ? nv : '?'}</text>`;
          // 408 1-indexed 对照行
          body += `<text x="${x + (cw - 4) / 2}" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="${P.muted}">${nv != null ? (nv + 1) : '·'}</text>`;
        }
        body += `<text x="${Math.max(14, sx - 54)}" y="151" font-size="11.5" font-weight="700" fill="${P.accent}">next:</text>`;
        body += `<text x="${Math.max(14, sx - 54)}" y="190" font-size="11" font-weight="700" fill="${P.muted}">1起(+1):</text>`;
      } else {
        const T = step.text || '', Pstr = step.pattern || '';
        const n = T.length, m = Pstr.length;
        const cw = Math.min(40, Math.floor(570 / Math.max(n, m + 2)));
        const sx = Math.max(46, (640 - n * cw) / 2);
        const shift = Math.max(0, (step.i || 0) - Math.max(0, step.j || 0));

        body += `<text x="12" y="72" font-size="12" font-weight="700" fill="${P.muted}">主串T</text>`;
        for (let idx = 0; idx < n; idx++) {
          const x = sx + idx * cw;
          const isI = idx === step.i;
          const inFound = step.foundPos >= 0 && idx >= step.foundPos && idx < step.foundPos + m;
          let fill = inFound ? P.successSoft : P.boxFill;
          let stroke = inFound ? P.success : P.boxStroke;
          if (isI && !step.done) { fill = step.mismatch ? P.dangerSoft : P.warnSoft; stroke = step.mismatch ? P.danger : P.warn; }
          body += `<rect x="${x}" y="48" width="${cw - 3}" height="38" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2" />`;
          body += `<text x="${x + (cw - 3) / 2}" y="72" text-anchor="middle" font-size="15" font-weight="800" fill="${P.text}">${escHtml(T[idx])}</text>`;
          body += `<text x="${x + (cw - 3) / 2}" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="${isI ? P.warn : P.muted}">${isI ? 'i=' + idx : idx}</text>`;
        }

        body += `<text x="12" y="136" font-size="12" font-weight="700" fill="${P.primary}">模式P</text>`;
        const pShift = step.foundPos >= 0 ? step.foundPos : shift;
        for (let idx = 0; idx < m; idx++) {
          const x = sx + (pShift + idx) * cw;
          if (x > 610) continue;
          const isJ = idx === step.j;
          const isMatchedPref = idx < (step.j || 0);
          let fill = isMatchedPref ? P.primarySoft : P.boxFill;
          let stroke = isMatchedPref ? P.primary : P.boxStroke;
          if (isJ && !step.done) { fill = step.mismatch ? P.dangerSoft : P.warnSoft; stroke = step.mismatch ? P.danger : P.warn; }
          if (step.foundPos >= 0) { fill = P.successSoft; stroke = P.success; }
          body += `<rect x="${x}" y="112" width="${cw - 3}" height="38" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2" />`;
          body += `<text x="${x + (cw - 3) / 2}" y="136" text-anchor="middle" font-size="15" font-weight="800" fill="${P.text}">${escHtml(Pstr[idx])}</text>`;
          if (isJ && !step.done) {
            body += `<text x="${x + (cw - 3) / 2}" y="166" text-anchor="middle" font-size="11.5" font-weight="800" fill="${step.mismatch ? P.danger : P.primary}">j=${idx}</text>`;
          }
          // next[idx] 行对齐
          body += `<rect x="${x}" y="182" width="${cw - 3}" height="28" rx="5" fill="${isJ && step.mismatch ? P.accentSoft : P.boxFill}" stroke="${isJ && step.mismatch ? P.accent : P.boxStroke}" stroke-width="1.5" />`;
          body += `<text x="${x + (cw - 3) / 2}" y="200" text-anchor="middle" font-size="12" font-weight="700" fill="${P.accent}">${step.next[idx]}</text>`;
        }
        body += `<text x="12" y="200" font-size="11.5" font-weight="700" fill="${P.accent}">next</text>`;
      }
    } else if (step.type === 'avl') {
      const nodes = step.nodes || [];
      const map = {};
      nodes.forEach(n => { map[n.id] = n; });
      if (step.rotTag) {
        body += `<rect x="16" y="10" width="142" height="24" rx="12" fill="${step.dangerId > 0 ? P.dangerSoft : P.primarySoft}" stroke="${step.dangerId > 0 ? P.danger : P.primary}" stroke-width="1.4" />`;
        body += `<text x="87" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="${step.dangerId > 0 ? P.danger : P.primary}">${escHtml(step.rotTag)}</text>`;
      }
      nodes.forEach(n => {
        if (n.parent != null && n.parent !== -1 && map[n.parent]) {
          const p = map[n.parent];
          body += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${P.edge}" stroke-width="2.2" />`;
        }
      });
      nodes.forEach(n => {
        const isBad = n.id === step.dangerId || Math.abs(n.bf || 0) >= 2;
        const isAct = n.id === step.activeId;
        let fill = P.boxFill, stroke = P.primary;
        if (isAct) { fill = P.warnSoft; stroke = P.warn; }
        if (isBad) { fill = P.dangerSoft; stroke = P.danger; }
        body += `<circle cx="${n.x}" cy="${n.y}" r="20" fill="${fill}" stroke="${stroke}" stroke-width="2.6" />`;
        body += `<text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${P.text}">${escHtml(n.label)}</text>`;
        const bfVal = n.bf > 0 ? '+' + n.bf : String(n.bf || 0);
        body += `<rect x="${n.x + 15}" y="${n.y - 23}" width="32" height="17" rx="8" fill="${isBad ? P.danger : P.accentSoft}" />`;
        body += `<text x="${n.x + 31}" y="${n.y - 11}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${isBad ? '#ffffff' : P.accent}">BF:${bfVal}</text>`;
      });
    } else if (step.type === 'stack-expr') {
      const tokens = step.tokens || [];
      const tokW = Math.min(36, Math.floor(580 / Math.max(1, tokens.length)));
      const sx = (640 - tokens.length * tokW) / 2;
      body += `<text x="20" y="24" font-size="12" font-weight="700" fill="${P.muted}">输入扫描：</text>`;
      tokens.forEach((t, i) => {
        const x = sx + i * tokW;
        const isCur = i === step.cur;
        const done = i < step.cur;
        const fill = isCur ? P.warnSoft : done ? P.primarySoft : P.boxFill;
        const stroke = isCur ? P.warn : done ? P.primary : P.boxStroke;
        body += `<rect x="${x}" y="34" width="${tokW - 4}" height="32" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.8" />`;
        body += `<text x="${x + (tokW - 4) / 2}" y="55" text-anchor="middle" font-size="14" font-weight="700" fill="${P.text}">${escHtml(t)}</text>`;
      });

      // 中间左侧：栈桶
      const stX = 110, stY = 92, stW = 110, stH = 152;
      body += `<text x="${stX + stW / 2}" y="86" text-anchor="middle" font-size="12.5" font-weight="700" fill="${P.muted}">栈 Stack（后进先出）</text>`;
      body += `<path d="M ${stX} ${stY} L ${stX} ${stY + stH} L ${stX + stW} ${stY + stH} L ${stX + stW} ${stY}" fill="none" stroke="${P.primary}" stroke-width="3" />`;
      const st = step.stack || [];
      st.slice(-5).forEach((item, idx) => {
        const y = stY + stH - 28 - idx * 28;
        const isTop = idx === Math.min(st.length, 5) - 1;
        body += `<rect x="${stX + 8}" y="${y}" width="${stW - 16}" height="24" rx="5" fill="${isTop ? P.primarySoft : P.boxFill}" stroke="${isTop ? P.primary : P.boxStroke}" stroke-width="1.6" />`;
        body += `<text x="${stX + stW / 2}" y="${y + 16}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${P.text}">${escHtml(item)}</text>`;
        if (isTop) {
          body += `<text x="${stX - 24}" y="${y + 16}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.primary}">top→</text>`;
        }
      });

      // 右侧：输出或状态框
      const outX = 270;
      if (step.mode === 'infix') {
        body += `<text x="${outX}" y="114" font-size="12.5" font-weight="700" fill="${P.muted}">已生成的后缀表达式：</text>`;
        body += `<rect x="${outX}" y="126" width="340" height="58" rx="10" fill="${P.boxFill}" stroke="${P.accent}" stroke-width="2" />`;
        body += `<text x="${outX + 14}" y="160" font-size="16" font-weight="700" fill="${P.accent}">${escHtml((step.output || []).join(' ') || '（等待输出...）')}</text>`;
      } else {
        const statusColor = step.status === 'success' ? P.success : step.status === 'fail' ? P.danger : P.primary;
        const statusLabel = step.status === 'success' ? '✔ 全部括号合法匹配' : step.status === 'fail' ? '✘ 括号不匹配！' : '扫描校验中...';
        body += `<rect x="${outX}" y="126" width="320" height="62" rx="12" fill="${P.boxFill}" stroke="${statusColor}" stroke-width="2.4" />`;
        body += `<text x="${outX + 160}" y="162" text-anchor="middle" font-size="16" font-weight="700" fill="${statusColor}">${statusLabel}</text>`;
      }
    } else if (step.type === 'circular-queue') {
      const cx = 320, cy = 138, R = 88;
      const max = step.max || 6;
      body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${P.boxStroke}" stroke-width="2" stroke-dasharray="5 5" />`;
      body += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" font-weight="700" fill="${P.text}">MAX = ${max}</text>`;
      body += `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11.5" fill="${P.muted}">最多存 ${max - 1} 个</text>`;

      for (let i = 0; i < max; i++) {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / max;
        const x = cx + Math.cos(angle) * R;
        const y = cy + Math.sin(angle) * R;
        const val = step.data[i];
        const isF = i === step.front;
        const isR = i === step.rear;
        const isAct = i === step.activeSlot;
        let fill = val !== null ? P.primarySoft : P.boxFill;
        let stroke = val !== null ? P.primary : P.boxStroke;
        if (isAct && step.warn) { fill = P.dangerSoft; stroke = P.danger; }
        else if (isAct) { fill = P.warnSoft; stroke = P.warn; }

        body += `<circle cx="${x}" cy="${y}" r="24" fill="${fill}" stroke="${stroke}" stroke-width="2.4" />`;
        body += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${val !== null ? P.text : P.muted}">${val !== null ? escHtml(val) : '空'}</text>`;
        const lx = cx + Math.cos(angle) * (R + 38);
        const ly = cy + Math.sin(angle) * (R + 38);
        let tag = `[${i}]`;
        if (isF && isR) tag += ' F/R';
        else if (isF) tag += ' front';
        else if (isR) tag += ' rear';
        const tagColor = (isF || isR) ? P.accent : P.muted;
        body += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${tagColor}">${tag}</text>`;
      }
    } else if (step.type === 'tree' || step.type === 'huffman') {
      const nodes = step.nodes || [];
      const map = {};
      nodes.forEach(n => { map[n.id] = n; });

      // 画边
      nodes.forEach(n => {
        if (n.parent != null && n.parent !== -1 && map[n.parent]) {
          const p = map[n.parent];
          body += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${P.edge}" stroke-width="2.2" />`;
          if (step.type === 'huffman' && n.edgeBit) {
            const mx = (p.x + n.x) / 2 + (n.edgeBit === '0' ? -10 : 10);
            const my = (p.y + n.y) / 2;
            body += `<text x="${mx}" y="${my}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.accent}">${n.edgeBit}</text>`;
          }
        }
      });

      // 画结点
      nodes.forEach(n => {
        const isAct = step.type === 'tree' ? n.id === step.activeId : (step.highlightIds || []).includes(n.id);
        const isVis = step.type === 'tree' && (step.visitedIds || []).includes(n.id);
        let fill = (step.type === 'huffman' && n.isLeaf) ? P.accentSoft : P.boxFill;
        let stroke = (step.type === 'huffman' && n.isLeaf) ? P.accent : P.boxStroke;
        if (isVis) { fill = P.primarySoft; stroke = P.primary; }
        if (isAct) { fill = P.warnSoft; stroke = P.warn; }

        body += `<circle cx="${n.x}" cy="${n.y}" r="19" fill="${fill}" stroke="${stroke}" stroke-width="2.4" />`;
        body += `<text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${P.text}">${escHtml(n.label)}</text>`;
      });

      if (step.type === 'tree' && (step.auxList || step.result)) {
        extraBox.classList.remove('hidden');
        extraBox.innerHTML = `
          <div><strong>${escHtml(step.auxLabel || '辅助结构')}：</strong>[${(step.auxList || []).map(escHtml).join(', ') || '空'}]</div>
          <div style="margin-top:4px;"><strong>当前序列：</strong><span style="color:var(--primary);font-weight:700;">${(step.result || []).map(escHtml).join(' → ') || '尚未输出'}</span></div>
        `;
      }
      if (step.type === 'huffman' && step.codes && step.codes.length) {
        extraBox.classList.remove('hidden');
        extraBox.innerHTML = `
          <div style="font-weight:700;margin-bottom:6px;">最终哈夫曼编码（左 0 右 1，WPL = ${step.wpl}）：</div>
          <div class="huff-codes">${step.codes.map(c => `<span class="huff-chip">权${c.weight} → <b>${c.code}</b></span>`).join('')}</div>
        `;
      }
    } else if (step.type === 'heap') {
      const arr = step.arr || [];
      const n = arr.length;
      const coords = [];
      for (let i = 0; i < n; i++) {
        const depth = Math.floor(Math.log2(i + 1));
        const pos = i - (Math.pow(2, depth) - 1);
        const cnt = Math.pow(2, depth);
        coords.push({
          x: ((pos + 0.5) / cnt) * 580 + 30,
          y: 34 + depth * 54
        });
      }
      // 树边
      for (let i = 1; i < n; i++) {
        const p = Math.floor((i - 1) / 2);
        body += `<line x1="${coords[p].x}" y1="${coords[p].y}" x2="${coords[i].x}" y2="${coords[i].y}" stroke="${P.edge}" stroke-width="2" />`;
      }
      // 树结点 + 底部同步数组
      const boxW = Math.min(54, Math.floor(580 / Math.max(1, n)));
      const ax0 = (640 - n * boxW) / 2;
      const ay = 216;
      for (let i = 0; i < n; i++) {
        const isSwap = (step.swapIdxs || []).includes(i);
        const isCmp = (step.compareIdxs || []).includes(i);
        const isAct = i === step.activeIdx;
        const isDone = i >= step.doneFrom;
        let fill = isDone ? P.primarySoft : P.boxFill;
        let stroke = isDone ? P.primary : P.boxStroke;
        if (isCmp) { fill = P.accentSoft; stroke = P.accent; }
        if (isAct) { fill = P.warnSoft; stroke = P.warn; }
        if (isSwap) { fill = P.dangerSoft; stroke = P.danger; }

        // 树节点 + 放大清晰下标胶囊（手机端一眼看清）
        body += `<circle cx="${coords[i].x}" cy="${coords[i].y}" r="18" fill="${fill}" stroke="${stroke}" stroke-width="2.4" />`;
        body += `<text x="${coords[i].x}" y="${coords[i].y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${P.text}">${arr[i]}</text>`;
        body += `<rect x="${coords[i].x + 15}" y="${coords[i].y - 21}" width="22" height="15" rx="6" fill="${P.boxFill}" stroke="${P.boxStroke}" stroke-width="1" />`;
        body += `<text x="${coords[i].x + 26}" y="${coords[i].y - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="${P.muted}">${i}</text>`;

        // 底层数组同步高亮
        const bx = ax0 + i * boxW;
        body += `<rect x="${bx}" y="${ay}" width="${boxW - 4}" height="32" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.9" />`;
        body += `<text x="${bx + (boxW - 4) / 2}" y="${ay + 21}" text-anchor="middle" font-size="14" font-weight="800" fill="${P.text}">${arr[i]}</text>`;
        body += `<text x="${bx + (boxW - 4) / 2}" y="${ay + 47}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${P.muted}">[${i}]</text>`;
      }
      body += `<text x="20" y="${ay + 21}" font-size="11" font-weight="700" fill="${P.muted}">数组:</text>`;
    } else if (step.type === 'sorting') {
      const arr = step.arr || [];
      const n = arr.length;
      const maxVal = Math.max(1, ...arr.map(v => Math.abs(v)));
      const barSlot = Math.min(62, Math.floor(580 / Math.max(1, n)));
      const barW = barSlot - 10;
      const sx = (640 - n * barSlot) / 2;
      const baseY = 222;
      const maxH = 155;

      if (step.range) {
        const [rl, rr] = step.range;
        body += `<rect x="${sx + rl * barSlot - 4}" y="28" width="${(rr - rl + 1) * barSlot}" height="214" rx="10" fill="${P.accentSoft}" opacity="0.45" />`;
      }

      arr.forEach((v, i) => {
        const h = Math.max(24, Math.round((Math.abs(v) / maxVal) * maxH));
        const x = sx + i * barSlot + 5;
        const y = baseY - h;
        let fill = P.boxStroke;
        if ((step.sorted || []).includes(i)) fill = P.success;
        else if ((step.swapping || []).includes(i)) fill = P.danger;
        else if (i === step.pivotIdx) fill = P.warn;
        else if ((step.comparing || []).includes(i)) fill = P.accent;
        else if ((step.groupIdxs || []).includes(i)) fill = P.primary;

        body += `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="7" fill="${fill}" />`;
        body += `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="${P.text}">${v}</text>`;
        body += `<text x="${x + barW / 2}" y="${baseY + 16}" text-anchor="middle" font-size="11" fill="${P.muted}">[${i}]</text>`;

        // 指针标签
        const ptrs = [];
        Object.keys(step.pointers || {}).forEach(pk => {
          if (step.pointers[pk] === i) ptrs.push(pk);
        });
        if (ptrs.length) {
          body += `<text x="${x + barW / 2}" y="${baseY + 34}" text-anchor="middle" font-size="12" font-weight="800" fill="${P.primary}">${ptrs.join('/')}</text>`;
        }
      });

      // 交换/填坑双箭头轨迹弧线（视觉一眼跟住谁换了位！）
      if (step.swapPair && step.swapPair.length === 2) {
        const [aIdx, bIdx] = step.swapPair;
        const ax = sx + aIdx * barSlot + 5 + barW / 2;
        const bx = sx + bIdx * barSlot + 5 + barW / 2;
        const mx = (ax + bx) / 2;
        body += `<path d="M ${ax} 36 Q ${mx} 6 ${bx} 36" fill="none" stroke="${P.danger}" stroke-width="2.6" marker-end="url(#arrowDanger)" />`;
        body += `<text x="${mx}" y="18" text-anchor="middle" font-size="11.5" font-weight="800" fill="${P.danger}">交换 / 搬移</text>`;
      }

      if (step.passHistory && step.passHistory.length) {
        extraBox.classList.remove('hidden');
        extraBox.innerHTML = `<div style="font-weight:700;margin-bottom:4px;">每趟结果记录（对照 408 笔试题神器）：</div>
          <div class="pass-list">${step.passHistory.slice(-5).map(p => `<div class="pass-item">${escHtml(p)}</div>`).join('')}</div>`;
      }
    } else if (step.type === 'binary-search') {
      const arr = step.arr || [];
      const n = arr.length;
      const cellW = Math.min(56, Math.floor(590 / Math.max(1, n)));
      const sx = (640 - n * cellW) / 2;
      const y = 112;
      arr.forEach((v, i) => {
        const x = sx + i * cellW;
        const inRange = i >= step.low && i <= step.high;
        let fill = inRange ? P.boxFill : P.boxStroke;
        let stroke = inRange ? P.primary : P.boxStroke;
        if (i === step.foundIdx) { fill = P.successSoft; stroke = P.success; }
        else if (i === step.mid) { fill = P.warnSoft; stroke = P.warn; }

        body += `<rect x="${x}" y="${y}" width="${cellW - 4}" height="46" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2" opacity="${inRange || i === step.foundIdx ? 1 : 0.35}" />`;
        body += `<text x="${x + (cellW - 4) / 2}" y="${y + 28}" text-anchor="middle" font-size="14" font-weight="700" fill="${P.text}">${v}</text>`;
        body += `<text x="${x + (cellW - 4) / 2}" y="${y + 64}" text-anchor="middle" font-size="10.5" fill="${P.muted}">[${i}]</text>`;

        const topTags = [];
        if (i === step.low) topTags.push('L');
        if (i === step.mid) topTags.push('mid');
        if (i === step.high) topTags.push('H');
        if (topTags.length) {
          body += `<text x="${x + (cellW - 4) / 2}" y="${y - 12}" text-anchor="middle" font-size="12" font-weight="700" fill="${i === step.mid ? P.warn : P.accent}">${topTags.join('/')}</text>`;
        }
      });
    } else if (step.type === 'graph' || step.type === 'graph-weighted') {
      const g = step.graph;
      const map = {};
      g.nodes.forEach(nd => { map[nd.id] = nd; });
      const edgeMatches = (list, u, v) => (list || []).some(([a, b]) =>
        g.directed ? (a === u && b === v) : ((a === u && b === v) || (a === v && b === u))
      );

      // 边
      g.edges.forEach(e => {
        const u = e[0], v = e[1], w = e[2];
        const nu = map[u], nv = map[v];
        const isTree = edgeMatches(step.treeEdges, u, v);
        const isChk = step.checkingEdge && edgeMatches([step.checkingEdge], u, v);
        const isRej = step.rejectedEdge && edgeMatches([step.rejectedEdge], u, v);
        const stroke = isRej ? P.danger : isChk ? P.warn : isTree ? P.primary : P.edge;
        const sw = (isRej || isChk || isTree) ? 3.4 : 1.8;

        const dx = nv.x - nu.x, dy = nv.y - nu.y;
        const dist = Math.hypot(dx, dy) || 1;
        const x1 = nu.x + (dx / dist) * 20;
        const y1 = nu.y + (dy / dist) * 20;
        const x2 = nv.x - (dx / dist) * 22;
        const y2 = nv.y - (dy / dist) * 22;

        body += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" ${isRej ? 'stroke-dasharray="6 4"' : ''} ${g.directed ? `marker-end="url(#${isChk ? 'arrowWarn' : isTree ? 'arrowPrimary' : 'arrowMain'})"` : ''} />`;
        if (w != null) {
          const mx = (nu.x + nv.x) / 2;
          const my = (nu.y + nv.y) / 2;
          body += `<rect x="${mx - 14}" y="${my - 10}" width="${isRej ? 46 : 26}" height="19" rx="5" fill="${isRej ? P.dangerSoft : P.boxFill}" stroke="${stroke}" stroke-width="1.2" />`;
          body += `<text x="${mx - 14 + (isRej ? 23 : 13)}" y="${my + 4}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${isRej ? P.danger : P.text}">${isRej ? '✘成环' : w}</text>`;
        }
      });

      // 顶点
      g.nodes.forEach(nd => {
        const isAct = nd.id === step.activeNode;
        const isVis = (step.visited || []).includes(nd.id);
        const isFront = (step.frontier || []).includes(nd.id);
        let fill = P.boxFill, stroke = P.boxStroke;
        if (isFront) { fill = P.accentSoft; stroke = P.accent; }
        if (isVis) { fill = P.primarySoft; stroke = P.primary; }
        if (isAct) { fill = P.warnSoft; stroke = P.warn; }

        body += `<circle cx="${nd.x}" cy="${nd.y}" r="20" fill="${fill}" stroke="${stroke}" stroke-width="2.6" />`;
        body += `<text x="${nd.x}" y="${nd.y + 5}" text-anchor="middle" font-size="14.5" font-weight="700" fill="${P.text}">${escHtml(nd.label)}</text>`;
      });

      if (step.type === 'graph') {
        extraBox.classList.remove('hidden');
        extraBox.innerHTML = `
          <div><strong>${escHtml(step.auxLabel)}：</strong>[${(step.auxList || []).join(', ') || '空'}]</div>
          <div style="margin-top:4px;"><strong>遍历序列：</strong><span style="color:var(--primary);font-weight:700;">${(step.order || []).join(' → ') || '尚未开始'}</span></div>
        `;
      } else if (step.table) {
        const isDij = step.mode === 'dijkstra';
        const isKru = step.mode === 'kruskal';
        extraBox.classList.remove('hidden');
        extraBox.innerHTML = `
          <table class="mini-data-table">
            <tr><th>顶点</th>${step.table.map(r => `<th>${r.v}</th>`).join('')}</tr>
            <tr><th>${isDij ? '已确定' : '入MST'}</th>${step.table.map(r => `<td class="${r.done ? 'done-cell' : ''}">${r.done ? '✔' : '·'}</td>`).join('')}</tr>
            <tr><th>${isDij ? 'dist[]' : isKru ? '所属集合' : 'lowCost[]'}</th>${step.table.map(r => `<td class="${r.done ? 'done-cell' : ''}">${r.val}</td>`).join('')}</tr>
            <tr><th>${isDij ? '前驱path' : isKru ? 'parent[]' : '父结点'}</th>${step.table.map(r => `<td>${r.prev}</td>`).join('')}</tr>
          </table>
        `;
      }
    }

    svg.innerHTML = defs + body;
  }

  function jumpToAnimation(animLink) {
    if (!animLink || !animLink.id) return;
    animState.cat = 'all';
    document.querySelectorAll('#animCatRow .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
    switchView('animate');
    selectAlgorithm(animLink.id, animLink);
    showToast('已载入本题数据，点「播放」或「下步」直接看过程！');
  }

  // ==================== 模块二：408 刷题与限时模考 ====================
  const practice = {
    cat: 'all',
    diff: 'all',
    mode: 'choice', // choice | self
    useDynamic: true,
    history: [],
    historyAnswers: {}, // histIdx -> { choiceIdx, selfRight }，回看上一题完整保留作答且不重复计分
    histIdx: -1,
    currentQ: null,
    answered: false,
    retryQueue: null, // 错题重刷队列
    inRetryBatch: false,
    exam: null,       // { questions, idx, answers, remainSec, timer }
    lastExamQuestions: []
  };

  function getAllStaticQuestions() {
    return DS_QUESTIONS.STATIC_QUESTIONS.concat(store.customQuestions || []);
  }

  function findQuestionById(id) {
    return getAllStaticQuestions().find(q => q.id === id)
      || store.wrongSnapshots[id]
      || store.favSnapshots[id]
      || null;
  }

  function updatePracticeStats() {
    $('statTotal').textContent = store.totalAnswered;
    $('statRate').textContent = store.totalAnswered ? Math.round((store.totalCorrect / store.totalAnswered) * 100) + '%' : '--';
    $('statStreak').textContent = store.streak;
    $('statBank').textContent = getAllStaticQuestions().length + ' + 无限随机';
    updateBadges();
  }

  function referenceOnly(q) {
    return !!q?.aiGenerated || /^(ai-|var-)/.test(q?.id);
  }

  function getFilteredPool() {
    return getAllStaticQuestions().filter(q => {
      if (practice.cat !== 'all' && q.cat !== practice.cat) return false;
      if (referenceOnly(q)) return false;
      if (practice.diff !== 'all' && q.diff !== practice.diff) return false;
      return true;
    });
  }

  function matchingDynamic() {
    for (let i = 0; i < 32; i++) {
      const q = DS_QUESTIONS.generateDynamicQuestion(practice.cat);
      if (!q || practice.diff === 'all' || practice.diff === q.diff) return q;
    }
    return null;
  }

  function pickNextQuestion() {
    // 错题重刷队列优先
    while (practice.retryQueue && practice.retryQueue.length) {
      const nextId = practice.retryQueue.shift();
      const q = findQuestionById(nextId);
      if (q) return Object.assign({}, q, { _isRetry: true });
    }
    if (practice.inRetryBatch) {
      practice.inRetryBatch = false;
      showToast('🎉 本轮错题已全部重刷完毕，已切回自由刷题！');
    }
    practice.retryQueue = null;

    const pool = getFilteredPool();
    if (practice.useDynamic && (!pool.length || Math.random() < 0.28)) {
      const dq = matchingDynamic();
      if (dq) return dq;
    }
    if (!pool.length) return null;
    const recentIds = practice.history.slice(-8).map(q => q.id);
    const fresh = pool.filter(q => !recentIds.includes(q.id));
    const cand = fresh.length ? fresh : pool;
    return cand[Math.floor(Math.random() * cand.length)];
  }

  function loadNextQuestion() {
    if (practice.exam) {
      if (practice.exam.idx < practice.exam.questions.length - 1) {
        practice.exam.idx++;
        renderCurrentQuestion(practice.exam.questions[practice.exam.idx]);
      } else {
        finishExam();
      }
      return;
    }

    if (practice.histIdx < practice.history.length - 1) {
      practice.histIdx++;
      renderCurrentQuestion(practice.history[practice.histIdx]);
      return;
    }
    const q = pickNextQuestion();
    if (!q) {
      practice.currentQ = null;
      $('questionCard').classList.add('hidden');
      return showToast('当前章节与难度暂无题目，请更换筛选条件');
    }
    practice.history.push(q);
    practice.histIdx = practice.history.length - 1;
    renderCurrentQuestion(q);
  }

  function loadPrevQuestion() {
    if (practice.exam) {
      if (practice.exam.idx > 0) {
        practice.exam.idx--;
        renderCurrentQuestion(practice.exam.questions[practice.exam.idx]);
      }
      return;
    }
    if (practice.histIdx > 0) {
      practice.histIdx--;
      renderCurrentQuestion(practice.history[practice.histIdx]);
    } else {
      showToast('已经是第一题了');
    }
  }

  function catLabel(catId) {
    const c = DS_QUESTIONS.CATEGORIES.find(x => x.id === catId);
    return c ? c.name : catId;
  }

  function renderCurrentQuestion(q) {
    if (practice.exam) {
      q = practice.exam.questions[practice.exam.idx];
      Study.exam.save();
    }
    practice.currentQ = q;
    globalThis.Study?.start(q, 'qStem', !!practice.exam);
    practice.answered = false;

    const inExam = !!practice.exam;
    $('questionCard').classList.remove('hidden');
    $('examResultCard').classList.add('hidden');
    $('btnShowHint').classList.toggle('hidden', inExam);
    if ($('btnVariantTop')) $('btnVariantTop').classList.toggle('hidden', inExam);
    if ($('btnAiLiveNew')) $('btnAiLiveNew').classList.toggle('hidden', inExam);

    if (inExam) {
      $('examProgressText').textContent = `第 ${practice.exam.idx + 1} / ${practice.exam.questions.length} 题`;
      $('btnNextQ').textContent = practice.exam.idx === practice.exam.questions.length - 1 ? '提交交卷 ✔' : '下一题 ▶';
    } else {
      $('btnNextQ').textContent = '下一题 ▶';
    }

    $('qCatTag').textContent = catLabel(q.cat);
    $('qSubTag').textContent = q.sub || '考点';
    $('qDiffTag').textContent = q.diff || '基础';
    $('qDynTag').classList.toggle('hidden', !q.dynamic || !!q.isVariant);
    if ($('qVariantTag')) $('qVariantTag').classList.toggle('hidden', !q.isVariant);
    if ($('qOnlineTag')) $('qOnlineTag').classList.toggle('hidden', !(q.isOnline || /^(ai-|rem-|batch-|custom-)/.test(String(q.id || ''))));
    $('qRetryTag').classList.toggle('hidden', !q._isRetry);

    if (window.Study) Study.rich($('qStem'), (referenceOnly(q) ? '【AI 参考题 · 不计分】' : '') + q.stem);
    else $('qStem').innerHTML = formatRichText(q.stem);
    $('qHintBox').classList.add('hidden');
    $('qHintBox').textContent = '思路提示：' + (q.hint || '先画草图推演过程再核对选项。');
    $('qExplainBox').classList.add('hidden');
    $('qAiAnswerBox').classList.add('hidden');

    updateQuestionActionBtns();

    const optWrap = $('qOptions');
    const selfBox = $('qSelfBox');
    const keys = ['A', 'B', 'C', 'D'];
    const savedHist = !inExam ? practice.historyAnswers[practice.histIdx] : null;

    if (inExam || savedHist?.choiceIdx != null || (practice.mode === 'choice' && savedHist?.selfRight == null)) {
      optWrap.classList.remove('hidden');
      selfBox.classList.add('hidden');
      const prevPick = inExam ? practice.exam.answers[practice.exam.idx] : null;
      optWrap.innerHTML = q.options.map((opt, idx) => `
        <button class="opt-btn" data-idx="${idx}">
          <span class="opt-key">${keys[idx]}</span>
          <span>${formatRichText(opt)}</span>
        </button>
      `).join('');
      if (inExam && prevPick != null) {
        const pickedBtn = optWrap.querySelector(`.opt-btn[data-idx="${prevPick}"]`);
        if (pickedBtn) {
          pickedBtn.style.borderColor = 'var(--accent)';
          pickedBtn.style.background = 'var(--accent-soft)';
        }
      } else if (!inExam && savedHist && savedHist.choiceIdx != null) {
        // 回看已答历史题：还原高亮与解析，禁止重复计分
        practice.answered = true;
        const isRight = savedHist.choiceIdx === q.answer;
        optWrap.querySelectorAll('.opt-btn').forEach(b => {
          const bi = Number(b.dataset.idx);
          b.disabled = true;
          if (bi === q.answer) b.classList.add('correct');
          else if (bi === savedHist.choiceIdx && !isRight) b.classList.add('wrong');
        });
        showExplanation(q, isRight ? '✔ 已作答：正确' : '✘ 已作答：有误');
      }
    } else {
      optWrap.classList.add('hidden');
      selfBox.classList.remove('hidden');
      if (savedHist && savedHist.selfRight != null) {
        practice.answered = true;
        $('btnRevealSelf').classList.add('hidden');
        $('selfJudgeBtns').classList.add('hidden');
        showExplanation(q, savedHist.selfRight ? '✔ 已自评：算对了' : '✘ 已自评：算错了');
      } else {
        $('btnRevealSelf').classList.remove('hidden');
        $('selfJudgeBtns').classList.add('hidden');
      }
    }
  }

  function updateQuestionActionBtns() {
    const q = practice.currentQ;
    if (!q) return;
    const isWrong = store.wrongIds.includes(q.id);
    const isFav = store.favIds.includes(q.id);
    const bw = $('btnToggleWrong');
    const bf = $('btnToggleFav');
    bw.textContent = isWrong ? '✓ 已在错题本' : '+ 错题本';
    bw.classList.toggle('active', isWrong);
    bf.textContent = isFav ? '★ 已收藏' : '☆ 收藏';
    bf.classList.toggle('active', isFav);
  }

  function dueIds() {
    const plans = store.reviews || {};
    const due = id => plans[id]?.due || 0;
    return store.wrongIds.filter(id => due(id) <= Date.now() && findQuestionById(id))
      .sort((a, b) => due(a) - due(b));
  }

  function updateDueCount() {
    const btn = $('btnDue');
    if (!btn) return;
    const count = dueIds().length;
    btn.textContent = '复习到期错题（' + count + '）';
    btn.disabled = !count;
  }

  function planReview(id, correct) {
    const plans = store.reviews ||= {};
    const gaps = [10, 1440, 4320, 10080, 21600, 43200];
    const level = correct ? Math.min((plans[id]?.level || 0) + 1, gaps.length - 1) : 0;
    const at = Date.now();
    plans[id] = { level, at, due: at + gaps[level] * 60000 };
  }

  function recordOutcome(q, isCorrect, exam = false) {
    const practiceLog = !exam && globalThis.Study;
    if (practiceLog && q) practiceLog.record(q, isCorrect);
    const guessed = practiceLog && ['纯猜','提示','犹豫'].includes(practiceLog.confidence);
    store.streakAt = Date.now();
    if (!isCorrect || guessed || store.wrongIds.includes(q.id)) planReview(q.id, isCorrect && !guessed);
    (store.wrongUpdated ||= {})[q.id] = Date.now();
    store.totalAnswered++;
    if (!store.wrongRightStreak) store.wrongRightStreak = {};
    if (isCorrect) {
      store.totalCorrect++;
      store.streak++;
      if (guessed) addWrongQuestion(q, true);
      const wIdx = store.wrongIds.indexOf(q.id);
      if (wIdx >= 0) {
        const stamps = store.lastIndependent ||= {};
        if (guessed || ['提示','犹豫'].includes(practiceLog?.confidence)) {
          store.wrongRightStreak[q.id] = 0;
          delete stamps[q.id];
        } else if (!stamps[q.id]) {
          stamps[q.id] = Date.now();
          store.wrongRightStreak[q.id] = 1;
          showToast('已独立答对，至少 24 小时后再复测');
        } else if (Date.now() - stamps[q.id] >= 86400000) {
          store.wrongIds.splice(wIdx, 1);
          delete stamps[q.id];
          delete store.wrongRightStreak[q.id];
          showToast('跨天复测通过，已移出错题本');
        }
      }
    } else {
      if (store.lastIndependent) delete store.lastIndependent[q.id];
      store.streak = 0;
      store.wrongRightStreak[q.id] = 0;
      addWrongQuestion(q, true);
    }
    if (store.catStats[q.cat]) {
      store.catStats[q.cat].total++;
      if (isCorrect) store.catStats[q.cat].correct++;
    }
    saveStore();
    updatePracticeStats();
  }

  function resetWrongProgress(id) {
    delete store.wrongRightStreak[id];
    if (store.lastIndependent) delete store.lastIndependent[id];
    (store.wrongUpdated ||= {})[id] = Date.now();
    (store.reviews ||= {})[id] = { at: Date.now(), due: 0, level: 0 };
  }

  function addWrongQuestion(q, silent) {
    if (!store.wrongIds.includes(q.id)) {
      store.wrongIds.unshift(q.id);
      if (q.dynamic) store.wrongSnapshots[q.id] = q;
      saveStore();
      updateBadges();
      updateQuestionActionBtns();
      if (!silent) showToast('已加入错题本');
    }
  }

  function showExplanation(q, verdictText) {
    const keys = ['A', 'B', 'C', 'D'];
    $('qExplainBox').classList.remove('hidden');
    $('qExplainHead').textContent = referenceOnly(q) ? 'AI 参考答案 ' + keys[q.answer] + ' · 未经核验，不计分、不自动收错题' : verdictText
      ? `${verdictText}（正确答案：${keys[q.answer]}）`
      : `参考答案：${keys[q.answer]} — ${q.options[q.answer]}`;
    if (window.Study) Study.rich($('qExplainBody'), q.explanation || '暂无解析');
    else $('qExplainBody').innerHTML = formatRichText(q.explanation || '暂无解析');
    if (q.pitfall) {
      $('qPitfallBox').classList.remove('hidden');
      $('qPitfallBox').textContent = '易错提醒：' + q.pitfall;
    } else {
      $('qPitfallBox').classList.add('hidden');
    }

    const jumpBtn = $('btnJumpAnim');
    if (q.animLink && q.animLink.id) {
      jumpBtn.classList.remove('hidden');
      jumpBtn.onclick = () => jumpToAnimation(q.animLink);
    } else {
      jumpBtn.classList.add('hidden');
    }

    const aiBtn = $('btnAiExplain');
    aiBtn.classList.toggle('hidden', !(store.aiCfg && store.aiCfg.baseUrl && store.aiCfg.apiKey));
  }

  function handleOptionClick(idx) {
    const q = practice.currentQ;
    if (!Number.isInteger(idx) || idx < 0 || idx >= (q?.options?.length || 0)) return;

    // 限时模考模式：仅记录选择，交卷统一评分
    if (practice.exam) {
      if (!Study.exam.canAnswer()) return;
      practice.exam.answers[practice.exam.idx] = idx;
      Study.exam.save();
      document.querySelectorAll('#qOptions .opt-btn').forEach(b => {
        b.style.borderColor = Number(b.dataset.idx) === idx ? 'var(--accent)' : '';
        b.style.background = Number(b.dataset.idx) === idx ? 'var(--accent-soft)' : '';
      });
      return;
    }

    if (practice.answered) return;
    practice.answered = true;
    practice.historyAnswers[practice.histIdx] = { choiceIdx: idx };
    const isRight = idx === q.answer;
    document.querySelectorAll('#qOptions .opt-btn').forEach(b => {
      const bi = Number(b.dataset.idx);
      b.disabled = true;
      if (bi === q.answer) b.classList.add('correct');
      else if (bi === idx && !isRight) b.classList.add('wrong');
    });
    if (!referenceOnly(q)) recordOutcome(q, isRight);
    showExplanation(q, isRight ? '✔ 回答正确！' : '✘ 回答有误，已自动收入错题本');
  }

  // 限时模考
  function startExam() {
    if (practice.exam) return;
    const all = getAllStaticQuestions().filter(q => !referenceOnly(q) && Number.isInteger(q.answer) && validAiChoice(q));
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = all[i]; all[i] = all[j]; all[j] = t;
    }
    const qs = all.slice(0, Math.min(8, all.length));
    // 补 2 道动态题凑足 10 题
    const d1 = DS_QUESTIONS.generateDynamicQuestion('all');
    const d2 = DS_QUESTIONS.generateDynamicQuestion('sort');
    if (d1) qs.push(d1);
    if (d2) qs.push(d2);

    practice.exam = {
      questions: qs,
      idx: 0,
      answers: new Array(qs.length).fill(null),
      remainSec: 15 * 60
    };

    resumePaper();
    showToast('10 题限时模考已开始，加油！');
  }

  function resumePaper(deadline) {
    $('examBanner').classList.remove('hidden');
    $('practiceFilterCard').classList.add('hidden');
    renderCurrentQuestion(practice.exam.questions[practice.exam.idx]);
    Study.exam.run(practice.exam, practice.exam.remainSec, finishExam, deadline);
  }

  function finishExam() {
    if (!practice.exam) return;
    Study.exam.stop();
    const { questions, answers } = practice.exam;
    practice.lastExamQuestions = questions.slice();
    let rightCnt = 0;
    const keys = ['A', 'B', 'C', 'D'];

    const rows = questions.map((q, i) => {
      const userAns = answers[i];
      const ok = userAns === q.answer;
      if (ok) rightCnt++;
      if (userAns != null) recordOutcome(q, ok, true);
      return `
        <div class="review-item">
          <div class="review-item-stem">${i + 1}. ${formatRichText(q.stem)}</div>
          <div style="font-size:12.5px;color:${ok ? 'var(--success)' : 'var(--danger)'};font-weight:700;">
            ${ok ? '✔ 正确' : userAns == null ? '未作答 ｜ 正确答案：' + keys[q.answer] : `✘ 你的选择：${userAns == null ? '未答' : keys[userAns]} ｜ 正确答案：${keys[q.answer]}（已入错题本）`}
          </div>
          <div style="font-size:12.5px;color:var(--muted);">${formatRichText(q.explanation)}</div>
          ${q.animLink ? `<div><button class="mini-btn active" data-exam-anim="${i}">🎬 查看同类动画</button></div>` : ''}
        </div>`;
    });

    const score = Math.round((rightCnt / questions.length) * 100);
    practice.exam = null;
    $('examBanner').classList.add('hidden');
    $('practiceFilterCard').classList.remove('hidden');
    $('questionCard').classList.add('hidden');
    $('examResultCard').classList.remove('hidden');
    $('examScoreSummary').innerHTML = `
      <div style="font-size:26px;font-weight:800;color:var(--primary);margin:8px 0;">${score} 分（答对 ${rightCnt} / ${questions.length} 题）</div>
      <p class="muted-text" style="margin-bottom:12px;">做错的题目已经自动收进「错题统计」里了。</p>
    `;
    $('examReviewList').innerHTML = rows.join('');
  }

  // ==================== 模块三：章节掌握度与错题本 ====================
  let reviewTab = 'wrong';

  function renderReviewView() {
    updateDueCount();
    // 章节掌握度
    const cats = DS_QUESTIONS.CATEGORIES.filter(c => c.id !== 'all');
    $('masteryList').innerHTML = cats.map(c => {
      const st = store.catStats[c.id] || { total: 0, correct: 0 };
      const pct = st.total ? Math.round((st.correct / st.total) * 100) : 0;
      const isWeak = st.total > 0 && pct < 70;
      return `
        <div class="mastery-row">
          <strong>${escHtml(c.name)}</strong>
          <div class="mastery-bar-bg"><div class="mastery-bar-fill ${isWeak ? 'weak' : ''}" style="width:${pct}%"></div></div>
          <span>${st.total ? `${pct}% (${st.correct}/${st.total})` : '未作答'}</span>
          <button class="mini-btn btn-weak-go" data-go-cat="${c.id}">去刷这章</button>
        </div>
      `;
    }).join('');

    $('wrongCountText').textContent = store.wrongIds.length;
    $('favCountText').textContent = store.favIds.length;

    const ids = reviewTab === 'wrong' ? store.wrongIds : store.favIds;
    const listWrap = $('reviewList');
    if (!ids.length) {
      listWrap.innerHTML = `<p class="muted-text" style="padding:14px 0;">${reviewTab === 'wrong' ? '目前没有错题，保持得不错！' : '收藏夹还是空的，遇到好题可以点「☆ 收藏」。'}</p>`;
      return;
    }

    const keys = ['A', 'B', 'C', 'D'];
    listWrap.innerHTML = ids.map(id => {
      const q = findQuestionById(id);
      if (!q) return '';
      return `
        <div class="review-item">
          <div class="q-tags">
            <span class="tag tag-primary">${escHtml(catLabel(q.cat))}</span>
            <span class="tag tag-soft">${escHtml(q.sub || '')}</span>
            ${reviewTab === 'wrong' ? `<span class="grad-pill">独立答对 ${store.lastIndependent?.[q.id] ? 1 : 0}/2 · 跨天复测</span>` : ''}
          </div>
          <div class="review-item-stem">${formatRichText(q.stem)}</div>
          <div style="font-size:12.5px;color:var(--success);font-weight:700;">答案：${keys[q.answer]}. ${formatRichText(q.options[q.answer])}</div>
          <div style="font-size:12.5px;color:var(--muted);">${formatRichText(q.explanation)}</div>
          <div class="review-item-foot">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="mini-btn btn-variant-chip" data-variant-qid="${escHtml(q.id)}">🔄 举一反三</button>
              ${q.animLink ? `<button class="mini-btn active" data-anim-qid="${escHtml(q.id)}">🎬 看动画</button>` : ''}
            </div>
            <button class="mini-btn" data-remove-id="${escHtml(q.id)}">移出${reviewTab === 'wrong' ? '错题本' : '收藏'}</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function exportReviewMarkdown() {
    const ids = reviewTab === 'wrong' ? store.wrongIds : store.favIds;
    if (!ids.length) { showToast('当前列表为空，无需导出'); return; }
    const keys = ['A', 'B', 'C', 'D'];
    const lines = [`# 数据结构与算法 · ${reviewTab === 'wrong' ? '错题复习本' : '精选收藏夹'}\n`];
    ids.forEach((id, i) => {
      const q = findQuestionById(id);
      if (!q) return;
      lines.push(`## ${i + 1}. [${catLabel(q.cat)} · ${q.sub}]`);
      lines.push(q.stem + '\n');
      q.options.forEach((o, k) => lines.push(`- ${keys[k]}. ${o}`));
      lines.push(`\n**正确答案**：${keys[q.answer]}\n`);
      lines.push(`**解析**：${q.explanation}\n`);
      if (q.pitfall) lines.push(`> 易错提醒：${q.pitfall}\n`);
    });
    downloadFile(lines.join('\n'), `数据结构_${reviewTab === 'wrong' ? '错题本' : '收藏夹'}.md`, 'text/markdown;charset=utf-8');
    showToast('已导出 Markdown 复习笔记！');
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([mime.startsWith('text/') ? '\uFEFF' : '', content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ==================== 模块四：代码模板与排序速查 ====================
  function renderTemplatesView() {
    $('tplCodeList').innerHTML = DS_TEMPLATES.CODE_TEMPLATES.map(t => `
      <article class="tpl-card" data-tpl="${t.id}">
        <div class="tpl-head">
          <div>
            <span class="tag tag-primary">${escHtml(t.cat)}</span>
            <h4 style="margin:6px 0 2px;font-size:15.5px;">${escHtml(t.title)}</h4>
            <div class="muted-text">${escHtml(t.complexity)}</div>
          </div>
          <div class="seg-bar tpl-mobile-switch">
            <button class="seg-btn active" data-pane="stl">C++ STL 实战</button>
            <button class="seg-btn" data-pane="exam">408 手写规范</button>
          </div>
        </div>
        <div class="tpl-cols">
          <div class="tpl-pane" data-role="stl">
            <div class="tpl-pane-head">
              <span>⚡ 刷题实战版 (C++ STL)</span>
              <button class="mini-btn" data-copy-tpl="${t.id}:stl">复制</button>
            </div>
            <pre><code>${escHtml(t.stlCode)}</code></pre>
          </div>
          <div class="tpl-pane mob-hidden" data-role="exam">
            <div class="tpl-pane-head">
              <span>📝 408 / 考试手写版</span>
              <button class="mini-btn" data-copy-tpl="${t.id}:exam">复制</button>
            </div>
            <pre><code>${escHtml(t.examCode)}</code></pre>
          </div>
        </div>
        <div class="exam-tip-box" style="margin-top:10px;">备考贴士：${escHtml(t.tip)}</div>
      </article>
    `).join('');

    $('sortCheatTable').innerHTML = `
      <thead>
        <tr>
          <th>排序算法</th><th>最好时间</th><th>平均时间</th><th>最坏时间</th><th>空间</th><th>稳定性</th><th>408 核心特征</th>
        </tr>
      </thead>
      <tbody>
        ${DS_TEMPLATES.SORT_CHEATSHEET.map(r => `
          <tr>
            <td><strong>${escHtml(r.name)}</strong></td>
            <td>${escHtml(r.best)}</td>
            <td>${escHtml(r.avg)}</td>
            <td>${escHtml(r.worst)}</td>
            <td>${escHtml(r.space)}</td>
            <td class="${r.stable === '稳定' ? 'stable-yes' : 'stable-no'}">${escHtml(r.stable)}</td>
            <td>${escHtml(r.note)}</td>
          </tr>
        `).join('')}
      </tbody>
    `;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('代码已复制到剪贴板')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('代码已复制到剪贴板'); } catch (e) { showToast('请长按代码手动复制'); }
    ta.remove();
  }

  // ==================== AI 统一调用引擎（原生支持 Google Gemini + OpenAI 兼容） ====================
  function rankGeminiModel(name) {
    const n = name.toLowerCase();
    let score = 0;
    if (n.includes('flash-lite')) score += 400;
    else if (n.includes('flash')) score += 380;
    else if (n.includes('pro')) score += 150;
    else score += 100;
    if (!/preview|exp|latest|thinking/.test(n)) score += 60;
    if (/exp|latest/.test(n)) score -= 50;
    const ver = n.match(/gemini-(\d+)(?:\.(\d+))?/);
    if (ver) score += Number(ver[1]) * 10 + Number(ver[2] || 0);
    return score;
  }

  async function listGeminiCandidates(apiKey) {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      throw new Error(`无法获取模型列表 (HTTP ${resp.status})：${txt.slice(0, 100)}`);
    }
    const data = await resp.json();
    const list = (data.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => (m.name || '').replace(/^models\//, ''))
      .filter(name => name.startsWith('gemini-') && !/image|tts|audio|embedding|aqa|vision|robotics|veo|imagen|nano|gemma/i.test(name));
    return Array.from(new Set(list)).sort((a, b) => rankGeminiModel(b) - rankGeminiModel(a));
  }

  async function invokeGeminiNative(apiKey, model, messages, isProbe) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const sysMsg = (messages.find(m => m.role === 'system') || {}).content || '';
    const userText = messages.filter(m => m.role !== 'system').map(m => m.content).join('\n\n');
    const body = { contents: [{ role: 'user', parts: [{ text: userText }] }], generationConfig: { temperature: 0.45 } };
    if (sysMsg) body.systemInstruction = { parts: [{ text: sysMsg }] };
    const resp = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!resp.ok) {
      const raw = await resp.text().catch(() => '');
      const err = new Error(`HTTP ${resp.status}`);
      err.status = resp.status;
      err.raw = raw;
      throw err;
    }
    const data = await resp.json();
    if (isProbe) {
      if (Array.isArray(data.candidates) && data.candidates.length > 0) return 'OK';
      throw new Error('探测响应异常');
    }
    const text = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts || [])
      .map(p => p.text || '').join('');
    if (!text) throw new Error('模型返回内容为空');
    return text;
  }

  async function findWorkingGeminiModel(apiKey, preferredModel, onProgress, skipModel) {
    const candidates = await listGeminiCandidates(apiKey);
    if (!candidates.length) throw new Error('该 API Key 下未查到可用 Gemini 文本模型');
    const ordered = [];
    if (preferredModel && preferredModel !== skipModel && candidates.includes(preferredModel)) ordered.push(preferredModel);
    candidates.forEach(c => { if (c !== skipModel && !ordered.includes(c)) ordered.push(c); });
    const maxTry = Math.min(ordered.length, 8);
    for (let i = 0; i < maxTry; i++) {
      const m = ordered[i];
      if (onProgress) onProgress(`正在实测 (${i + 1}/${maxTry})：${m} ...`);
      try {
        await invokeGeminiNative(apiKey, m, [{ role: 'user', content: 'Reply OK' }], true);
        return m;
      } catch (e) {
        if (e.status === 400 || e.status === 401 || e.status === 403) {
          throw new Error(`API Key 或节点地区被拒绝 (HTTP ${e.status})，请检查密钥与代理节点。`);
        }
      }
    }
    throw new Error('已探测多个 Gemini 模型均不可用（可能配额受限或地区限制）');
  }

  async function callUnifiedAI(messages) {
    const baseUrl = (store.aiCfg.baseUrl || 'https://generativelanguage.googleapis.com/v1beta').trim();
    let model = (store.aiCfg.model || 'gemini-2.5-flash').trim();
    const apiKey = (store.aiCfg.apiKey || '').trim();
    if (!apiKey) throw new Error('尚未填入 API Key');

    const isGoogle = baseUrl.includes('generativelanguage.googleapis.com') || apiKey.startsWith('AIza');
    if (isGoogle) {
      try {
        return await invokeGeminiNative(apiKey, model, messages, false);
      } catch (e) {
        if (e.status === 503 || e.status === 500 || e.status === 502 || e.status === 504) {
          await new Promise(r => setTimeout(r, 1200));
          try { return await invokeGeminiNative(apiKey, model, messages, false); } catch (_) {
            const backup = await findWorkingGeminiModel(apiKey, null, null, model);
            return await invokeGeminiNative(apiKey, backup, messages, false);
          }
        }
        if (e.status === 404 || e.status === 429) {
          const working = await findWorkingGeminiModel(apiKey, null, null, model);
          store.aiCfg.model = working;
          saveStore();
          if ($('aiModel')) $('aiModel').value = working;
          return await invokeGeminiNative(apiKey, working, messages, false);
        }
        throw new Error(`Gemini 调用失败 (HTTP ${e.status || '网络错误'})：${(e.raw || e.message || '').slice(0, 100)}`);
      }
    }

    const url = baseUrl.replace(/\/+$/, '') + '/chat/completions';
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
      body: JSON.stringify({ model, messages })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!reply) throw new Error('接口未返回有效文本');
    return reply;
  }

  async function requestAiExplain() {
    const q = practice.currentQ;
    if (!q || !store.aiCfg.apiKey) return;
    const box = $('qAiAnswerBox');
    box.classList.remove('hidden');
    box.textContent = '正在请求 AI 助教拆解本题...';
    try {
      const reply = await callUnifiedAI([
        { role: 'system', content: '你是耐心的考研 408 数据结构助教，请用通俗直观的语言分步讲解题目，并提醒一个初学者最容易掉进的坑。' },
        { role: 'user', content: `题目：${q.stem}\n选项：${q.options.join(' | ')}\n标准解析：${q.explanation}` }
      ]);
      Study.rich(box, reply);
    } catch (e) {
      box.textContent = '请求失败：' + e.message;
    }
  }

  function validAiChoice(item) {
    if (!Array.isArray(item?.options) || item.options.length !== 4 || !/^[0-3]$/.test(String(item.answer))) return false;
    const keys = item.options.map(t => String(t ?? '').replace(/^[A-D][.、:：]\s*/, '').trim());
    return keys.every(Boolean) && new Set(keys).size === 4;
  }

  async function generateAiWeakQuestions() {
    if (!(store.aiCfg && store.aiCfg.apiKey)) {
      showToast('请先到「题库设置」页填入你的 Google Gemini（或兼容接口）API Key');
      switchView('settings');
      return;
    }
    const cats = ['linear', 'stack', 'tree', 'sort', 'graph'];
    let weakCat = practice.cat !== 'all' ? practice.cat : 'tree';
    let minRate = 2;
    cats.forEach(c => {
      const s = store.catStats[c];
      if (s && s.total > 0) {
        const r = s.correct / s.total;
        if (r < minRate) { minRate = r; weakCat = c; }
      }
    });
    const recentWrongSubs = store.wrongIds.slice(0, 4)
      .map(id => findQuestionById(id))
      .filter(Boolean)
      .map(q => q.sub)
      .filter(Boolean);
    const wrongHint = recentWrongSubs.length ? `，重点针对用户近期易错考点：${Array.from(new Set(recentWrongSubs)).join('、')}` : '';

    const btn = $('btnAiGenWeak');
    btn.disabled = true;
    btn.textContent = 'AI 出题中...';
    try {
      const raw = await callUnifiedAI([
        { role: 'system', content: '你是考研408数据结构命题专家。只输出纯JSON数组（不要Markdown代码块），包含2道单项选择题，格式：[{"sub":"考点","diff":"提高","stem":"题干","options":["选项1","选项2","选项3","选项4"],"answer":0,"hint":"提示","explanation":"详细解析","pitfall":"易错点"}]。选项不要带A./B.前缀。' },
        { role: 'user', content: `请围绕【${catLabel(weakCat)}】生成 2 道高质量 408 风格新题${wrongHint}，确保答案精确无误。` }
      ]);
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      const arr = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
      let added = 0;
      arr.forEach(item => {
        if (item && item.stem && validAiChoice(item)) {
          const origAns = Number.isInteger(Number(item.answer)) && Number(item.answer) >= 0 && Number(item.answer) <= 3 ? Number(item.answer) : 0;
          // 随机打乱 4 个选项顺序并重算 answer，防止 AI 总是把正确答案放 A
          const pairs = item.options.map((text, idx) => ({
            text: String(text ?? '').replace(/^[A-D][.、:：]\s*/, '').trim(),
            isAns: idx === origAns
          }));
          for (let i = pairs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
          }
          store.customQuestions.unshift({
            id: 'ai-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            cat: weakCat,
            sub: item.sub || 'AI 针对加题',
            diff: item.diff || '提高',
            stem: String(item.stem).trim(),
            options: pairs.map(p => p.text),
            answer: Math.max(0, pairs.findIndex(p => p.isAns)),
            hint: item.hint || '',
            explanation: item.explanation || '',
            pitfall: item.pitfall || ''
          });
          added++;
        }
      });
      if (added > 0) {
        saveStore();
        updatePracticeStats();
        practice.history.push(store.customQuestions[0]);
        practice.histIdx = practice.history.length - 1;
        renderCurrentQuestion(store.customQuestions[0]);
        showToast(`AI 已针对【${catLabel(weakCat)}】新出 ${added} 道题并入库！`);
      } else {
        showToast('AI 返回格式未识别，请重试');
      }
    } catch (e) {
      showToast('AI 出题失败：' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '🤖 AI 按错题加新题';
    }
  }

  // ==================== 举一反三：同考点变式出题（AI 实时命制 + 12类离线参数变式 + 同考点题库三保险） ====================
  function pickOfflineVariantQuestion(baseQ) {
    if (!baseQ) return null;
    // 1. 优先走精确匹配的本地参数化变式出题器（每次数据全新且带精确解析与动画跳转）
    if (DS_QUESTIONS.generateVariantForQuestion) {
      const dynVar = DS_QUESTIONS.generateVariantForQuestion(baseQ);
      if (dynVar) return dynVar;
    }
    // 2. 退而在 85+ 静态/自定义题库中寻找相同子考点（或同章同难度）的不同题目
    const cleanSub = String(baseQ.sub || '').replace(/（.*?）|\(.*?\)/g, '').trim();
    const all = getAllStaticQuestions().filter(item => !referenceOnly(item) && item.id !== baseQ.id);
    const recentIds = new Set(practice.history.slice(-6).map(h => h.id));
    let matches = all.filter(item => String(item.sub || '').includes(cleanSub) && cleanSub.length >= 2);
    if (!matches.length) {
      matches = all.filter(item => item.cat === baseQ.cat && item.diff === baseQ.diff);
    }
    if (!matches.length) {
      matches = all.filter(item => item.cat === baseQ.cat);
    }
    if (!matches.length) return null;
    const fresh = matches.filter(item => !recentIds.has(item.id));
    const pool = fresh.length ? fresh : matches;
    const picked = Object.assign({}, pool[Math.floor(Math.random() * pool.length)], { isVariant: true });
    return picked;
  }

  function inferAnimLinkFromQuestion(baseQ) {
    if (baseQ && baseQ.animLink) return baseQ.animLink;
    const s = String((baseQ && baseQ.sub) || '') + ' ' + String((baseQ && baseQ.stem) || '');
    if (/单链表|头插/.test(s)) return { id: 'linked-list', subMode: 'insert', input: '10, 20, 30, 40', extra1: '25', extra2: '3' };
    if (/顺序表/.test(s)) return { id: 'seq-list', subMode: 'insert', input: '12, 25, 38, 50, 64', extra1: '30', extra2: '3' };
    if (/KMP|next/i.test(s)) return { id: 'kmp', subMode: 'next', input: 'ABAABCAC' };
    if (/AVL|平衡因子|旋转/i.test(s)) return { id: 'avl', input: '30, 10, 20' };
    if (/BST|二叉搜索|二叉排序/i.test(s)) return { id: 'bst', subMode: 'build', input: '50, 30, 70, 20, 40, 60, 80, 35' };
    if (/堆/.test(s)) return { id: 'heap', input: '15, 28, 10, 45, 32, 50, 18' };
    if (/哈夫曼|WPL/i.test(s)) return { id: 'huffman', input: '2, 3, 5, 7, 11' };
    if (/快排|快速排序/.test(s)) return { id: 'sorting', subMode: 'quick', input: '49, 38, 65, 97, 76, 13, 27, 49' };
    if (/二分|折半/.test(s)) return { id: 'binary-search', input: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', extra1: '35' };
    if (/Kruskal|并查集/i.test(s)) return { id: 'kruskal', subMode: 'kruskal', input: 'network6' };
    if (/Dijkstra/i.test(s)) return { id: 'graph-algo', subMode: 'dijkstra', input: 'classic5', extra1: '0' };
    if (/Prim/i.test(s)) return { id: 'graph-algo', subMode: 'prim', input: 'classic5', extra1: '0' };
    return null;
  }

  async function triggerVariantQuestion(sourceQ) {
    const baseQ = sourceQ || practice.currentQ;
    if (!baseQ) return;
    if (currentView !== 'practice') switchView('practice');

    const hasAi = navigator.onLine && store.aiCfg && store.aiCfg.apiKey && store.aiCfg.apiKey.trim().length > 0;
    if (!hasAi) {
      const offlineQ = pickOfflineVariantQuestion(baseQ);
      if (offlineQ) {
        practice.history.push(offlineQ);
        practice.histIdx = practice.history.length - 1;
        renderCurrentQuestion(Study.variant(offlineQ, baseQ));
        showToast(`🔄 已为你生成【${baseQ.sub || '同考点'}】举一反三变式题！`);
      } else {
        showToast('未找到更多同考点题');
      }
      return;
    }

    const topBtn = $('btnVariantTop');
    const expBtn = $('btnVariantExplain');
    if (topBtn) { topBtn.disabled = true; topBtn.textContent = '生成变式中...'; }
    if (expBtn) { expBtn.disabled = true; expBtn.textContent = '🔄 正在为你现出同考点变式...'; }

    try {
      const cleanSub = String(baseQ.sub || '核心考点').replace(/（同考点变式）|（举一反三）/g, '').trim();
      const raw = await callUnifiedAI([
        {
          role: 'system',
          content: '你是考研408数据结构命题专家。请针对给定原题，命制1道【考点完全相同、核心解法一致、但更换具体数据/序列/设问角度】的举一反三变式单选题，绝不照抄原题！严格只输出纯JSON对象（不要Markdown代码块），格式：{"sub":"考点","diff":"基础或提高","stem":"完整题干（代码或序列用反引号包裹）","options":["选项1","选项2","选项3","选项4"],"answer":0,"hint":"一句切入提示","explanation":"严谨分步解析与验算","pitfall":"一句易错提醒"}。选项不要带A./B.前缀。'
        },
        {
          role: 'user',
          content: `原题章节：${catLabel(baseQ.cat)}\n原题考点：${cleanSub}\n原题难度：${baseQ.diff || '基础'}\n原题题干：${baseQ.stem}\n原题正确项：${baseQ.options[baseQ.answer]}\n原题解析：${baseQ.explanation}\n\n请生成1道高质量同考点举一反三变式题，确保答案经过严密验算无误！`
        }
      ]);
      const objMatch = raw.match(/\{[\s\S]*\}/);
      const item = JSON.parse(objMatch ? objMatch[0] : raw);
      if (!item || !item.stem || !validAiChoice(item)) {
        throw new Error('返回格式不完整');
      }
      const origAns = Number.isInteger(Number(item.answer)) && Number(item.answer) >= 0 && Number(item.answer) <= 3 ? Number(item.answer) : 0;
      const pairs = item.options.map((text, idx) => ({
        text: String(text ?? '').replace(/^[A-D][.、:：]\s*/, '').trim(),
        isAns: idx === origAns
      }));
      for (let i = pairs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
      }
      const newQ = {
        id: 'var-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        cat: baseQ.cat,
        sub: cleanSub,
        diff: item.diff || baseQ.diff || '提高',
        stem: String(item.stem).trim(),
        options: pairs.map(p => p.text),
        answer: Math.max(0, pairs.findIndex(p => p.isAns)),
        hint: item.hint || baseQ.hint || '',
        explanation: item.explanation || '',
        pitfall: item.pitfall || baseQ.pitfall || '',
        isVariant: true,
        aiGenerated: true,
        animLink: null
      };
      store.customQuestions.unshift(newQ);
      saveStore();
      updatePracticeStats();
      practice.history.push(newQ);
      practice.histIdx = practice.history.length - 1;
      renderCurrentQuestion(Study.variant(newQ, baseQ));
      showToast(`🔄 AI 已针对【${cleanSub}】现出一道举一反三新题并入库！`);
    } catch (e) {
      const fallbackQ = pickOfflineVariantQuestion(baseQ);
      if (fallbackQ) {
        practice.history.push(fallbackQ);
        practice.histIdx = practice.history.length - 1;
        renderCurrentQuestion(Study.variant(fallbackQ, baseQ));
        showToast('AI 暂忙，已自动用本地引擎生成同考点变式题！');
      } else {
        showToast('变式生成失败：' + e.message);
      }
    } finally {
      if (topBtn) { topBtn.disabled = false; topBtn.textContent = '🔄 举一反三'; }
      if (expBtn) { expBtn.disabled = false; expBtn.textContent = '🔄 举一反三（再练一道同考点变式）'; }
    }
  }

  // ==================== 实时接入新题引擎（AI一句话出题 + 批量JSON秒入库 + 在线URL同步） ====================
  const VALID_CATS = ['linear', 'stack', 'tree', 'sort', 'graph'];

  function sanitizeAndIngestQuestions(rawData, fallbackCat, opts) {
    const { preserveOrder = false, skipSync = false, markOnline = true } = opts || {};
    let list = rawData;
    if (rawData && !Array.isArray(rawData) && Array.isArray(rawData.questions)) {
      list = rawData.questions;
    } else if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
      list = [rawData];
    }
    if (!Array.isArray(list)) throw new Error('JSON 必须是题目数组 [...] 或单题对象 {...}');

    const existingAll = getAllStaticQuestions();
    const seenIds = new Set(existingAll.map(q => q.id));
    const seenStems = new Set(existingAll.map(q => String(q.stem || '').trim()));
    const added = [];

    list.forEach((item, idx) => {
      const stem = String((item && (item.stem || item.prompt)) || '').trim();
      const rawOpts = item && Array.isArray(item.options) ? item.options : null;
      if (!stem || !rawOpts || rawOpts.length !== 4) return;
      const itemId = item.id ? String(item.id).trim() : ('batch-' + Date.now() + '-' + idx + '-' + Math.floor(Math.random() * 900));
      if (seenIds.has(itemId) || seenStems.has(stem)) return;

      const rawAnswer = item.answer ?? item.correctIndex;
      if (!/^[0-3]$/.test(String(rawAnswer))) return;
      const origAns = Number(rawAnswer);
      const keys = rawOpts.map(t => String(t ?? '').replace(/^[A-D][.、:：]\s*/, '').trim());
      if (keys.some(k => !k) || new Set(keys).size !== 4) return;

      let finalOpts, finalAns;
      if (preserveOrder || itemId.startsWith('rem-')) {
        finalOpts = rawOpts.map(t => String(t ?? '').trim());
        finalAns = origAns;
      } else {
        const pairs = rawOpts.map((t, i) => ({
          text: String(t ?? '').replace(/^[A-D][.、:：]\s*/, '').trim(),
          isAns: i === origAns
        }));
        for (let i = pairs.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
        }
        finalOpts = pairs.map(p => p.text);
        finalAns = Math.max(0, pairs.findIndex(p => p.isAns));
      }

      const cat = VALID_CATS.includes(item.cat) ? item.cat : (fallbackCat && VALID_CATS.includes(fallbackCat) ? fallbackCat : 'tree');
      const newQ = {
        id: itemId,
        cat,
        sub: String(item.sub || item.subType || '实时接入新题').trim(),
        diff: item.diff === '基础' ? '基础' : '提高',
        stem,
        options: finalOpts,
        answer: finalAns,
        hint: String(item.hint || '').trim(),
        explanation: String(item.explanation || (Array.isArray(item.steps) ? item.steps.join('\n') : '实时导入题目。')).trim(),
        pitfall: String(item.pitfall || '').trim(),
        aiGenerated: !!(opts?.aiGenerated || item.aiGenerated),
        isOnline: markOnline
      };
      newQ.animLink = item.animLink || null;

      store.customQuestions.unshift(newQ);
      seenIds.add(itemId);
      seenStems.add(stem);
      added.push(newQ);
    });

    if (added.length > 0) {
      saveStore({ skipSync });
      updatePracticeStats();
    }
    return added;
  }

  async function pullRemoteBank(customUrl, silent, logEl) {
    const url = String(customUrl || ($('remoteBankUrl') && $('remoteBankUrl').value) || store.remoteBankUrl || './remote_bank_sample.json').trim();
    if (!url) return;
    store.remoteBankUrl = url;
    if ($('remoteBankUrl')) $('remoteBankUrl').value = url;
    if ($('liveRemoteUrlModal')) $('liveRemoteUrlModal').value = url;

    if (!silent && logEl) logEl.textContent = '正在拉取并校验在线题库 JSON...';
    try {
      const fetchUrl = url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
      const resp = await fetch(fetchUrl);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const added = sanitizeAndIngestQuestions(data, 'tree', { preserveOrder: true, skipSync: silent, markOnline: true });
      const msg = added.length > 0
        ? `✓ 成功实时接入 ${added.length} 道新题并永久合入本地题库！（当前总题库：${getAllStaticQuestions().length} 题 + 无限随机）`
        : `✓ 已与题库源同步（源中题目均已在本地题库中，当前共 ${getAllStaticQuestions().length} 题）。`;
      if (logEl) logEl.textContent = msg;
      if (!silent) showToast(added.length ? `已实时接入 ${added.length} 道新题！` : '题库已是最新');
    } catch (e) {
      if (!silent) {
        const errMsg = '✘ 拉取失败：' + e.message;
        if (logEl) logEl.textContent = errMsg;
        showToast(errMsg);
      }
    }
  }

  async function generateLiveAiNewQuestions(cat, count, topic, logEl) {
    const targetCat = (cat && cat !== 'all' && VALID_CATS.includes(cat)) ? cat : 'tree';
    const hasAi = navigator.onLine && store.aiCfg && store.aiCfg.apiKey && store.aiCfg.apiKey.trim().length > 0;

    if (!hasAi) {
      // 若在刷题卡右上角直接点「✨ 实时新题」但没网/没配Key，自动用本地12类动态引擎秒出一道全新题兜底！
      if (!logEl) {
        const dynQ = matchingDynamic();
        if (dynQ) {
          if (currentView !== 'practice') switchView('practice');
          practice.history.push(dynQ);
          practice.histIdx = practice.history.length - 1;
          renderCurrentQuestion(dynQ);
          showToast('✨ 已用本地动态引擎实时生成一道全新参数题！（配好 AI Key 可解锁任意主题 AI 命题）');
          return;
        }
      }
      if (logEl) logEl.textContent = '提示：请先在「题库设置」页填入你的 Google Gemini（或兼容接口）API Key，或切到第二个标签用「复制提示词 + 粘贴 JSON」免 Key 批量导入！';
      showToast('请先在设置页填入 API Key，或使用批量 JSON 导入');
      return;
    }

    const topicText = topic ? `，具体聚焦考点：【${topic}】` : '';
    if (logEl) logEl.textContent = `正在让 AI 现场命制 ${count} 道【${catLabel(targetCat)}${topic ? ' · ' + topic : ''}】新题...`;
    const cardBtn = $('btnAiLiveNew');
    const modalBtn = $('btnRunLiveAi');
    if (cardBtn) { cardBtn.disabled = true; cardBtn.textContent = '出题中...'; }
    if (modalBtn) { modalBtn.disabled = true; modalBtn.textContent = '正在实时命题...'; }

    try {
      const raw = await callUnifiedAI([
        {
          role: 'system',
          content: `你是考研408与大学数据结构命题专家。严格只输出纯JSON数组（不要Markdown代码块），包含${count}道高质量单项选择题，每题必须严密验算无误！格式：[{"cat":"${targetCat}","sub":"具体考点","diff":"基础或提高","stem":"完整题干（代码或序列用反引号包裹）","options":["正确项","干扰1","干扰2","干扰3"],"answer":0,"hint":"一句提示","explanation":"清晰分步解析","pitfall":"一句易错提醒"}]。选项不要带A./B.前缀。`
        },
        {
          role: 'user',
          content: `请围绕章节【${catLabel(targetCat)}】${topicText}实时生成 ${count} 道全新的 408 / 期末高频考题！`
        }
      ]);
      const arrMatch = raw.match(/\[[\s\S]*\]/);
      const parsed = JSON.parse(arrMatch ? arrMatch[0] : raw);
      const added = sanitizeAndIngestQuestions(parsed, targetCat, { aiGenerated: true, preserveOrder: false, skipSync: false, markOnline: true });
      if (!added.length) throw new Error('生成的题目与现有题库重复或格式不完整，请再点一次');

      if (logEl) logEl.textContent = `✓ 已实时生成并入库 ${added.length} 道新题！正在切到新题开刷...`;
      if ($('liveAddModal')) $('liveAddModal').classList.add('hidden');
      if (currentView !== 'practice') switchView('practice');
      // 把新生成的题目推进队列连刷
      const first = added[0];
      if (added.length > 1) {
        practice.retryQueue = added.slice(1).map(q => q.id).concat(practice.retryQueue || []);
      }
      practice.history.push(first);
      practice.histIdx = practice.history.length - 1;
      renderCurrentQuestion(first);
      showToast(`✨ 已实时接入 ${added.length} 道新题并自动保存！`);
    } catch (e) {
      if (logEl) logEl.textContent = '✘ 生成失败：' + e.message;
      showToast('实时出题失败：' + e.message);
    } finally {
      if (cardBtn) { cardBtn.disabled = false; cardBtn.textContent = '✨ 实时新题'; }
      if (modalBtn) { modalBtn.disabled = false; modalBtn.textContent = '✨ 立即实时生成并开刷'; }
    }
  }

  // ==================== 手写草稿板（支持鼠标 + iPhone 手指） ====================
  const scratch = {
    color: '#0f172a',
    drawing: false,
    strokes: [],
    current: null
  };

  function resizeScratchCanvas() {
    const canvas = $('scratchCanvas');
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawScratch();
  }

  function redrawScratch() {
    const canvas = $('scratchCanvas');
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    // 淡淡的方格底纹方便画二叉树和数组
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 1;
    for (let x = 24; x < rect.width; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke();
    }
    for (let y = 24; y < rect.height; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke();
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    scratch.strokes.forEach(st => {
      if (!st.pts.length) return;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(st.pts[0].x, st.pts[0].y);
      for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i].x, st.pts[i].y);
      ctx.stroke();
    });
  }

  function initScratchpad() {
    const canvas = $('scratchCanvas');
    const getPos = e => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      scratch.drawing = true;
      scratch.current = { color: scratch.color, pts: [getPos(e)] };
      scratch.strokes.push(scratch.current);
      redrawScratch();
    });
    canvas.addEventListener('pointermove', e => {
      if (!scratch.drawing || !scratch.current) return;
      scratch.current.pts.push(getPos(e));
      redrawScratch();
    });
    const endDraw = () => { scratch.drawing = false; scratch.current = null; };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    $('btnScratchOpen').onclick = () => {
      $('scratchModal').classList.remove('hidden');
      setTimeout(resizeScratchCanvas, 20);
    };
    $('btnScratchClose').onclick = () => $('scratchModal').classList.add('hidden');
    $('btnScratchClear').onclick = () => { scratch.strokes = []; redrawScratch(); };
    $('btnScratchUndo').onclick = () => { scratch.strokes.pop(); redrawScratch(); };
    window.addEventListener('resize', () => {
      if (!$('scratchModal').classList.contains('hidden')) resizeScratchCanvas();
    });
    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.onclick = () => {
        scratch.color = dot.dataset.color;
        document.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('active', d === dot));
      };
    });
  }

  // ==================== 事件绑定与初始化 ====================
  function bindEvents() {
    setInterval(() => { if (currentView === 'review') updateDueCount(); }, 30000);
    if ($('btnDue')) $('btnDue').onclick = () => {
      const ids = dueIds();
      if (!ids.length) return updateDueCount();
      startWrongBatch(ids);
    };
    // 顶部 & 手机底部导航
    document.querySelectorAll('.nav-tab, .mob-tab').forEach(btn => {
      btn.onclick = () => switchView(btn.dataset.view);
    });
    $('btnThemeToggle').onclick = () => applyTheme(store.theme === 'dark' ? 'light' : 'dark');

    // 动画页事件
    $('animCatRow').onclick = e => {
      const btn = e.target.closest('.chip-btn');
      if (!btn) return;
      animState.cat = btn.dataset.cat;
      document.querySelectorAll('#animCatRow .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderAlgoStrip();
    };

    $('algoStrip').onclick = e => {
      const item = e.target.closest('.algo-item');
      if (!item) return;
      selectAlgorithm(item.dataset.id);
    };

    $('animSubModes').onclick = e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      animState.subMode = btn.dataset.sub;
      document.querySelectorAll('#animSubModes .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      if (animState.algoId === 'stack-expr') {
        $('animInputMain').value = animState.subMode === 'bracket' ? '{[()()]}' : 'a+b*(c-d)-e/f';
      } else if (animState.algoId === 'kmp') {
        $('animInputMain').value = animState.subMode === 'next' ? 'ABAABCAC' : 'ABABABCABA, ABABC';
      } else if (animState.algoId === 'kruskal') {
        $('animInputMain').value = animState.subMode === 'union-find'
          ? 'U:4-3, U:3-2, U:2-1, U:1-0, F:4, U:5-3, F:5'
          : 'network6';
      }
      rebuildAnimSteps();
    };

    $('btnToggleDataDrawer').onclick = () => {
      const drawer = $('animDataDrawer');
      const opened = drawer.classList.toggle('hidden');
      $('btnToggleDataDrawer').classList.toggle('active', !opened);
    };
    $('btnQuickRandom').onclick = randomizeAnimInput;

    $('animPresets').onclick = e => {
      const btn = e.target.closest('.preset-chip');
      if (!btn) return;
      const spec = DS_ALGORITHMS.getById(animState.algoId);
      const p = spec.presets[Number(btn.dataset.pidx)];
      if (!p) return;
      selectAlgorithm(spec.id, p);
      showToast('已套用预设：' + p.label);
    };

    $('btnAnimRun').onclick = () => { rebuildAnimSteps(); showToast('已按新数据重新生成步骤'); };
    $('btnAnimRandom').onclick = randomizeAnimInput;

    $('animSlider').oninput = e => {
      stopAnimPlay();
      animState.idx = Number(e.target.value);
      renderAnimStep();
    };
    $('btnFirst').onclick = () => { stopAnimPlay(); animState.idx = 0; renderAnimStep(); };
    $('btnLast').onclick = () => { stopAnimPlay(); animState.idx = Math.max(0, animState.steps.length - 1); renderAnimStep(); };
    $('btnPrev').onclick = () => {
      stopAnimPlay();
      if (animState.idx > 0) { animState.idx--; renderAnimStep(); }
    };
    $('btnNext').onclick = () => {
      stopAnimPlay();
      if (animState.idx < animState.steps.length - 1) { animState.idx++; renderAnimStep(); }
    };
    $('btnPlay').onclick = () => {
      if (animState.timer) {
        stopAnimPlay();
        return;
      }
      if (animState.idx >= animState.steps.length - 1) animState.idx = 0;
      $('btnPlay').textContent = '⏸ 暂停';
      animState.timer = setInterval(() => {
        if (animState.idx < animState.steps.length - 1) {
          animState.idx++;
          renderAnimStep();
        } else {
          stopAnimPlay();
        }
      }, animState.speedMs);
    };
    $('speedGroup').onclick = e => {
      const btn = e.target.closest('.speed-btn');
      if (!btn) return;
      animState.speedMs = Number(btn.dataset.ms);
      document.querySelectorAll('#speedGroup .speed-btn').forEach(b => b.classList.toggle('active', b === btn));
      if (animState.timer) {
        stopAnimPlay();
        $('btnPlay').click();
      }
    };
    $('btnCopyAnimCode').onclick = () => copyText(animState.code.join('\n'));

    // 键盘快捷键（电脑端超顺手）
    document.addEventListener('keydown', e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (currentView !== 'animate') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); $('btnNext').click(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); $('btnPrev').click(); }
      else if (e.key === ' ') { e.preventDefault(); $('btnPlay').click(); }
    });

    // 刷题页事件
    $('qCatRow').innerHTML = DS_QUESTIONS.CATEGORIES.map(c =>
      `<button class="chip-btn ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}">${escHtml(c.name)}</button>`
    ).join('');
    $('qCatRow').onclick = e => {
      const btn = e.target.closest('.chip-btn');
      if (!btn) return;
      practice.cat = btn.dataset.cat;
      practice.retryQueue = null;
      practice.inRetryBatch = false;
      document.querySelectorAll('#qCatRow .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
      practice.history = [];
      practice.historyAnswers = {};
      practice.histIdx = -1;
      loadNextQuestion();
    };

    $('qDiffGroup').onclick = e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      practice.diff = btn.dataset.diff;
      practice.retryQueue = null;
      practice.inRetryBatch = false;
      document.querySelectorAll('#qDiffGroup .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      practice.history = [];
      practice.historyAnswers = {};
      practice.histIdx = -1;
      loadNextQuestion();
    };

    $('qModeGroup').onclick = e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      practice.mode = btn.dataset.mode;
      document.querySelectorAll('#qModeGroup .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      if (practice.currentQ) renderCurrentQuestion(practice.currentQ);
    };

    $('chkDynamicQ').onchange = e => { practice.useDynamic = e.target.checked; };
    $('btnStartExam').onclick = startExam;
    $('btnAiGenWeak').onclick = generateAiWeakQuestions;
    $('btnQuitExam').onclick = finishExam;
    $('btnBackPractice').onclick = () => {
      $('examResultCard').classList.add('hidden');
      $('questionCard').classList.remove('hidden');
      loadNextQuestion();
    };
    $('btnRetryExam').onclick = startExam;
    $('examReviewList').onclick = e => {
      const btn = e.target.closest('[data-exam-anim]');
      if (!btn) return;
      const q = practice.lastExamQuestions[Number(btn.dataset.examAnim)];
      if (q && q.animLink) jumpToAnimation(q.animLink);
    };

    $('qOptions').onclick = e => {
      const btn = e.target.closest('.opt-btn');
      if (!btn || btn.disabled) return;
      handleOptionClick(Number(btn.dataset.idx));
    };

    $('btnRevealSelf').onclick = () => {
      $('btnRevealSelf').classList.add('hidden');
      $('selfJudgeBtns').classList.toggle('hidden', referenceOnly(practice.currentQ));
      showExplanation(practice.currentQ, '');
    };
    $('btnSelfRight').onclick = () => {
      if (practice.answered) return;
      practice.answered = true;
      practice.historyAnswers[practice.histIdx] = { selfRight: true };
      recordOutcome(practice.currentQ, true);
      $('selfJudgeBtns').classList.add('hidden');
      showToast('已记录：算对了！');
    };
    $('btnSelfWrong').onclick = () => {
      if (practice.answered) return;
      practice.answered = true;
      practice.historyAnswers[practice.histIdx] = { selfRight: false };
      recordOutcome(practice.currentQ, false);
      $('selfJudgeBtns').classList.add('hidden');
      showToast('已记入错题本，考前重点复习！');
    };

    $('btnShowHint').onclick = () => { globalThis.Study?.hint(); $('qHintBox').classList.toggle('hidden'); };
    $('btnToggleWrong').onclick = () => {
      const q = practice.currentQ;
      if (!q) return;
      const idx = store.wrongIds.indexOf(q.id);
      if (idx >= 0) {
        resetWrongProgress(q.id);
        store.wrongIds.splice(idx, 1);
        showToast('已移出错题本');
      } else {
        store.wrongIds.unshift(q.id);
        if (q.dynamic) store.wrongSnapshots[q.id] = q;
        showToast('已加入错题本');
      }
      saveStore();
      updateBadges();
      updateQuestionActionBtns();
    };
    $('btnToggleFav').onclick = () => {
      const q = practice.currentQ;
      if (!q) return;
      const idx = store.favIds.indexOf(q.id);
      if (idx >= 0) {
        store.favIds.splice(idx, 1);
        showToast('已取消收藏');
      } else {
        store.favIds.unshift(q.id);
        if (q.dynamic) store.favSnapshots[q.id] = q;
        showToast('已加入收藏夹');
      }
      saveStore();
      updateQuestionActionBtns();
    };
    $('btnNextQ').onclick = loadNextQuestion;
    $('btnPrevQ').onclick = loadPrevQuestion;
    $('btnAiExplain').onclick = requestAiExplain;
    if ($('btnVariantTop')) $('btnVariantTop').onclick = () => triggerVariantQuestion(practice.currentQ);
    if ($('btnVariantExplain')) $('btnVariantExplain').onclick = () => triggerVariantQuestion(practice.currentQ);
    if ($('btnAiLiveNew')) $('btnAiLiveNew').onclick = () => generateLiveAiNewQuestions(practice.cat !== 'all' ? practice.cat : (practice.currentQ && practice.currentQ.cat) || 'tree', 1, '', null);

    // 实时接入新题工作台与远程同步事件
    const openLiveModal = () => {
      if ($('liveAiCat') && practice.cat !== 'all') $('liveAiCat').value = practice.cat;
      $('liveAddModal').classList.remove('hidden');
    };
    if ($('btnOpenAddModal')) $('btnOpenAddModal').onclick = openLiveModal;
    if ($('btnOpenAddModal2')) $('btnOpenAddModal2').onclick = openLiveModal;
    if ($('btnLiveAddClose')) $('btnLiveAddClose').onclick = () => $('liveAddModal').classList.add('hidden');
    if ($('liveAddModal')) {
      $('liveAddModal').addEventListener('click', e => {
        if (e.target === $('liveAddModal')) $('liveAddModal').classList.add('hidden');
      });
    }
    if ($('liveAddTabs')) {
      $('liveAddTabs').onclick = e => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        const tab = btn.dataset.ltab;
        document.querySelectorAll('#liveAddTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
        $('livePaneAi').classList.toggle('hidden', tab !== 'ai');
        $('livePaneBatch').classList.toggle('hidden', tab !== 'batch');
        $('livePaneUrl').classList.toggle('hidden', tab !== 'url');
      };
    }
    if ($('btnRunLiveAi')) {
      $('btnRunLiveAi').onclick = () => {
        generateLiveAiNewQuestions($('liveAiCat').value, Number($('liveAiCount').value) || 3, $('liveAiTopic').value.trim(), $('liveAiLog'));
      };
    }
    if ($('btnCopyPromptTpl')) {
      $('btnCopyPromptTpl').onclick = () => {
        const tpl = '请帮我命制 5 道大学数据结构 / 考研 408 单项选择题，主题围绕【把这里改成你想练的考点，如：AVL树旋转 / KMP next数组 / B+树 / 关键路径】，严格只输出纯 JSON 数组（不要其它说明文字），格式如下：\n[{"cat":"linear|stack|tree|sort|graph","sub":"简短考点","diff":"基础或提高","stem":"完整题干（代码或序列用反引号包裹）","options":["正确选项","干扰项1","干扰项2","干扰项3"],"answer":0,"hint":"一句提示","explanation":"严谨分步解析","pitfall":"一句易错点提醒"}]';
        copyText(tpl);
        $('liveBatchLog').textContent = '✓ 提示词已复制！发给任意 AI（豆包/DeepSeek/ChatGPT）生成 JSON 后粘到下方即可秒导入。';
      };
    }
    if ($('btnFillSampleJson')) {
      $('btnFillSampleJson').onclick = () => {
        $('liveBatchText').value = JSON.stringify([
          {
            cat: 'tree',
            sub: '二叉树度与高度',
            diff: '基础',
            stem: '一棵高度为 4 的满二叉树（根为第 1 层），共含有多少个结点？',
            options: ['15 个', '16 个', '7 个', '8 个'],
            answer: 0,
            hint: '满二叉树结点总数 = 2^h - 1。',
            explanation: '高度 h = 4 的满二叉树总结点数 = 2^4 - 1 = 15 个。',
            pitfall: '看清根是第 1 层还是第 0 层（408 统一规定根为第 1 层）！'
          }
        ], null, 2);
        $('liveBatchLog').textContent = '已填入示例 JSON，点击下方按钮即可实时入库！';
      };
    }
    if ($('inpBatchJsonFile')) {
      $('inpBatchJsonFile').onchange = e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try { $('liveBatchText').value = Study.decode(r.result); } catch { alert('文件编码异常，请重新导出 UTF-8 文件'); }
          $('liveBatchLog').textContent = `已读取文件 ${f.name}，点下方「校验并批量实时入库」即可！`;
        };
        r.readAsArrayBuffer(f);
      };
    }
    if ($('btnSubmitLiveBatch')) {
      $('btnSubmitLiveBatch').onclick = () => {
        try {
          const raw = $('liveBatchText').value.trim();
          if (!raw) { showToast('请先粘贴题目 JSON'); return; }
          const jsonMatch = raw.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
          const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
          const added = sanitizeAndIngestQuestions(parsed, 'tree', { preserveOrder: false, skipSync: false, markOnline: true });
          if (!added.length) {
            $('liveBatchLog').textContent = '提示：未发现可新增的题目（可能与现有题库重复，或缺少 4 个选项）。';
            return;
          }
          $('liveBatchText').value = '';
          $('liveBatchLog').textContent = `✓ 成功批量入库 ${added.length} 道新题！`;
          $('liveAddModal').classList.add('hidden');
          if (currentView !== 'practice') switchView('practice');
          practice.history.push(added[0]);
          practice.histIdx = practice.history.length - 1;
          renderCurrentQuestion(added[0]);
          showToast(`✔ 成功实时导入 ${added.length} 道新题！`);
        } catch (err) {
          $('liveBatchLog').textContent = '✘ JSON 格式有误：' + err.message;
        }
      };
    }
    if ($('remoteBankUrl')) $('remoteBankUrl').value = store.remoteBankUrl || './remote_bank_sample.json';
    if ($('btnPullRemoteBank')) {
      $('btnPullRemoteBank').onclick = () => pullRemoteBank($('remoteBankUrl').value, false, $('remoteSyncLog'));
    }
    if ($('btnPullRemoteModal')) {
      $('btnPullRemoteModal').onclick = async () => {
        await pullRemoteBank($('liveRemoteUrlModal').value, false, $('liveUrlLog'));
      };
    }

    // 错题统计页事件
    $('masteryList').onclick = e => {
      const btn = e.target.closest('[data-go-cat]');
      if (!btn) return;
      const cat = btn.dataset.goCat;
      practice.cat = cat;
      practice.retryQueue = null;
      practice.inRetryBatch = false;
      document.querySelectorAll('#qCatRow .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
      practice.history = [];
      practice.historyAnswers = {};
      practice.histIdx = -1;
      practice.currentQ = null;
      switchView('practice');
    };

    $('reviewTabGroup').onclick = e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      reviewTab = btn.dataset.tab;
      document.querySelectorAll('#reviewTabGroup .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderReviewView();
    };

    $('btnRetryWrongAll').onclick = () => startWrongBatch(store.wrongIds);
    function startWrongBatch(ids) {
      if (!store.wrongIds.length) { showToast('错题本是空的'); return; }
      practice.retryQueue = ids.slice();
      practice.inRetryBatch = true;
      practice.history = [];
      practice.historyAnswers = {};
      practice.histIdx = -1;
      practice.currentQ = null;
      switchView('practice');
      showToast(`已载入 ${ids.length} 道错题开始专项重刷！`);
    };
    $('btnExportMd').onclick = exportReviewMarkdown;

    $('reviewList').onclick = e => {
      const varBtn = e.target.closest('[data-variant-qid]');
      if (varBtn) {
        const q = findQuestionById(varBtn.dataset.variantQid);
        if (q) triggerVariantQuestion(q);
        return;
      }
      const animBtn = e.target.closest('[data-anim-qid]');
      if (animBtn) {
        const q = findQuestionById(animBtn.dataset.animQid);
        if (q && q.animLink) jumpToAnimation(q.animLink);
        return;
      }
      const rmBtn = e.target.closest('[data-remove-id]');
      if (rmBtn) {
        const id = rmBtn.dataset.removeId;
        const arr = reviewTab === 'wrong' ? store.wrongIds : store.favIds;
        const i = arr.indexOf(id);
        if (reviewTab === 'wrong') resetWrongProgress(id);
        if (i >= 0) arr.splice(i, 1);
        saveStore();
        updateBadges();
        renderReviewView();
      }
    };

    // 模板页事件
    $('tplViewSwitch').onclick = e => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const sub = btn.dataset.sub;
      document.querySelectorAll('#tplViewSwitch .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      $('tplCodeList').classList.toggle('hidden', sub !== 'code');
      $('tplSortTableCard').classList.toggle('hidden', sub !== 'sort-table');
    };

    $('tplCodeList').onclick = e => {
      const copyBtn = e.target.closest('[data-copy-tpl]');
      if (copyBtn) {
        const [tid, role] = copyBtn.dataset.copyTpl.split(':');
        const t = DS_TEMPLATES.CODE_TEMPLATES.find(x => x.id === tid);
        if (t) copyText(role === 'stl' ? t.stlCode : t.examCode);
        return;
      }
      const mobBtn = e.target.closest('.tpl-mobile-switch .seg-btn');
      if (mobBtn) {
        const card = mobBtn.closest('.tpl-card');
        const role = mobBtn.dataset.pane;
        card.querySelectorAll('.tpl-mobile-switch .seg-btn').forEach(b => b.classList.toggle('active', b === mobBtn));
        card.querySelectorAll('.tpl-pane').forEach(p => p.classList.toggle('mob-hidden', p.dataset.role !== role));
      }
    };

    // 设置页事件
    $('aiBaseUrl').value = store.aiCfg.baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    $('aiModel').value = store.aiCfg.model || 'gemini-2.5-flash';
    $('aiApiKey').value = store.aiCfg.apiKey || '';
    if ($('aiStatusHint')) {
      $('aiStatusHint').textContent = store._reusedSharedKey
        ? '✔ 已自动从同域名高数助手的本地缓存复用到你的 API Key，可直接用！'
        : (store.aiCfg.apiKey ? '✔ 本机已保存 API Key，可直接使用 AI 答疑与加新题。' : '当前未填 Key（纯离线功能照常 100% 可用；粘贴一次 Key 点保存即可永久记住）。');
    }

    $('btnSaveAiCfg').onclick = () => {
      store.aiCfg = {
        baseUrl: $('aiBaseUrl').value.trim() || 'https://generativelanguage.googleapis.com/v1beta',
        model: $('aiModel').value.trim() || 'gemini-2.5-flash',
        apiKey: $('aiApiKey').value.trim()
      };
      saveStore();
      if ($('aiStatusHint')) {
        $('aiStatusHint').textContent = store.aiCfg.apiKey ? '✔ 已保存到本机浏览器（不上传云端）。' : '已清空 API Key。';
      }
      showToast('AI 配置已保存至本地');
    };

    if ($('btnTestGemini')) {
      $('btnTestGemini').onclick = async () => {
        const key = $('aiApiKey').value.trim();
        if (!key) { showToast('请先粘贴你的 Google Gemini API Key'); return; }
        const hint = $('aiStatusHint');
        const btn = $('btnTestGemini');
        btn.disabled = true;
        try {
          const working = await findWorkingGeminiModel(key, $('aiModel').value.trim(), msg => {
            if (hint) hint.textContent = msg;
          });
          $('aiBaseUrl').value = 'https://generativelanguage.googleapis.com/v1beta';
          $('aiModel').value = working;
          store.aiCfg = { baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model: working, apiKey: key };
          saveStore();
          if (hint) hint.textContent = `✔ 检测成功！已自动选用可用模型：${working} 并保存。`;
          showToast('检测通过：' + working);
        } catch (e) {
          if (hint) hint.textContent = '✘ ' + e.message;
          showToast('检测失败，请看下方提示');
        } finally {
          btn.disabled = false;
        }
      };
    }

    $('btnSaveCustomQ').onclick = () => {
      const stem = $('addStem').value.trim();
      const opts = [$('addOptA').value.trim(), $('addOptB').value.trim(), $('addOptC').value.trim(), $('addOptD').value.trim()];
      if (new Set(opts).size !== 4) return showToast('请填写四个不同的选项');
      if (!stem || opts.some(o => !o)) {
        showToast('请把题干和 A/B/C/D 四个选项填完整');
        return;
      }
      const newQ = {
        id: 'custom-' + Date.now(),
        cat: $('addCat').value,
        sub: $('addSub').value.trim() || '自定义题',
        diff: $('addDiff').value,
        stem,
        options: opts,
        answer: Number($('addAns').value),
        explanation: $('addExp').value.trim() || '自定义录入题目。',
        pitfall: ''
      };
      store.customQuestions.unshift(newQ);
      saveStore();
      updatePracticeStats();
      ['addStem', 'addOptA', 'addOptB', 'addOptC', 'addOptD', 'addExp', 'addSub'].forEach(id => { $(id).value = ''; });
      showToast('已保存到本地题库，现在刷题就能抽到！');
    };

    $('btnBackupJson').onclick = () => {
      downloadFile(JSON.stringify({...store, aiCfg:undefined, studyLog:globalThis.Study?.exportLog()}, null, 2), '数据结构助手_进度备份.json', 'application/json');
      showToast('进度 JSON 已导出');
    };
    $('inpRestoreJson').onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(Study.decode(reader.result));
          globalThis.Study?.importLog(parsed.studyLog);
          delete parsed.studyLog;
          Object.assign(store, parsed);
          saveStore();
          updatePracticeStats();
          showToast('备份已恢复！');
        } catch (err) {
          showToast('JSON 格式无效，恢复失败');
        }
      };
      reader.readAsArrayBuffer(file);
    };
    $('btnResetAll').onclick = () => {
      if (!confirm('确定要清空所有做题统计与错题本吗？（自定义录入的题目和 AI 配置会保留）')) return;
      store.totalAnswered = 0;
      store.totalCorrect = 0;
      store.streak = 0;
      store.streakAt = Date.now();
      store.wrongIds.forEach(resetWrongProgress);
      store.wrongIds = [];
      store.wrongSnapshots = {};
      store.catStats = JSON.parse(JSON.stringify(defaultStore.catStats));
      saveStore();
      updatePracticeStats();
      showToast('已重置做题统计');
    };
  }

  // ==================== 启动入口 ====================
  function init() {
    applyTheme(store.theme);
    bindEvents();
    initScratchpad();
    renderTemplatesView();
    selectAlgorithm('linked-list');
    updatePracticeStats();

    if (window.SuiteCloudSync) {
      window.SuiteCloudSync.register({
        openHub(due) {
          switchView('practice');
          if (!due) return true;
          updateDueCount();
          if ($('btnDue').disabled) return false;
          $('btnDue').click();
          return true;
        },
        appId: 'ds_algo',
        appName: '数据结构与算法 · 动画刷题助手',
        fileName: 'ds-algo-sync.json',
        exportPayload(meta, H) {
          const catCounters = {};
          Object.keys(store.catStats || {}).forEach(c => {
            catCounters[c + '_t'] = H.prepareLocalCounter(meta, 'cat_' + c + '_t', store.catStats[c].total);
            catCounters[c + '_c'] = H.prepareLocalCounter(meta, 'cat_' + c + '_c', store.catStats[c].correct);
          });
          return {
            totalAnswered: store.totalAnswered,
            totalCorrect: store.totalCorrect,
            streak: store.streak,
            streakAt: store.streakAt || 0,
            reviews: store.reviews || {},
            _cntTotal: H.prepareLocalCounter(meta, 'total', store.totalAnswered),
            _cntCorrect: H.prepareLocalCounter(meta, 'correct', store.totalCorrect),
            catStats: store.catStats,
            _catCounters: catCounters,
            wrongIds: store.wrongIds,
            _trWrong: H.prepareLocalListTrack(meta, 'wrong', store.wrongIds, x => x),
            wrongSnapshots: store.wrongSnapshots,
            wrongRightStreak: store.wrongRightStreak || {},
            lastIndependent: store.lastIndependent || {},
            wrongUpdated: store.wrongUpdated || {},
            favIds: store.favIds,
            _trFav: H.prepareLocalListTrack(meta, 'fav', store.favIds, x => x),
            favSnapshots: store.favSnapshots,
            customQuestions: store.customQuestions || [],
            remoteBankUrl: store.remoteBankUrl || './remote_bank_sample.json'
          };
        },
        importAndMerge(remote, meta, H) {
          if (!remote || typeof remote !== 'object') return;
          store.totalAnswered = H.mergeCounter(meta, 'total', store.totalAnswered, remote._cntTotal, remote.totalAnswered);
          store.totalCorrect = Math.min(store.totalAnswered, H.mergeCounter(meta, 'correct', store.totalCorrect, remote._cntCorrect, remote.totalCorrect));
          if ((remote.streakAt || 0) > (store.streakAt || 0) ||
              (!remote.streakAt && !store.streakAt && !store.streak && remote.streak)) {
            store.streak = remote.streak || 0;
            store.streakAt = remote.streakAt || 0;
          }
          const plans = store.reviews ||= {};
          for (const [id, plan] of Object.entries(remote.reviews || {})) {
            if (plan?.at > (plans[id]?.at || 0)) plans[id] = plan;
          }
          Object.keys(store.catStats || {}).forEach(c => {
            const rc = (remote.catStats && remote.catStats[c]) || {};
            const rcc = remote._catCounters || {};
            const t = H.mergeCounter(meta, 'cat_' + c + '_t', store.catStats[c].total, rcc[c + '_t'], rc.total);
            const ok = Math.min(t, H.mergeCounter(meta, 'cat_' + c + '_c', store.catStats[c].correct, rcc[c + '_c'], rc.correct));
            store.catStats[c] = { total: t, correct: ok };
          });
          store.wrongSnapshots = Object.assign({}, remote.wrongSnapshots || {}, store.wrongSnapshots || {});
          store.favSnapshots = Object.assign({}, remote.favSnapshots || {}, store.favSnapshots || {});
          store.wrongIds = H.mergeTrackedList(meta, 'wrong', store.wrongIds, remote.wrongIds || [], remote._trWrong, x => x);
          store.favIds = H.mergeTrackedList(meta, 'fav', store.favIds, remote.favIds || [], remote._trFav, x => x);
          store.wrongUpdated ||= {};
          for (const id of store.wrongIds) {
            const at = remote.wrongUpdated?.[id] || 0;
            if (at > (store.wrongUpdated[id] || 0) ||
                (!at && !store.wrongUpdated[id] && !Object.hasOwn(store.wrongRightStreak, id))) {
              store.wrongRightStreak[id] = remote.wrongRightStreak?.[id] || 0;
              (store.lastIndependent ||= {})[id] = remote.lastIndependent?.[id] || 0;
              store.wrongUpdated[id] = at;
            }
          }
          for (const id of Object.keys(store.wrongRightStreak)) {
            if (!store.wrongIds.includes(id)) {
              delete store.wrongRightStreak[id];
              if (store.lastIndependent) delete store.lastIndependent[id];
            }
          }
          const seenQ = new Set((store.customQuestions || []).map(q => q && q.id));
          (remote.customQuestions || []).forEach(q => {
            if (q && q.id && !seenQ.has(q.id)) {
              store.customQuestions.push(q);
              seenQ.add(q.id);
            }
          });
          saveStore({ skipSync: true });
          updatePracticeStats();
          if (currentView === 'review') renderReviewView();
          updateQuestionActionBtns();
        }
      });
    }

    // HTTP/HTTPS 环境下后台静默同步一次默认在线扩展题库包（85 -> 95+ 题）
    if (navigator.onLine && (location.protocol === 'https:' || location.protocol === 'http:')) {
      pullRemoteBank(store.remoteBankUrl || './remote_bank_sample.json', true, $('remoteSyncLog'));
    }

    // 仅在 HTTP/HTTPS 环境下注册离线 Service Worker（支持 iPhone PWA 断网秒开与新版提示）
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController) showToast('✨ 已更新到最新版本，刷新即可体验');
      });
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    const savedExam = Study.exam.restore();
    if (savedExam) {
      practice.exam = savedExam.paper;
      practice.currentQ = practice.exam.questions[practice.exam.idx];
      switchView('practice');
      resumePaper(savedExam.deadline);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

// 交卷或换题时布局会立即移动，避免第二下误点新出现的控件。保留键盘操作和双指缩放。
(() => {
  let last = null;
  document.addEventListener('click', e => {
    if (!e.detail) return;
    if (last && e.timeStamp - last.time < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const button = e.target.closest('button');
    last = button && /^(btnSubmitExam|btnQuitExam|btnSubmitQuiz|btnQuizNext|btnExamNext|btnNextQ|btnNextWord|btnStartQuiz|btnStartExam|btnRevealSelf|btnRevealAnswer)$/.test(button.id)
      ? { time: e.timeStamp, x: e.clientX, y: e.clientY } : null;
  }, true);
})();
