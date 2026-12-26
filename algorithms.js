/* =========================================================================
   数据结构与算法 · 动画与同步代码引擎 v2.0 (algorithms.js)
   覆盖 408 / 大学数据结构 5 大核心模块、15 套单步可视化算法引擎
   新增：KMP 字符串匹配 & next 推导、AVL 四种旋转、并查集路径压缩 & Kruskal
   ========================================================================= */
(function (global) {
  'use strict';

  function parseNums(str, fallback, minLen, maxLen) {
    const arr = String(str || '')
      .split(/[,，\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter(n => Number.isFinite(n));
    const res = arr.length >= (minLen || 1) ? arr : fallback.slice();
    return maxLen ? res.slice(0, maxLen) : res;
  }

  function parseTokens(str, fallback) {
    const arr = String(str || '')
      .split(/[,，\s]+/)
      .map(s => s.trim())
      .filter(Boolean);
    return arr.length ? arr : fallback.slice();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // ==================== 1. 顺序表插入与删除 ====================
  function buildSeqList(cfg) {
    const base = parseNums(cfg.input, [12, 25, 38, 50, 64], 2, 8);
    const op = cfg.subMode || 'insert';
    const val = Number.isFinite(Number(cfg.extra1)) ? Number(cfg.extra1) : 30;
    const rawPos = Number.isFinite(Number(cfg.extra2)) ? Math.floor(Number(cfg.extra2)) : 3;
    const maxCap = Math.max(8, base.length + 2);
    const steps = [];
    let moves = 0;

    const codeInsert = [
      'bool ListInsert(SqList &L, int i, int e) {',
      '  if (i < 1 || i > L.length + 1) return false;',
      '  if (L.length >= MaxSize) return false;',
      '  for (int j = L.length; j >= i; j--)',
      '    L.data[j] = L.data[j - 1]; // 后移腾位',
      '  L.data[i - 1] = e;           // 放入新值',
      '  L.length++; return true;',
      '}'
    ];

    const codeDelete = [
      'bool ListDelete(SqList &L, int i, int &e) {',
      '  if (i < 1 || i > L.length) return false;',
      '  e = L.data[i - 1];           // 保存被删值',
      '  for (int j = i; j < L.length; j++)',
      '    L.data[j - 1] = L.data[j]; // 前移覆盖',
      '  L.length--; return true;',
      '}'
    ];

    if (op === 'insert') {
      const pos = clamp(rawPos, 1, base.length + 1);
      const arr = base.slice();
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: arr.length,
        activeIdx: -1, targetIdx: pos - 1, movedIdx: -1, activeLine: 1,
        vars: { i: pos, e: val, length: arr.length, 移动次数: moves },
        desc: `准备在第 ${pos} 位（下标 ${pos - 1}）插入元素 ${val}。`
      });
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: arr.length,
        activeIdx: -1, targetIdx: pos - 1, movedIdx: -1, activeLine: 2,
        vars: { i: pos, e: val, 合法范围: `1..${arr.length + 1}` },
        desc: `检查位序：1 ≤ ${pos} ≤ ${arr.length + 1} 且表未满，合法。`
      });

      arr.push(null);
      for (let j = base.length; j >= pos; j--) {
        steps.push({
          type: 'seq-list', arr: arr.slice(), cap: maxCap, length: base.length,
          activeIdx: j - 1, targetIdx: pos - 1, movedIdx: j, arrowFrom: j - 1, arrowTo: j, activeLine: 4,
          vars: { j, '搬移': arr[j - 1], 移动次数: moves },
          desc: `从后往前移：将下标 ${j - 1} 的 ${arr[j - 1]} 后移到下标 ${j}。`
        });
        arr[j] = arr[j - 1];
        moves++;
        steps.push({
          type: 'seq-list', arr: arr.slice(), cap: maxCap, length: base.length,
          activeIdx: j, targetIdx: pos - 1, movedIdx: j, activeLine: 5,
          vars: { j, 移动次数: moves },
          desc: `完成 L.data[${j}] = ${arr[j]}，已移动 ${moves} 次。`
        });
      }

      arr[pos - 1] = val;
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: base.length + 1,
        activeIdx: pos - 1, targetIdx: pos - 1, insertedIdx: pos - 1, activeLine: 6,
        vars: { 'data[i-1]': val, length: base.length + 1, 总移动: moves },
        desc: `写入 L.data[${pos - 1}] = ${val}，length 变为 ${base.length + 1}。插入平均移动 n/2 次。`
      });
      return { code: codeInsert, steps, meta: { time: 'O(n)', space: 'O(1)', note: '插入必须从后往前移，否则覆盖后面数据！' } };
    } else {
      const pos = clamp(rawPos, 1, base.length);
      const arr = base.slice();
      const removed = arr[pos - 1];
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: arr.length,
        activeIdx: pos - 1, targetIdx: pos - 1, activeLine: 1,
        vars: { i: pos, length: arr.length },
        desc: `准备删除第 ${pos} 位（下标 ${pos - 1}，值 ${removed}）。`
      });
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: arr.length,
        activeIdx: pos - 1, deletedIdx: pos - 1, activeLine: 3,
        vars: { i: pos, e: removed },
        desc: `先取出被删元素 e = L.data[${pos - 1}] = ${removed}。`
      });
      for (let j = pos; j < base.length; j++) {
        steps.push({
          type: 'seq-list', arr: arr.slice(), cap: maxCap, length: base.length,
          activeIdx: j, movedIdx: j - 1, arrowFrom: j, arrowTo: j - 1, activeLine: 4,
          vars: { j, 搬移: arr[j], 移动次数: moves },
          desc: `从前往后移：把下标 ${j} 的 ${arr[j]} 前移到下标 ${j - 1}。`
        });
        arr[j - 1] = arr[j];
        moves++;
        steps.push({
          type: 'seq-list', arr: arr.slice(), cap: maxCap, length: base.length,
          activeIdx: j - 1, movedIdx: j - 1, activeLine: 5,
          vars: { j, 移动次数: moves },
          desc: `完成 L.data[${j - 1}] = ${arr[j - 1]}，累计前移 ${moves} 次。`
        });
      }
      arr.pop();
      steps.push({
        type: 'seq-list', arr: arr.slice(), cap: maxCap, length: arr.length,
        activeIdx: -1, activeLine: 6,
        vars: { 已删: removed, length: arr.length, 总移动: moves },
        desc: `length 减 1 变为 ${arr.length}，删除完成！删除平均移动 (n-1)/2 次。`
      });
      return { code: codeDelete, steps, meta: { time: 'O(n)', space: 'O(1)', note: '删除从前往后前移覆盖；按位随机查找 O(1)。' } };
    }
  }

  // ==================== 2. 单链表插入与删除 ====================
  function buildLinkedList(cfg) {
    const base = parseNums(cfg.input, [10, 20, 30, 40], 2, 6);
    const op = cfg.subMode || 'insert';
    const val = Number.isFinite(Number(cfg.extra1)) ? Number(cfg.extra1) : 25;
    const rawPos = Number.isFinite(Number(cfg.extra2)) ? Math.floor(Number(cfg.extra2)) : 3;
    const steps = [];

    const codeInsert = [
      '// 带头结点单链表：第 i 位插入 e',
      'LNode *p = L; int j = 0;',
      'while (p && j < i - 1) { p = p->next; j++; }',
      'LNode *s = new LNode(e);   // 创建新结点',
      's->next = p->next;         // ★先接后继防断链',
      'p->next = s;               // ★前驱再指向 s',
      'return true;'
    ];

    const codeHeadInsert = [
      '// 头插法：始终插在头结点 L 之后',
      'LNode *s = new LNode(e);',
      's->next = L->next;         // ★s 先接原首元',
      'L->next = s;               // ★L 再指向 s',
      'return true;'
    ];

    const codeDelete = [
      '// 带头结点单链表：删除第 i 个结点',
      'LNode *p = L; int j = 0;',
      'while (p && j < i - 1) { p = p->next; j++; }',
      'LNode *q = p->next;        // q 指向待删结点',
      'p->next = q->next;         // ★前驱跨过 q',
      'delete q;                  // 释放内存防泄漏',
      'return true;'
    ];

    const makeNodes = vals => [{ id: 'H', label: 'Head', isHead: true }].concat(
      vals.map((v, idx) => ({ id: 'N' + idx, label: String(v), isHead: false }))
    );

    if (op === 'head-insert') {
      const nodes = makeNodes(base);
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0, activeLine: 1,
        vars: { 操作: '头插法', e: val },
        desc: `头插法：直接把 ${val} 插到头结点 Head 后（无需遍历，O(1)）。`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0,
        floatingNode: { label: String(val), afterIdx: 0, linkedNext: false, linkedPrev: false },
        activeLine: 2, vars: { s: val, p: 'Head' },
        desc: `创建新结点 s = ${val}，尚未接入链表。`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0,
        floatingNode: { label: String(val), afterIdx: 0, linkedNext: true, linkedPrev: false },
        activeLine: 3, vars: { 关键句: 's->next = L->next' },
        desc: `【第 1 步】s->next = L->next，让 s 先抓牢原首元结点 ${base[0]}，防止断链！`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0,
        floatingNode: { label: String(val), afterIdx: 0, linkedNext: true, linkedPrev: true },
        activeLine: 4, vars: { 关键句: 'L->next = s' },
        desc: `【第 2 步】L->next = s，头结点改指向 s，原指针断开。`
      });
      steps.push({
        type: 'linked-list', nodes: makeNodes([val].concat(base)), pIdx: -1, highlightIdx: 1,
        activeLine: 5, vars: { 表长: base.length + 1, 复杂度: 'O(1)' },
        desc: `头插完成！连续头插会逆置序列（408 原地逆置链表大题核心思路）。`
      });
      return { code: codeHeadInsert, steps, meta: { time: 'O(1)', space: 'O(1)', note: '两句指针赋值绝对不能颠倒顺序！' } };
    }

    if (op === 'insert') {
      const pos = clamp(rawPos, 1, base.length + 1);
      const nodes = makeNodes(base);
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0, activeLine: 2,
        vars: { i: pos, e: val, j: 0, p: 'Head' },
        desc: `准备在第 ${pos} 位插入 ${val}。p 从 Head 出发找第 ${pos - 1} 个前驱结点。`
      });
      for (let j = 0; j < pos - 1; j++) {
        steps.push({
          type: 'linked-list', nodes: nodes.slice(), pIdx: j + 1, activeLine: 3,
          vars: { j: j + 1, 目标前驱: pos - 1, 'p->data': nodes[j + 1].label },
          desc: `p 后移到第 ${j + 1} 个结点（值 ${nodes[j + 1].label}）。`
        });
      }
      const predIdx = pos - 1;
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: predIdx,
        floatingNode: { label: String(val), afterIdx: predIdx, linkedNext: false, linkedPrev: false },
        activeLine: 4, vars: { p: predIdx === 0 ? 'Head' : nodes[predIdx].label, s: val },
        desc: `找到前驱 p，创建新结点 s = ${val}。`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: predIdx,
        floatingNode: { label: String(val), afterIdx: predIdx, linkedNext: true, linkedPrev: false },
        activeLine: 5, vars: { 关键句: 's->next = p->next' },
        desc: `【防断链】先执行 s->next = p->next！如果先改 p->next，原后继地址就丢了！`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: predIdx,
        floatingNode: { label: String(val), afterIdx: predIdx, linkedNext: true, linkedPrev: true },
        activeLine: 6, vars: { 关键句: 'p->next = s' },
        desc: `再执行 p->next = s，前驱正式指向新结点 s。`
      });
      const finalArr = base.slice();
      finalArr.splice(pos - 1, 0, val);
      steps.push({
        type: 'linked-list', nodes: makeNodes(finalArr), pIdx: -1, highlightIdx: pos,
        activeLine: 7, vars: { 新表长: finalArr.length },
        desc: `插入完成！结点 ${val} 位于第 ${pos} 位（找前驱 O(n)，改指针 O(1)）。`
      });
      return { code: codeInsert, steps, meta: { time: 'O(n)', space: 'O(1)', note: '口诀：先连后（s->next=p->next），再断前（p->next=s）！' } };
    } else {
      const pos = clamp(rawPos, 1, base.length);
      const nodes = makeNodes(base);
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: 0, activeLine: 2,
        vars: { 删除位序i: pos, j: 0, p: 'Head' },
        desc: `准备删除第 ${pos} 个结点（值 ${base[pos - 1]}），p 从 Head 找第 ${pos - 1} 个前驱。`
      });
      for (let j = 0; j < pos - 1; j++) {
        steps.push({
          type: 'linked-list', nodes: nodes.slice(), pIdx: j + 1, activeLine: 3,
          vars: { j: j + 1, 'p->data': nodes[j + 1].label },
          desc: `p 后移到第 ${j + 1} 个结点（值 ${nodes[j + 1].label}）。`
        });
      }
      const predIdx = pos - 1;
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: predIdx, qIdx: pos, activeLine: 4,
        vars: { p: predIdx === 0 ? 'Head' : nodes[predIdx].label, 待删q: nodes[pos].label },
        desc: `令 q = p->next，抓住待删结点 ${nodes[pos].label}。`
      });
      steps.push({
        type: 'linked-list', nodes: nodes.slice(), pIdx: predIdx, qIdx: pos, bypassQ: true, activeLine: 5,
        vars: { 关键句: 'p->next = q->next' },
        desc: `执行 p->next = q->next，让前驱 p 跨过 q 直连后继！`
      });
      const finalArr = base.slice();
      const deletedVal = finalArr.splice(pos - 1, 1)[0];
      steps.push({
        type: 'linked-list', nodes: makeNodes(finalArr), pIdx: predIdx, activeLine: 6,
        vars: { 已释放: deletedVal, 剩余表长: finalArr.length },
        desc: `执行 delete q 释放内存，结点 ${deletedVal} 删除完成！`
      });
      return { code: codeDelete, steps, meta: { time: 'O(n)', space: 'O(1)', note: '删除前先用 q 指向待删结点，断链后再 delete q 防泄漏。' } };
    }
  }

  // ==================== 3. KMP 字符串匹配 & next 数组（v2.0 新增！） ====================
  function computeNext0(p) {
    const m = p.length;
    const next = new Array(m).fill(0);
    next[0] = -1;
    let i = 0, k = -1;
    while (i < m - 1) {
      if (k === -1 || p[i] === p[k]) {
        i++; k++;
        next[i] = k;
      } else {
        k = next[k];
      }
    }
    return next;
  }

  function buildKMP(cfg) {
    const mode = cfg.subMode || 'match';
    const rawParts = String(cfg.input || 'ABABABCABA, ABABC').split(/[,，\s]+/).filter(Boolean);
    const text = (rawParts[0] || 'ABABABCABA').toUpperCase().slice(0, 14);
    const pattern = (mode === 'next' ? (rawParts[0] || 'ABAABCAC') : (rawParts[1] || 'ABABC')).toUpperCase().slice(0, 10);
    const steps = [];

    if (mode === 'next') {
      const m = pattern.length;
      const next = new Array(m).fill(null);
      next[0] = -1;
      const code = [
        '// 求 0-indexed next 数组（408 1-indexed 只需全体 +1）',
        'next[0] = -1; int i = 0, k = -1;',
        'while (i < m - 1) {',
        '  if (k == -1 || P[i] == P[k]) {',
        '    i++; k++; next[i] = k; // 前后缀匹配，长度 +1',
        '  } else {',
        '    k = next[k];           // ★失配回退找更短前缀',
        '  }',
        '}'
      ];

      steps.push({
        type: 'kmp', mode: 'next', pattern, next: next.slice(), i: 0, k: -1, activeLine: 2,
        vars: { i: 0, k: -1, 'next[0]': -1 },
        desc: `初始化 next[0] = -1，i = 0，k = -1（k 表示当前最长相等前后缀长度）。`
      });

      let i = 0, k = -1;
      while (i < m - 1) {
        if (k === -1 || pattern[i] === pattern[k]) {
          const reason = k === -1 ? 'k == -1（无更短前缀可退）' : `P[${i}]='${pattern[i]}' == P[${k}]='${pattern[k]}'`;
          i++; k++;
          next[i] = k;
          steps.push({
            type: 'kmp', mode: 'next', pattern, next: next.slice(), i, k, matched: true, activeLine: 5,
            vars: { i, k, [`next[${i}]`]: k, '408(1起)': k + 1 },
            desc: `${reason} → 双双加 1，填出 next[${i}] = ${k}（408 1-indexed 为 ${k + 1}）！`
          });
        } else {
          const oldK = k;
          k = next[k];
          steps.push({
            type: 'kmp', mode: 'next', pattern, next: next.slice(), i, k, mismatch: true, activeLine: 7,
            vars: { i, '旧k': oldK, '新k': k },
            desc: `P[${i}]='${pattern[i]}' ≠ P[${oldK}]='${pattern[oldK]}' 失配！执行 k = next[${oldK}] = ${k} 回退前缀。`
          });
        }
      }

      steps.push({
        type: 'kmp', mode: 'next', pattern, next: next.slice(), i: m - 1, k, done: true, activeLine: 9,
        vars: { '0-indexed': next.join(','), '408(1起)': next.map(v => v + 1).join(',') },
        desc: `next 数组求完！0-indexed 为 [${next.join(', ')}]，408 教材（下标从 1 起）整体 +1 为 [${next.map(v => v + 1).join(', ')}]。`
      });

      return { code, steps, meta: { time: 'O(m)', space: 'O(m)', note: '408 必考换算：0-indexed 的 next[] 每一项 +1 就是严蔚敏教材 1-indexed 的 next[]！' } };
    }

    // match mode
    const next = computeNext0(pattern);
    const code = [
      '// KMP 匹配：主串指针 i 永不回溯！O(n + m)',
      'int i = 0, j = 0;',
      'while (i < n && j < m) {',
      '  if (j == -1 || T[i] == P[j]) {',
      '    i++; j++;              // 字符匹配，双双右移',
      '  } else {',
      '    j = next[j];           // ★失配只回退 j，i 不动！',
      '  }',
      '}',
      'return (j == m) ? i - m : -1;'
    ];

    let i = 0, j = 0, cmp = 0;
    steps.push({
      type: 'kmp', mode: 'match', text, pattern, next, i, j, activeLine: 2,
      vars: { i, j, 比较次数: 0 },
      desc: `已预算出模式串 "${pattern}" 的 next = [${next.join(', ')}]。准备在主串 "${text}" 中匹配。`
    });

    while (i < text.length && j < pattern.length) {
      if (j === -1) {
        i++; j = 0;
        steps.push({
          type: 'kmp', mode: 'match', text, pattern, next, i, j, activeLine: 5,
          vars: { i, j, 比较次数: cmp },
          desc: `j == -1，模式串首字符都失配，主串 i 右移到 ${i}，j 归零重新对齐！`
        });
      } else {
        cmp++;
        if (text[i] === pattern[j]) {
          steps.push({
            type: 'kmp', mode: 'match', text, pattern, next, i, j, matched: true, activeLine: 5,
            vars: { i, j, 字符: `'${text[i]}'=='${pattern[j]}'`, 比较: cmp },
            desc: `T[${i}]='${text[i]}' == P[${j}]='${pattern[j]}' 匹配成功！i 和 j 同时右移。`
          });
          i++; j++;
        } else {
          const nextJ = next[j];
          steps.push({
            type: 'kmp', mode: 'match', text, pattern, next, i, j, mismatch: true, jumpTo: nextJ, activeLine: 7,
            vars: { i, '旧j': j, '跳至next[j]': nextJ, 比较: cmp },
            desc: `失配！T[${i}]='${text[i]}' ≠ P[${j}]='${pattern[j]}'。主串 i=${i} 纹丝不动，模式串 j 直接回退到 next[${j}] = ${nextJ}！`
          });
          j = nextJ;
        }
      }
    }

    const foundPos = j === pattern.length ? i - pattern.length : -1;
    steps.push({
      type: 'kmp', mode: 'match', text, pattern, next, i, j, foundPos, done: true, activeLine: 10,
      vars: { 匹配位置: foundPos >= 0 ? `下标 ${foundPos}` : '未找到', 总比较: cmp },
      desc: foundPos >= 0
        ? `匹配成功！模式串 "${pattern}" 出现在主串下标 ${foundPos} 处，全程主串零回溯，仅比较 ${cmp} 次！`
        : `主串扫描结束，未找到模式串 "${pattern}"（共比较 ${cmp} 次）。`
    });

    return { code, steps, meta: { time: 'O(n + m)', space: 'O(m)', note: '朴素暴力匹配最坏 O(nm)，KMP 因为主串 i 绝不回溯降到了 O(n+m)！' } };
  }

  // ==================== 4. 栈：括号匹配 / 中缀转后缀 ====================
  function buildStackExpr(cfg) {
    const mode = cfg.subMode || 'infix';
    const steps = [];

    if (mode === 'bracket') {
      const raw = (cfg.input || '{[()()]}').replace(/\s+/g, '');
      const chars = raw.split('').filter(c => '()[]{}'.includes(c));
      const expr = chars.length ? chars : ['{', '[', '(', ')', '(', ')', ']', '}'];
      const matchMap = { ')': '(', ']': '[', '}': '{' };
      const stack = [];
      const code = [
        'bool bracketCheck(string s) {',
        '  stack<char> st;',
        '  for (char c : s) {',
        '    if (c==\'(\' || c==\'[\' || c==\'{\')',
        '      st.push(c);            // 左括号入栈',
        '    else {',
        '      if (st.empty()) return false;',
        '      char top = st.top(); st.pop();',
        '      if (!isPair(top, c)) return false;',
        '    }',
        '  }',
        '  return st.empty();         // 栈空才匹配',
        '}'
      ];

      steps.push({
        type: 'stack-expr', mode: 'bracket', tokens: expr, cur: -1, stack: [], output: [], status: 'running',
        activeLine: 2, vars: { 栈顶: '空', 长度: expr.length },
        desc: `初始化空栈，准备扫描：${expr.join('')}`
      });

      let failed = false;
      for (let i = 0; i < expr.length; i++) {
        const c = expr[i];
        if ('([{'.includes(c)) {
          stack.push(c);
          steps.push({
            type: 'stack-expr', mode: 'bracket', tokens: expr, cur: i, stack: stack.slice(), output: [], status: 'running',
            activeLine: 5, vars: { 当前: c, 动作: 'push', 栈长: stack.length },
            desc: `遇到左括号 '${c}'，直接压入栈顶。`
          });
        } else {
          if (stack.length === 0) {
            failed = true;
            steps.push({
              type: 'stack-expr', mode: 'bracket', tokens: expr, cur: i, stack: [], output: [], status: 'fail',
              activeLine: 7, vars: { 当前: c, 结果: '失败' },
              desc: `遇到右括号 '${c}' 但栈为空！右括号多出，返回 false。`
            });
            break;
          }
          const top = stack.pop();
          if (top !== matchMap[c]) {
            failed = true;
            steps.push({
              type: 'stack-expr', mode: 'bracket', tokens: expr, cur: i, stack: stack.slice(), output: [], popped: top, status: 'fail',
              activeLine: 9, vars: { 当前: c, 栈顶: top, 结果: '不匹配' },
              desc: `弹出 '${top}' 与 '${c}' 不配对，返回 false！`
            });
            break;
          }
          steps.push({
            type: 'stack-expr', mode: 'bracket', tokens: expr, cur: i, stack: stack.slice(), output: [`${top}${c}`], popped: top, status: 'running',
            activeLine: 8, vars: { 配对成功: `${top}${c}`, 栈长: stack.length },
            desc: `右括号 '${c}' 与栈顶 '${top}' 配对成功！`
          });
        }
      }

      if (!failed) {
        const ok = stack.length === 0;
        steps.push({
          type: 'stack-expr', mode: 'bracket', tokens: expr, cur: expr.length, stack: stack.slice(), output: [], status: ok ? 'success' : 'fail',
          activeLine: 12, vars: { 栈空: ok ? '是' : '否' },
          desc: ok ? '扫描完毕且栈为空，完全合法匹配！' : `扫描完仍剩 ${stack.length} 个未配对左括号，返回 false！`
        });
      }
      return { code, steps, meta: { time: 'O(n)', space: 'O(n)', note: '右括号先判栈空，扫完最后再判栈空！' } };
    } else {
      const raw = (cfg.input || 'a+b*(c-d)-e/f').replace(/\s+/g, '');
      const tokens = raw.match(/[A-Za-z0-9]+|[+\-*/()]/g) || ['a', '+', 'b', '*', '(', 'c', '-', 'd', ')'];
      const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
      const stack = [];
      const output = [];
      const code = [
        '// 中缀转后缀（逆波兰式，408 必考）',
        'for (token : infix) {',
        '  if (isOperand(token)) out.push_back(token);',
        '  else if (token == "(") st.push(token);',
        '  else if (token == ")") {',
        '    while (st.top() != "(") popToOut();',
        '    st.pop();               // 丢弃左括号',
        '  } else {',
        '    while (!st.empty() && prec(st.top()) >= prec(token))',
        '      popToOut();           // 弹出 ≥ 当前优先级',
        '    st.push(token);',
        '  }',
        '}',
        'while (!st.empty()) popToOut();'
      ];

      steps.push({
        type: 'stack-expr', mode: 'infix', tokens, cur: -1, stack: [], output: [], status: 'running',
        activeLine: 1, vars: { 表达式: tokens.join(' ') },
        desc: '口诀：数直出、左括入、右括弹到左括止、符号弹出“≥自己优先级”再入栈。'
      });

      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (!'+-*/()'.includes(t)) {
          output.push(t);
          steps.push({
            type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), status: 'running',
            activeLine: 3, vars: { 当前: t, 动作: '直接输出' },
            desc: `操作数 "${t}" 直接追加到后缀输出序列。`
          });
        } else if (t === '(') {
          stack.push(t);
          steps.push({
            type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), status: 'running',
            activeLine: 4, vars: { 当前: '(', 动作: '入栈' },
            desc: '左括号 "(" 无条件压栈。'
          });
        } else if (t === ')') {
          while (stack.length && stack[stack.length - 1] !== '(') {
            const popped = stack.pop();
            output.push(popped);
            steps.push({
              type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), popped, status: 'running',
              activeLine: 6, vars: { 当前: ')', 弹出: popped },
              desc: `右括号 ")" 弹出栈顶 "${popped}" 输出，直到遇到 "("。`
            });
          }
          if (stack.length && stack[stack.length - 1] === '(') {
            stack.pop();
            steps.push({
              type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), popped: '(', status: 'running',
              activeLine: 7, vars: { 动作: '消去括号' },
              desc: '弹出并丢弃匹配的 "("。'
            });
          }
        } else {
          while (stack.length && stack[stack.length - 1] !== '(' && (prec[stack[stack.length - 1]] || 0) >= (prec[t] || 0)) {
            const popped = stack.pop();
            output.push(popped);
            steps.push({
              type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), popped, status: 'running',
              activeLine: 10, vars: { 当前: t, 弹出栈顶: popped },
              desc: `栈顶 "${popped}" 优先级 ≥ "${t}"（左优先），先弹出 "${popped}" 输出！`
            });
          }
          stack.push(t);
          steps.push({
            type: 'stack-expr', mode: 'infix', tokens, cur: i, stack: stack.slice(), output: output.slice(), status: 'running',
            activeLine: 11, vars: { 当前: t, 动作: '入栈' },
            desc: `运算符 "${t}" 压入栈顶。`
          });
        }
      }
      while (stack.length) {
        const popped = stack.pop();
        if (popped !== '(') output.push(popped);
        steps.push({
          type: 'stack-expr', mode: 'infix', tokens, cur: tokens.length, stack: stack.slice(), output: output.slice(), popped, status: 'running',
          activeLine: 14, vars: { 弹余栈: popped },
          desc: `扫完表达式，依次弹出剩余符号 "${popped}"。`
        });
      }
      steps.push({
        type: 'stack-expr', mode: 'infix', tokens, cur: tokens.length, stack: [], output: output.slice(), status: 'success',
        activeLine: 14, vars: { 结果: output.join(' ') },
        desc: `转换完成！后缀表达式：${output.join(' ')}。`
      });
      return { code, steps, meta: { time: 'O(n)', space: 'O(n)', note: '408 易错：同级运算符（如 + 遇 -）也要先弹出栈顶！' } };
    }
  }

  // ==================== 5. 循环队列 ====================
  function buildCircularQueue(cfg) {
    const MAX = 6;
    const rawOps = parseTokens(cfg.input, ['E:10', 'E:20', 'E:30', 'D', 'E:40', 'E:50', 'E:60', 'E:70', 'D', 'E:80']);
    const data = new Array(MAX).fill(null);
    let front = 0, rear = 0;
    const steps = [];

    const code = [
      '// 循环队列（牺牲 1 格判满，MAX=6 最多存 5 个）',
      'bool isEmpty() { return front == rear; }',
      'bool isFull()  { return (rear + 1) % MAX == front; }',
      'int  size()    { return (rear - front + MAX) % MAX; }',
      'bool enQueue(int x) {',
      '  if (isFull()) return false;',
      '  data[rear] = x;',
      '  rear = (rear + 1) % MAX;  // 队尾绕回',
      '  return true;',
      '}',
      'bool deQueue(int &x) {',
      '  if (isEmpty()) return false;',
      '  x = data[front];',
      '  front = (front + 1) % MAX;',
      '  return true;',
      '}'
    ];

    const snap = (line, desc, extra) => {
      const sz = (rear - front + MAX) % MAX;
      steps.push(Object.assign({
        type: 'circular-queue', max: MAX, data: data.slice(), front, rear, activeLine: line,
        vars: { front, rear, 元素数: sz, 队满: ((rear + 1) % MAX === front) ? '是' : '否' },
        desc
      }, extra || {}));
    };

    snap(2, `初始化循环队列（MAX=${MAX}，最多放 ${MAX - 1} 个），front = rear = 0。`);
    rawOps.slice(0, 14).forEach(opToken => {
      const upper = opToken.toUpperCase();
      if (upper.startsWith('D')) {
        if (front === rear) {
          snap(12, `出队 D：front == rear (${front})，队空失败！`, { warn: true });
        } else {
          const outVal = data[front], oldF = front;
          data[front] = null;
          front = (front + 1) % MAX;
          snap(14, `出队 D：取出 data[${oldF}] = ${outVal}，front 移到 ${front}。`, { activeSlot: oldF });
        }
      } else {
        const val = upper.includes(':') ? upper.split(':')[1] : opToken.replace(/^E/i, '') || '99';
        if ((rear + 1) % MAX === front) {
          snap(6, `入队 ${val}：(rear+1)%${MAX} == front(${front})，队满拒绝！（下标 ${rear} 为牺牲格）`, { activeSlot: rear, warn: true });
        } else {
          const oldR = rear;
          data[rear] = val;
          rear = (rear + 1) % MAX;
          snap(8, `入队 ${val}：写入 data[${oldR}] = ${val}，rear 移到 ${rear}。`, { activeSlot: oldR });
        }
      }
    });
    return { code, steps, meta: { time: 'O(1)', space: 'O(MAX)', note: '408 高频公式：元素个数 = (rear - front + MAX) % MAX。' } };
  }

  // ==================== 6. 二叉树遍历 ====================
  function buildTreeTraversal(cfg) {
    const mode = cfg.subMode || 'preorder';
    const raw = parseTokens(cfg.input, ['A', 'B', 'C', 'D', 'E', '#', 'F']).slice(0, 15);
    const nodes = [];
    const nodeMap = {};
    for (let i = 0; i < Math.min(15, raw.length); i++) {
      const t = raw[i];
      if (!t || t === '#' || t.toLowerCase() === 'null') continue;
      if (i > 0 && !nodeMap[Math.floor((i - 1) / 2)]) continue;
      const depth = Math.floor(Math.log2(i + 1));
      const posInLevel = i - (Math.pow(2, depth) - 1);
      const countInLevel = Math.pow(2, depth);
      const x = ((posInLevel + 0.5) / countInLevel) * 600 + 20;
      const y = 42 + depth * 64;
      const nd = { id: i, label: t, x, y, parent: i === 0 ? -1 : Math.floor((i - 1) / 2), left: -1, right: -1 };
      nodeMap[i] = nd;
      nodes.push(nd);
      if (i > 0) {
        const p = nodeMap[nd.parent];
        if (i % 2 === 1) p.left = i; else p.right = i;
      }
    }

    const steps = [], visited = [], result = [], callStack = [];
    const codeMap = {
      preorder: [
        'void PreOrder(BiTree T) {   // 前序：根-左-右',
        '  if (!T) return;',
        '  visit(T);                 // ★先访问根',
        '  PreOrder(T->lchild);',
        '  PreOrder(T->rchild);',
        '}'
      ],
      inorder: [
        'void InOrder(BiTree T) {    // 中序：左-根-右',
        '  if (!T) return;',
        '  InOrder(T->lchild);',
        '  visit(T);                 // ★中序访问根',
        '  InOrder(T->rchild);',
        '}'
      ],
      postorder: [
        'void PostOrder(BiTree T) {  // 后序：左-右-根',
        '  if (!T) return;',
        '  PostOrder(T->lchild);',
        '  PostOrder(T->rchild);',
        '  visit(T);                 // ★最后访问根',
        '}'
      ],
      levelorder: [
        'void LevelOrder(BiTree T) { // 层序：队列逐层',
        '  queue<BiTree> Q; Q.push(T);',
        '  while (!Q.empty()) {',
        '    BiTree p = Q.front(); Q.pop();',
        '    visit(p);',
        '    if (p->lchild) Q.push(p->lchild);',
        '    if (p->rchild) Q.push(p->rchild);',
        '  }',
        '}'
      ]
    };

    const snap = (activeId, line, desc, auxLabel, auxList) => {
      steps.push({
        type: 'tree', nodes, activeId, visitedIds: visited.slice(),
        auxLabel, auxList: (auxList || []).slice(), result: result.slice(), activeLine: line,
        vars: { 当前: activeId >= 0 && nodeMap[activeId] ? nodeMap[activeId].label : '无', 已输出: result.join(' ') || '空' },
        desc
      });
    };

    if (!nodeMap[0]) {
      snap(-1, 1, '树为空，请输入有效层序序列。', '辅助结构', []);
      return { code: codeMap[mode], steps, meta: { time: 'O(n)', space: 'O(h)', note: '前中后序靠栈，层序遍历靠队列。' } };
    }

    if (mode === 'levelorder') {
      const q = [0];
      snap(0, 2, `根结点 ${nodeMap[0].label} 入队。`, '队列 Q', q.map(id => nodeMap[id].label));
      while (q.length) {
        const u = q.shift(), nd = nodeMap[u];
        visited.push(u); result.push(nd.label);
        snap(u, 5, `队头 ${nd.label} 出队访问。`, '队列 Q', q.map(id => nodeMap[id].label));
        if (nd.left !== -1) { q.push(nd.left); snap(nd.left, 6, `左孩子 ${nodeMap[nd.left].label} 入队。`, '队列 Q', q.map(id => nodeMap[id].label)); }
        if (nd.right !== -1) { q.push(nd.right); snap(nd.right, 7, `右孩子 ${nodeMap[nd.right].label} 入队。`, '队列 Q', q.map(id => nodeMap[id].label)); }
      }
      snap(-1, 8, `层序遍历完成：${result.join(' ')}。`, '队列 Q', []);
    } else {
      const dfs = id => {
        if (id === -1 || !nodeMap[id]) return;
        const nd = nodeMap[id];
        callStack.push(nd.label);
        if (mode === 'preorder') {
          visited.push(id); result.push(nd.label);
          snap(id, 3, `前序：立刻访问根 ${nd.label}！`, '调用栈', callStack);
          if (nd.left !== -1) dfs(nd.left);
          if (nd.right !== -1) dfs(nd.right);
        } else if (mode === 'inorder') {
          snap(id, 3, `中序：经过 ${nd.label}，先去左子树。`, '调用栈', callStack);
          if (nd.left !== -1) dfs(nd.left);
          visited.push(id); result.push(nd.label);
          snap(id, 4, `${nd.label} 左子树完毕，访问根 ${nd.label}！`, '调用栈', callStack);
          if (nd.right !== -1) dfs(nd.right);
        } else {
          snap(id, 3, `后序：经过 ${nd.label}，先去左子树。`, '调用栈', callStack);
          if (nd.left !== -1) dfs(nd.left);
          if (nd.right !== -1) dfs(nd.right);
          visited.push(id); result.push(nd.label);
          snap(id, 5, `${nd.label} 左右子树皆完，最后访问 ${nd.label}！`, '调用栈', callStack);
        }
        callStack.pop();
      };
      dfs(0);
      snap(-1, 6, `遍历结束：${result.join(' ')}。`, '调用栈', []);
    }
    return { code: codeMap[mode], steps, meta: { time: 'O(n)', space: 'O(n)', note: '必须配合【中序遍历】才能唯一确定一棵二叉树！' } };
  }

  // ==================== 7. 二叉搜索树 (BST) ====================
  function layoutBinaryTree(treeRoot, withBF) {
    const list = [];
    let order = 0;
    function countN(n) { return n ? 1 + countN(n.left) + countN(n.right) : 0; }
    const total = Math.max(1, countN(treeRoot));
    function traverse(n, depth, parentId) {
      if (!n) return;
      traverse(n.left, depth + 1, n.id);
      const x = total === 1 ? 320 : 56 + (order / (total - 1)) * 492;
      const y = 40 + Math.min(depth, 4) * 54;
      order++;
      const obj = { id: n.id, label: String(n.val), x, y, parent: parentId };
      if (withBF) obj.bf = n.bf;
      list.push(obj);
      traverse(n.right, depth + 1, n.id);
    }
    traverse(treeRoot, 0, -1);
    return list;
  }

  function buildBST(cfg) {
    const nums = parseNums(cfg.input, [50, 30, 70, 20, 40, 60, 80, 35], 2, 10);
    const mode = cfg.subMode || 'build';
    const searchKey = Number.isFinite(Number(cfg.extra1)) ? Number(cfg.extra1) : 35;
    const steps = [];

    const codeBuild = [
      '// BST 插入：左子树 < 根 < 右子树',
      'bool BST_Insert(BiTree &T, int k) {',
      '  if (!T) { T = new BSTNode(k); return true; }',
      '  if (k == T->key) return false;',
      '  if (k < T->key) return BST_Insert(T->lchild, k);',
      '  return BST_Insert(T->rchild, k);',
      '}'
    ];
    const codeSearch = [
      '// BST 查找：每次排除一半子树',
      'BSTNode* BST_Search(BiTree T, int key) {',
      '  while (T && key != T->key) {',
      '    T = (key < T->key) ? T->lchild : T->rchild;',
      '  }',
      '  return T;',
      '}'
    ];

    let root = null, idSeed = 1;
    function cloneT(n) { return n ? { id: n.id, val: n.val, left: cloneT(n.left), right: cloneT(n.right) } : null; }
    function insertSilent(val) {
      if (!root) { root = { id: idSeed++, val, left: null, right: null }; return; }
      let cur = root;
      while (cur) {
        if (val === cur.val) return;
        if (val < cur.val) { if (!cur.left) { cur.left = { id: idSeed++, val, left: null, right: null }; return; } cur = cur.left; }
        else { if (!cur.right) { cur.right = { id: idSeed++, val, left: null, right: null }; return; } cur = cur.right; }
      }
    }

    if (mode === 'build') {
      const inserted = [];
      for (let i = 0; i < nums.length; i++) {
        const k = nums[i];
        if (!root) {
          root = { id: idSeed++, val: k, left: null, right: null };
          inserted.push(k);
          steps.push({
            type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: root.id, visitedIds: [root.id],
            result: inserted.slice(), auxLabel: '待插剩余', auxList: nums.slice(i + 1), activeLine: 3,
            vars: { 插入: k, 位置: '根结点' }, desc: `树为空，${k} 成为 BST 根结点。`
          });
          continue;
        }
        let cur = root;
        const pathIds = [];
        while (cur) {
          pathIds.push(cur.id);
          if (k === cur.val) break;
          if (k < cur.val) {
            steps.push({
              type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: cur.id, visitedIds: pathIds.slice(),
              result: inserted.slice(), auxLabel: '待插剩余', auxList: nums.slice(i + 1), activeLine: 5,
              vars: { 插入: k, 比较: `${k} < ${cur.val}` }, desc: `${k} < ${cur.val}，往左子树走。`
            });
            if (!cur.left) {
              cur.left = { id: idSeed++, val: k, left: null, right: null };
              inserted.push(k);
              steps.push({
                type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: cur.left.id, visitedIds: pathIds.concat(cur.left.id),
                result: inserted.slice(), auxLabel: '待插剩余', auxList: nums.slice(i + 1), activeLine: 3,
                vars: { 插入: k, 挂接: `${cur.val}左孩子` }, desc: `将 ${k} 挂接为 ${cur.val} 的左孩子！`
              });
              break;
            }
            cur = cur.left;
          } else {
            steps.push({
              type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: cur.id, visitedIds: pathIds.slice(),
              result: inserted.slice(), auxLabel: '待插剩余', auxList: nums.slice(i + 1), activeLine: 6,
              vars: { 插入: k, 比较: `${k} > ${cur.val}` }, desc: `${k} > ${cur.val}，往右子树走。`
            });
            if (!cur.right) {
              cur.right = { id: idSeed++, val: k, left: null, right: null };
              inserted.push(k);
              steps.push({
                type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: cur.right.id, visitedIds: pathIds.concat(cur.right.id),
                result: inserted.slice(), auxLabel: '待插剩余', auxList: nums.slice(i + 1), activeLine: 3,
                vars: { 插入: k, 挂接: `${cur.val}右孩子` }, desc: `将 ${k} 挂接为 ${cur.val} 的右孩子！`
              });
              break;
            }
            cur = cur.right;
          }
        }
      }
      const ino = [];
      (function f(n) { if (!n) return; f(n.left); ino.push(n.val); f(n.right); })(root);
      steps.push({
        type: 'tree', nodes: layoutBinaryTree(cloneT(root)), activeId: -1, visitedIds: [],
        result: ino, auxLabel: '中序(必递增)', auxList: ino, activeLine: 3,
        vars: { 结点数: ino.length }, desc: `BST 构建完毕！中序遍历 ${ino.join(' < ')} 严格升序。`
      });
      return { code: codeBuild, steps, meta: { time: '平均 O(log n)/最坏 O(n)', space: 'O(h)', note: '有序序列插入 BST 会退化成斜树，这就是 AVL 树存在的原因！' } };
    } else {
      nums.forEach(insertSilent);
      const layout = layoutBinaryTree(cloneT(root));
      let cur = root, cmp = 0;
      const pathIds = [], pathVals = [];
      steps.push({
        type: 'tree', nodes: layout, activeId: root ? root.id : -1, visitedIds: [], result: [],
        auxLabel: '比较路径', auxList: [], activeLine: 2, vars: { 目标: searchKey, 比较: 0 },
        desc: `从根出发查找 ${searchKey}。`
      });
      while (cur) {
        cmp++; pathIds.push(cur.id); pathVals.push(cur.val);
        if (searchKey === cur.val) {
          steps.push({
            type: 'tree', nodes: layout, activeId: cur.id, visitedIds: pathIds.slice(), result: pathVals.slice(),
            auxLabel: '比较路径', auxList: pathVals, activeLine: 6, vars: { 比较: cmp, 结果: '成功' },
            desc: `命中 ${searchKey}！共比较 ${cmp} 次。`
          });
          return { code: codeSearch, steps, meta: { time: '平均 O(log n)', space: 'O(1)', note: '查找比较次数不超过树高 h。' } };
        }
        const goLeft = searchKey < cur.val;
        steps.push({
          type: 'tree', nodes: layout, activeId: cur.id, visitedIds: pathIds.slice(), result: pathVals.slice(),
          auxLabel: '比较路径', auxList: pathVals, activeLine: 4, vars: { 比较: `${searchKey} ${goLeft ? '<' : '>'} ${cur.val}`, 次数: cmp },
          desc: `${searchKey} ${goLeft ? '<' : '>'} ${cur.val}，往${goLeft ? '左' : '右'}子树走。`
        });
        cur = goLeft ? cur.left : cur.right;
      }
      steps.push({
        type: 'tree', nodes: layout, activeId: -1, visitedIds: pathIds.slice(), result: pathVals.slice(),
        auxLabel: '比较路径', auxList: pathVals, activeLine: 6, vars: { 比较: cmp, 结果: '失败 NULL' },
        desc: `到达空指针 NULL，树中无 ${searchKey}（共比较 ${cmp} 次）。`
      });
      return { code: codeSearch, steps, meta: { time: '平均 O(log n)', space: 'O(1)', note: 'BST 退化成链时最坏 O(n)。' } };
    }
  }

  // ==================== 8. AVL 平衡二叉树与四种旋转（v2.0 新增！） ====================
  function buildAVL(cfg) {
    const nums = parseNums(cfg.input, [30, 10, 20], 2, 9);
    const steps = [];
    let root = null, idSeed = 1;

    const code = [
      '// AVL 插入后回溯平衡因子 BF = h(左) - h(右)',
      'if (BF(A) == +2 && BF(A->L) >= 0)  // LL型',
      '  A = RightRotate(A);              // ★右单旋',
      'if (BF(A) == -2 && BF(A->R) <= 0)  // RR型',
      '  A = LeftRotate(A);               // ★左单旋',
      'if (BF(A) == +2 && BF(A->L) < 0) { // LR型',
      '  A->L = LeftRotate(A->L);         // ①左子树左旋',
      '  A = RightRotate(A);              // ②整体右旋',
      '}',
      'if (BF(A) == -2 && BF(A->R) > 0) { // RL型',
      '  A->R = RightRotate(A->R);        // ①右子树右旋',
      '  A = LeftRotate(A);               // ②整体左旋',
      '}'
    ];

    function h(n) { return n ? n.h : 0; }
    function upd(n) {
      if (!n) return;
      n.h = Math.max(h(n.left), h(n.right)) + 1;
      n.bf = h(n.left) - h(n.right);
    }
    function cloneAvl(n) {
      if (!n) return null;
      return { id: n.id, val: n.val, h: n.h, bf: n.bf, left: cloneAvl(n.left), right: cloneAvl(n.right) };
    }
    function rotR(y) {
      const x = y.left;
      y.left = x.right;
      x.right = y;
      upd(y); upd(x);
      return x;
    }
    function rotL(x) {
      const y = x.right;
      x.right = y.left;
      y.left = x;
      upd(x); upd(y);
      return y;
    }

    const snap = (line, desc, activeId, dangerId, rotTag) => {
      steps.push({
        type: 'avl',
        nodes: layoutBinaryTree(cloneAvl(root), true),
        activeId: activeId || -1,
        dangerId: dangerId || -1,
        rotTag: rotTag || '',
        activeLine: line,
        vars: { 当前动作: rotTag || '平衡检查', 树高: h(root) },
        desc
      });
    };

    function insertAndTrace(val) {
      // 普通 BST 插入记录路径，再自底向上修复并拍快照
      if (!root) {
        root = { id: idSeed++, val, h: 1, bf: 0, left: null, right: null };
        snap(1, `插入 ${val} 作为 AVL 根结点，平衡因子 BF = 0。`, root.id, -1, '插入 ' + val);
        return;
      }
      const path = []; // [{node, dir}]
      let cur = root;
      while (cur) {
        if (val === cur.val) return;
        if (val < cur.val) {
          path.push({ node: cur, dir: 'L' });
          if (!cur.left) {
            cur.left = { id: idSeed++, val, h: 1, bf: 0, left: null, right: null };
            path.forEach(p => upd(p.node));
            for (let k = path.length - 1; k >= 0; k--) upd(path[k].node);
            snap(1, `按 BST 规则将 ${val} 插到 ${cur.val} 的左孩子，重新计算各祖先平衡因子 BF = 左高 - 右高。`, cur.left.id, -1, '插入 ' + val);
            break;
          }
          cur = cur.left;
        } else {
          path.push({ node: cur, dir: 'R' });
          if (!cur.right) {
            cur.right = { id: idSeed++, val, h: 1, bf: 0, left: null, right: null };
            for (let k = path.length - 1; k >= 0; k--) upd(path[k].node);
            snap(1, `按 BST 规则将 ${val} 插到 ${cur.val} 的右孩子，重新计算平衡因子 BF。`, cur.right.id, -1, '插入 ' + val);
            break;
          }
          cur = cur.right;
        }
      }

      // 自底向上找最小不平衡子树 A
      for (let k = path.length - 1; k >= 0; k--) {
        const A = path[k].node;
        upd(A);
        if (Math.abs(A.bf) <= 1) continue;

        const replaceChild = newSub => {
          if (k === 0) root = newSub;
          else {
            const parent = path[k - 1].node;
            if (path[k - 1].dir === 'L') parent.left = newSub;
            else parent.right = newSub;
          }
          for (let m = k - 1; m >= 0; m--) upd(path[m].node);
        };

        if (A.bf === 2 && A.left.bf >= 0) {
          snap(2, `失衡！结点 ${A.val} 的 BF = +2 且左孩子 ${A.left.val} 的 BF = ${A.left.bf} ≥ 0 → 属于【LL 型】，准备右单旋！`, A.left.id, A.id, 'LL 型失衡');
          const sub = rotR(A);
          replaceChild(sub);
          snap(3, `对 ${A.val} 执行【右单旋】：${sub.val} 提为新根，${A.val} 降为右孩子，恢复平衡！`, sub.id, -1, 'LL 右单旋完成');
        } else if (A.bf === -2 && A.right.bf <= 0) {
          snap(4, `失衡！结点 ${A.val} 的 BF = -2 且右孩子 ${A.right.val} 的 BF = ${A.right.bf} ≤ 0 → 属于【RR 型】，准备左单旋！`, A.right.id, A.id, 'RR 型失衡');
          const sub = rotL(A);
          replaceChild(sub);
          snap(5, `对 ${A.val} 执行【左单旋】：${sub.val} 提为新根，${A.val} 降为左孩子，恢复平衡！`, sub.id, -1, 'RR 左单旋完成');
        } else if (A.bf === 2 && A.left.bf < 0) {
          snap(6, `失衡！结点 ${A.val} (BF=+2) 的左孩子 ${A.left.val} (BF=-1) 呈折线 → 【LR 型】：需先左旋左子树，再整体右旋！`, A.left.id, A.id, 'LR 型失衡');
          A.left = rotL(A.left);
          upd(A);
          snap(7, `LR 第 ① 步：对左孩子执行【左旋】，拉直成 LL 形态！`, A.left.id, A.id, 'LR① 左旋完成');
          const sub = rotR(A);
          replaceChild(sub);
          snap(8, `LR 第 ② 步：对 ${A.val} 执行【右旋】，${sub.val} 登顶新根，全树恢复平衡！`, sub.id, -1, 'LR② 右旋完成');
        } else if (A.bf === -2 && A.right.bf > 0) {
          snap(10, `失衡！结点 ${A.val} (BF=-2) 的右孩子 ${A.right.val} (BF=+1) 呈折线 → 【RL 型】：需先右旋右子树，再整体左旋！`, A.right.id, A.id, 'RL 型失衡');
          A.right = rotR(A.right);
          upd(A);
          snap(11, `RL 第 ① 步：对右孩子执行【右旋】，拉直成 RR 形态！`, A.right.id, A.id, 'RL① 右旋完成');
          const sub = rotL(A);
          replaceChild(sub);
          snap(12, `RL 第 ② 步：对 ${A.val} 执行【左旋】，${sub.val} 登顶新根，全树恢复平衡！`, sub.id, -1, 'RL② 左旋完成');
        }
        break; // 插入最多一次旋转（单旋或双旋）即可全局平衡！
      }
    }

    nums.forEach(insertAndTrace);
    snap(1, `AVL 平衡二叉树构建完成！所有结点 |BF| ≤ 1，树高保持在 O(log n)。`, -1, -1, '全部平衡 ✔');
    return { code, steps, meta: { time: 'O(log n)', space: 'O(h)', note: '408 绝技：不论哪种旋转，失衡三结点中【数值居中的那个】永远会成为旋转后的新根！' } };
  }

  // ==================== 9. 大根堆构建 ====================
  function buildHeap(cfg) {
    const arr = parseNums(cfg.input, [15, 28, 10, 45, 32, 50, 18], 3, 11);
    const n = arr.length;
    const steps = [];
    let swaps = 0;

    const code = [
      '// 自底向上建大根堆（复杂度 O(n)）',
      'void BuildMaxHeap(int a[], int n) {',
      '  for (int i = n / 2 - 1; i >= 0; i--)',
      '    SiftDown(a, i, n);',
      '}',
      'void SiftDown(int a[], int k, int n) {',
      '  int mx = k, l = 2*k+1, r = 2*k+2;',
      '  if (l < n && a[l] > a[mx]) mx = l;',
      '  if (r < n && a[r] > a[mx]) mx = r;',
      '  if (mx != k) {',
      '    swap(a[k], a[mx]);',
      '    SiftDown(a, mx, n);',
      '  }',
      '}'
    ];

    const snap = (line, desc, opts) => {
      steps.push(Object.assign({
        type: 'heap', arr: arr.slice(), activeIdx: -1, compareIdxs: [], swapIdxs: [], doneFrom: n,
        activeLine: line, vars: { n, 交换: swaps }, desc
      }, opts || {}));
    };

    const startI = Math.floor(n / 2) - 1;
    snap(3, `从最后非叶子下标 ⌊n/2⌋-1 = ${startI}（值 ${arr[startI]}）开始自底向上下沉调整！`);

    function siftDown(k, doneFrom) {
      let cur = k;
      while (true) {
        const l = 2 * cur + 1, r = 2 * cur + 2;
        let largest = cur;
        const cmpList = [];
        if (l < n) cmpList.push(l);
        if (r < n) cmpList.push(r);
        snap(8, `检查下标 ${cur}（值 ${arr[cur]}）与其孩子 ${cmpList.map(idx => `a[${idx}]=${arr[idx]}`).join('、')}。`, {
          activeIdx: cur, compareIdxs: cmpList, doneFrom,
          vars: { k: cur, '左2k+1': l < n ? arr[l] : '无', '右2k+2': r < n ? arr[r] : '无', 交换: swaps }
        });
        if (l < n && arr[l] > arr[largest]) largest = l;
        if (r < n && arr[r] > arr[largest]) largest = r;
        if (largest !== cur) {
          const tmp = arr[cur]; arr[cur] = arr[largest]; arr[largest] = tmp; swaps++;
          snap(11, `较大孩子 ${arr[cur]} 上浮，原父 ${tmp} 下沉到下标 ${largest}！`, {
            activeIdx: largest, swapIdxs: [cur, largest], doneFrom,
            vars: { 交换: `${cur} ↔ ${largest}`, 累计: swaps }
          });
          cur = largest;
        } else {
          snap(10, `下标 ${cur}（值 ${arr[cur]}）已 ≥ 孩子，本子树满足大根堆。`, { activeIdx: cur, doneFrom });
          break;
        }
      }
    }

    for (let i = startI; i >= 0; i--) {
      snap(4, `开始调整以结点 [${i}]（值 ${arr[i]}）为根的子树。`, { activeIdx: i, doneFrom: i + 1 });
      siftDown(i, i + 1);
    }
    snap(5, `大根堆构建完成！堆顶最大值 a[0] = ${arr[0]}，数组 [${arr.join(', ')}]。`, {
      doneFrom: 0, vars: { 堆顶: arr[0], 总交换: swaps, 复杂度: 'O(n)' }
    });
    return { code, steps, meta: { time: '建堆 O(n)', space: 'O(1)', note: '0-indexed：左 2i+1，右 2i+2，父 ⌊(i-1)/2⌋。' } };
  }

  // ==================== 10. 哈夫曼树与 WPL ====================
  function buildHuffman(cfg) {
    const raw = parseNums(cfg.input, [2, 3, 5, 7, 11], 2, 7).map(v => Math.max(1, Math.round(v)));
    const steps = [];
    let nextId = 1;
    let forest = raw.map(w => ({ id: nextId++, weight: w, isLeaf: true, left: null, right: null }));

    const code = [
      '// 哈夫曼树：每次合并权值最小的两棵树',
      'priority_queue<Node*, vector<Node*>, cmp> pq;',
      'while (pq.size() > 1) {',
      '  Node *a = pq.top(); pq.pop();',
      '  Node *b = pq.top(); pq.pop();',
      '  Node *p = new Node(a->w + b->w, a, b);',
      '  WPL += p->w;   // ★WPL = 非叶权值之和',
      '  pq.push(p);',
      '}'
    ];

    function layoutForest(trees) {
      const flatNodes = [];
      let leafCursor = 0;
      function countL(t) { return (!t.left && !t.right) ? 1 : countL(t.left) + countL(t.right); }
      const totalLeaves = trees.reduce((s, t) => s + countL(t), 0);
      function assignPos(t, depth, parentId, edgeBit) {
        if (!t.left && !t.right) {
          const x = totalLeaves === 1 ? 320 : 48 + (leafCursor / (totalLeaves - 1)) * 544;
          leafCursor++;
          const y = 38 + depth * 54;
          flatNodes.push({ id: t.id, label: String(t.weight), isLeaf: true, x, y, parent: parentId, edgeBit });
          return x;
        }
        const lx = assignPos(t.left, depth + 1, t.id, '0');
        const rx = assignPos(t.right, depth + 1, t.id, '1');
        const x = (lx + rx) / 2, y = 38 + depth * 54;
        flatNodes.push({ id: t.id, label: String(t.weight), isLeaf: false, x, y, parent: parentId, edgeBit });
        return x;
      }
      trees.forEach(t => assignPos(t, 0, -1, ''));
      return flatNodes;
    }

    let wpl = 0;
    const mergeLog = [];
    forest.sort((a, b) => a.weight - b.weight);
    steps.push({
      type: 'huffman', nodes: layoutForest(forest), highlightIds: [], wpl: 0, codes: [], activeLine: 2,
      vars: { 森林树数: forest.length, WPL: 0 }, desc: `初始 ${raw.length} 个叶子 [${raw.join(', ')}] 放入小根堆。`
    });

    while (forest.length > 1) {
      forest.sort((a, b) => a.weight - b.weight || a.id - b.id);
      const a = forest[0], b = forest[1];
      steps.push({
        type: 'huffman', nodes: layoutForest(forest), highlightIds: [a.id, b.id], wpl, codes: [], activeLine: 4,
        vars: { 最小a: a.weight, 次小b: b.weight }, desc: `挑选权值最小的两棵树：${a.weight} 和 ${b.weight}。`
      });
      const merged = { id: nextId++, weight: a.weight + b.weight, isLeaf: false, left: a, right: b };
      wpl += merged.weight;
      mergeLog.push(merged.weight);
      forest = forest.slice(2).concat(merged);
      forest.sort((x, y) => x.weight - y.weight || x.id - y.id);
      steps.push({
        type: 'huffman', nodes: layoutForest(forest), highlightIds: [merged.id], wpl, codes: [], activeLine: 7,
        vars: { 新父结点: merged.weight, 累计WPL: wpl },
        desc: `合并得新父结点 ${merged.weight}！WPL = ${mergeLog.join('+')} = ${wpl}。`
      });
    }

    const huffCodes = [];
    (function gen(node, prefix) {
      if (!node) return;
      if (!node.left && !node.right) { huffCodes.push({ weight: node.weight, code: prefix || '0' }); return; }
      gen(node.left, prefix + '0'); gen(node.right, prefix + '1');
    })(forest[0], '');

    steps.push({
      type: 'huffman', nodes: layoutForest(forest), highlightIds: [forest[0].id], wpl, codes: huffCodes, activeLine: 9,
      vars: { WPL: wpl, 总结点数: 2 * raw.length - 1 },
      desc: `构造完成！WPL = ${wpl}，共 2n-1 = ${2 * raw.length - 1} 个结点，无度为 1 结点。`
    });
    return { code, steps, meta: { time: 'O(n log n)', space: 'O(n)', note: '秒杀技巧：WPL = 每次合并产生的新父结点之和！' } };
  }

  // ==================== 11. 六大经典排序 ====================
  function buildSorting(cfg) {
    const base = parseNums(cfg.input, [49, 38, 65, 97, 76, 13, 27, 49], 3, 10);
    const algo = cfg.subMode || 'quick';
    const arr = base.slice();
    const n = arr.length;
    const steps = [];
    let cmp = 0, mov = 0;
    const passes = [];

    const pushStep = (line, desc, opts) => {
      steps.push(Object.assign({
        type: 'sorting', arr: arr.slice(), comparing: [], swapping: [], swapPair: null,
        sorted: [], pivotIdx: -1, pointers: {}, range: null, groupIdxs: [],
        passHistory: passes.slice(), activeLine: line,
        vars: { 比较: cmp, 移动: mov }, desc
      }, opts || {}));
    };

    if (algo === 'insertion') {
      const code = [
        '// 直接插入排序（稳定）',
        'for (int i = 1; i < n; i++) {',
        '  int temp = a[i], j = i - 1;',
        '  while (j >= 0 && a[j] > temp) {',
        '    a[j + 1] = a[j]; j--;',
        '  }',
        '  a[j + 1] = temp;',
        '}'
      ];
      pushStep(1, `初始：[${arr.join(', ')}]，a[0] 默认有序。`, { sorted: [0] });
      for (let i = 1; i < n; i++) {
        const temp = arr[i];
        let j = i - 1;
        const sp = Array.from({ length: i }, (_, k) => k);
        pushStep(3, `第 ${i} 趟：取 temp = a[${i}] = ${temp} 插入有序区。`, { sorted: sp, pivotIdx: i, pointers: { i, j } });
        while (j >= 0) {
          cmp++;
          if (arr[j] > temp) {
            arr[j + 1] = arr[j]; mov++;
            pushStep(5, `a[${j}]=${arr[j]} > ${temp}，后移至下标 ${j + 1}。`, { sorted: sp, swapping: [j, j + 1], swapPair: [j, j + 1], pointers: { i, j } });
            j--;
          } else {
            pushStep(4, `a[${j}]=${arr[j]} ≤ ${temp}，停在插入位 ${j + 1}。`, { sorted: sp, comparing: [j], pointers: { i, j } });
            break;
          }
        }
        arr[j + 1] = temp; mov++;
        passes.push(`第${i}趟: [${arr.join(', ')}]`);
        pushStep(7, `落位 a[${j + 1}] = ${temp}，前 ${i + 1} 个已有序。`, { sorted: Array.from({ length: i + 1 }, (_, k) => k), pivotIdx: j + 1 });
      }
      pushStep(8, `直接插入完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
      return { code, steps, meta: { time: '最好O(n)/平均O(n²)', space: 'O(1)', note: '稳定！基本有序时接近 O(n)。' } };
    }

    if (algo === 'shell') {
      const code = [
        '// 希尔排序（缩小增量，不稳定）',
        'for (int d = n / 2; d >= 1; d /= 2) {',
        '  for (int i = d; i < n; i++) {',
        '    int temp = a[i], j = i - d;',
        '    while (j >= 0 && a[j] > temp) {',
        '      a[j + d] = a[j]; j -= d;',
        '    }',
        '    a[j + d] = temp;',
        '  }',
        '}'
      ];
      pushStep(1, `初始：[${arr.join(', ')}]，按步长 d 分组做插入排序。`);
      for (let d = Math.floor(n / 2); d >= 1; d = Math.floor(d / 2)) {
        pushStep(2, `取增量 d = ${d}，相隔 ${d} 同组排序。`, { vars: { d, 比较: cmp, 移动: mov } });
        for (let i = d; i < n; i++) {
          const temp = arr[i]; let j = i - d;
          const grp = []; for (let g = i % d; g < n; g += d) grp.push(g);
          pushStep(4, `d=${d} 组内插入 temp=a[${i}]=${temp}。`, { groupIdxs: grp, pivotIdx: i, pointers: { i, j: Math.max(0, j) } });
          while (j >= 0) {
            cmp++;
            if (arr[j] > temp) {
              arr[j + d] = arr[j]; mov++;
              pushStep(6, `同组 a[${j}]=${arr[j]} > ${temp}，跨步长 ${d} 后移。`, { groupIdxs: grp, swapping: [j, j + d], swapPair: [j, j + d], pointers: { i, j } });
              j -= d;
            } else break;
          }
          arr[j + d] = temp; mov++;
        }
        passes.push(`d=${d}: [${arr.join(', ')}]`);
        pushStep(9, `d=${d} 趟完成：[${arr.join(', ')}]。`);
      }
      pushStep(10, `希尔排序完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
      return { code, steps, meta: { time: '约 O(n^1.3)', space: 'O(1)', note: '不稳定！仅适用于顺序表（数组）。' } };
    }

    if (algo === 'bubble') {
      const code = [
        '// 冒泡排序（稳定，带提前退出）',
        'for (int i = 0; i < n - 1; i++) {',
        '  bool swapped = false;',
        '  for (int j = 0; j < n - 1 - i; j++)',
        '    if (a[j] > a[j + 1]) {',
        '      swap(a[j], a[j + 1]); swapped = true;',
        '    }',
        '  if (!swapped) break;',
        '}'
      ];
      const sorted = [];
      pushStep(1, `初始：[${arr.join(', ')}]，每趟把最大值冒到末尾。`);
      for (let i = 0; i < n - 1; i++) {
        let swapped = false;
        for (let j = 0; j < n - 1 - i; j++) {
          cmp++;
          if (arr[j] > arr[j + 1]) {
            const t = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = t; mov += 3; swapped = true;
            pushStep(6, `第 ${i + 1} 趟：交换 a[${j}] ↔ a[${j + 1}]！`, { sorted: sorted.slice(), swapping: [j, j + 1], swapPair: [j, j + 1], pointers: { j } });
          } else {
            pushStep(5, `第 ${i + 1} 趟：a[${j}]=${arr[j]} ≤ a[${j + 1}]=${arr[j + 1]}，不换。`, { sorted: sorted.slice(), comparing: [j, j + 1], pointers: { j } });
          }
        }
        sorted.push(n - 1 - i);
        passes.push(`第${i + 1}趟: [${arr.join(', ')}]`);
        if (!swapped) { pushStep(8, `零交换提前结束！`, { sorted: Array.from({ length: n }, (_, k) => k) }); break; }
        pushStep(7, `第 ${i + 1} 趟完，${arr[n - 1 - i]} 落最终位。`, { sorted: sorted.slice() });
      }
      pushStep(9, `冒泡完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
      return { code, steps, meta: { time: '最好O(n)/平均O(n²)', space: 'O(1)', note: '稳定！每趟至少 1 个元素落最终位置。' } };
    }

    if (algo === 'quick') {
      const code = [
        '// 快速排序（408 严蔚敏挖坑法）',
        'int Partition(int a[], int low, int high) {',
        '  int pivot = a[low];      // 挖左坑存枢轴',
        '  while (low < high) {',
        '    while (low < high && a[high] >= pivot) high--;',
        '    a[low] = a[high];      // 右小填左坑',
        '    while (low < high && a[low] <= pivot) low++;',
        '    a[high] = a[low];      // 左大填右坑',
        '  }',
        '  a[low] = pivot; return low;',
        '}'
      ];
      const fixed = [];
      let partCount = 0;
      pushStep(1, `初始：[${arr.join(', ')}]。采用 408 首元素挖坑法！`);
      function qsort(lo, hi) {
        if (lo > hi) return;
        if (lo === hi) { if (!fixed.includes(lo)) fixed.push(lo); return; }
        partCount++;
        let low = lo, high = hi;
        const pivot = arr[low];
        pushStep(3, `【划分 ${partCount}】区间 [${lo}..${hi}]，pivot = a[${lo}] = ${pivot}。`, {
          range: [lo, hi], pivotIdx: low, sorted: fixed.slice(), pointers: { low, high }, vars: { pivot, low, high }
        });
        while (low < high) {
          while (low < high) {
            cmp++;
            if (arr[high] >= pivot) {
              pushStep(5, `a[${high}]=${arr[high]} ≥ ${pivot}，high 左移。`, { range: [lo, hi], comparing: [high], sorted: fixed.slice(), pointers: { low, high }, vars: { pivot, low, high } });
              high--;
            } else break;
          }
          if (low < high) {
            arr[low] = arr[high]; mov++;
            pushStep(6, `右端 ${arr[high]} < ${pivot}，填进左坑 a[${low}]！`, { range: [lo, hi], swapping: [low, high], swapPair: [high, low], sorted: fixed.slice(), pointers: { low, high }, vars: { pivot, low, high } });
          }
          while (low < high) {
            cmp++;
            if (arr[low] <= pivot) {
              pushStep(7, `a[${low}]=${arr[low]} ≤ ${pivot}，low 右移。`, { range: [lo, hi], comparing: [low], sorted: fixed.slice(), pointers: { low, high }, vars: { pivot, low, high } });
              low++;
            } else break;
          }
          if (low < high) {
            arr[high] = arr[low]; mov++;
            pushStep(8, `左端 ${arr[low]} > ${pivot}，填进右坑 a[${high}]！`, { range: [lo, hi], swapping: [low, high], swapPair: [low, high], sorted: fixed.slice(), pointers: { low, high }, vars: { pivot, low, high } });
          }
        }
        arr[low] = pivot; mov++;
        fixed.push(low);
        passes.push(`划分${partCount}(枢轴${pivot}): [${arr.join(', ')}]`);
        pushStep(10, `枢轴 ${pivot} 落入最终下标 ${low}！`, { range: [lo, hi], pivotIdx: low, sorted: fixed.slice(), pointers: { low }, vars: { 就位: `a[${low}]=${pivot}` } });
        qsort(lo, low - 1);
        qsort(low + 1, hi);
      }
      qsort(0, n - 1);
      pushStep(11, `快排完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
      return { code, steps, meta: { time: '平均O(n log n)/最坏O(n²)', space: 'O(log n)', note: '不稳定！基本有序时首元素枢轴最慢。' } };
    }

    if (algo === 'merge') {
      const code = [
        '// 二路归并排序（稳定，恒为 O(n log n)）',
        'void MergeSort(int a[], int l, int r) {',
        '  if (l >= r) return;',
        '  int mid = (l + r) / 2;',
        '  MergeSort(a, l, mid);',
        '  MergeSort(a, mid + 1, r);',
        '  Merge(a, l, mid, r);     // 双指针合并',
        '}'
      ];
      pushStep(1, `初始：[${arr.join(', ')}]，分治拆到底再两两合并。`);
      function msort(l, r) {
        if (l >= r) return;
        const mid = Math.floor((l + r) / 2);
        msort(l, mid); msort(mid + 1, r);
        const tmp = []; let i = l, j = mid + 1;
        pushStep(7, `合并左段 [${l}..${mid}] 与右段 [${mid + 1}..${r}]。`, { range: [l, r], pointers: { i, j } });
        while (i <= mid && j <= r) { cmp++; tmp.push(arr[i] <= arr[j] ? arr[i++] : arr[j++]); }
        while (i <= mid) tmp.push(arr[i++]);
        while (j <= r) tmp.push(arr[j++]);
        for (let k = 0; k < tmp.length; k++) { arr[l + k] = tmp[k]; mov++; }
        passes.push(`合并[${l}..${r}]: [${arr.join(', ')}]`);
        pushStep(7, `区间 [${l}..${r}] 写回：[${tmp.join(', ')}]。`, { range: [l, r], swapping: Array.from({ length: r - l + 1 }, (_, k) => l + k) });
      }
      msort(0, n - 1);
      pushStep(8, `归并完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
      return { code, steps, meta: { time: '恒为 O(n log n)', space: 'O(n)', note: '稳定排序！需 O(n) 辅助数组。' } };
    }

    // heapSort
    const code = [
      '// 堆排序（不稳定，O(1) 空间 + O(n log n)）',
      'BuildMaxHeap(a, n);',
      'for (int end = n - 1; end > 0; end--) {',
      '  swap(a[0], a[end]);      // 堆顶换至末尾',
      '  SiftDown(a, 0, end);     // 重调前 end 个',
      '}'
    ];
    const sorted = [];
    function siftDownS(k, len) {
      let cur = k;
      while (true) {
        const l = 2 * cur + 1, r = 2 * cur + 2;
        let mx = cur;
        if (l < len) { cmp++; if (arr[l] > arr[mx]) mx = l; }
        if (r < len) { cmp++; if (arr[r] > arr[mx]) mx = r; }
        if (mx !== cur) { const t = arr[cur]; arr[cur] = arr[mx]; arr[mx] = t; mov += 3; cur = mx; }
        else break;
      }
    }
    pushStep(1, `初始：[${arr.join(', ')}]，先建大根堆。`);
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDownS(i, n);
    passes.push(`初始大根堆: [${arr.join(', ')}]`);
    pushStep(2, `大根堆建成：[${arr.join(', ')}]，堆顶 ${arr[0]} 最大！`, { pivotIdx: 0 });
    for (let end = n - 1; end > 0; end--) {
      const topVal = arr[0];
      const t = arr[0]; arr[0] = arr[end]; arr[end] = t; mov += 3;
      sorted.push(end);
      pushStep(4, `堆顶 ${topVal} 换至末尾 [${end}] 就位！`, { swapping: [0, end], swapPair: [0, end], sorted: sorted.slice(), pointers: { end } });
      siftDownS(0, end);
      passes.push(`第${n - end}趟: [${arr.join(', ')}]`);
      pushStep(5, `前 ${end} 个元素重调完成，新堆顶 ${arr[0]}。`, { pivotIdx: 0, sorted: sorted.slice() });
    }
    pushStep(6, `堆排序完成：[${arr.join(', ')}]。`, { sorted: Array.from({ length: n }, (_, k) => k) });
    return { code, steps, meta: { time: '恒为 O(n log n)', space: 'O(1)', note: '不稳定！Top-K 海量筛选首选。' } };
  }

  // ==================== 12. 二分查找 ====================
  function buildBinarySearch(cfg) {
    const raw = parseNums(cfg.input, [3, 9, 14, 21, 28, 35, 42, 56, 68, 81], 3, 12);
    const arr = raw.slice().sort((a, b) => a - b);
    const key = Number.isFinite(Number(cfg.extra1)) ? Number(cfg.extra1) : 35;
    const steps = [];
    let low = 0, high = arr.length - 1, cmp = 0;

    const code = [
      '// 二分查找（左闭右闭 [low, high]）',
      'int BinarySearch(int a[], int n, int key) {',
      '  int low = 0, high = n - 1;',
      '  while (low <= high) {    // ★一定是 <=',
      '    int mid = low + (high - low) / 2;',
      '    if (a[mid] == key) return mid;',
      '    else if (a[mid] > key) high = mid - 1;',
      '    else low = mid + 1;',
      '  }',
      '  return -1;',
      '}'
    ];

    steps.push({
      type: 'binary-search', arr, low, high, mid: -1, foundIdx: -1, activeLine: 3,
      vars: { key, low, high, 最多比较: Math.floor(Math.log2(arr.length)) + 1 },
      desc: `有序数组查找 key = ${key}，初始区间 [${low}, ${high}]。`
    });
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      cmp++;
      steps.push({
        type: 'binary-search', arr, low, high, mid, foundIdx: -1, activeLine: 5,
        vars: { key, low, mid, high, 'a[mid]': arr[mid], 次数: cmp },
        desc: `第 ${cmp} 次：mid = ${mid}，检查 a[${mid}] = ${arr[mid]}。`
      });
      if (arr[mid] === key) {
        steps.push({
          type: 'binary-search', arr, low, high, mid, foundIdx: mid, activeLine: 6,
          vars: { 命中下标: mid, 比较次数: cmp }, desc: `命中！a[${mid}] == ${key}，共比较 ${cmp} 次。`
        });
        return { code, steps, meta: { time: 'O(log n)', space: 'O(1)', note: '最多比较 ⌊log₂n⌋ + 1 次。' } };
      } else if (arr[mid] > key) {
        high = mid - 1;
        steps.push({
          type: 'binary-search', arr, low, high, mid, foundIdx: -1, activeLine: 7,
          vars: { 比较: `${arr[mid]} > ${key}`, 新区间: `[${low}, ${high}]` },
          desc: `a[${mid}] > ${key}，收缩右边界 high = ${high}。`
        });
      } else {
        low = mid + 1;
        steps.push({
          type: 'binary-search', arr, low, high, mid, foundIdx: -1, activeLine: 8,
          vars: { 比较: `${arr[mid]} < ${key}`, 新区间: `[${low}, ${high}]` },
          desc: `a[${mid}] < ${key}，收缩左边界 low = ${low}。`
        });
      }
    }
    steps.push({
      type: 'binary-search', arr, low, high, mid: -1, foundIdx: -1, failed: true, activeLine: 10,
      vars: { 比较次数: cmp, 结果: '失败 -1' }, desc: `low > high，查找失败返回 -1。`
    });
    return { code, steps, meta: { time: 'O(log n)', space: 'O(1)', note: '链表无法 O(log n) 二分查找！' } };
  }

  // ==================== 13. 图遍历 (BFS / DFS) ====================
  const GRAPH_PRESETS = {
    undirected6: {
      name: '无向连通图 (6顶点)', directed: false,
      nodes: [
        { id: 0, label: '0', x: 110, y: 120 }, { id: 1, label: '1', x: 250, y: 50 },
        { id: 2, label: '2', x: 250, y: 195 }, { id: 3, label: '3', x: 410, y: 50 },
        { id: 4, label: '4', x: 410, y: 195 }, { id: 5, label: '5', x: 540, y: 120 }
      ],
      edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [3, 5], [4, 5]]
    },
    textbook7: {
      name: '经典7顶点图', directed: false,
      nodes: [
        { id: 0, label: '0', x: 95, y: 125 }, { id: 1, label: '1', x: 215, y: 45 },
        { id: 2, label: '2', x: 215, y: 205 }, { id: 3, label: '3', x: 350, y: 45 },
        { id: 4, label: '4', x: 350, y: 125 }, { id: 5, label: '5', x: 350, y: 205 },
        { id: 6, label: '6', x: 515, y: 125 }
      ],
      edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [5, 6]]
    },
    directed6: {
      name: '有向图 (6顶点)', directed: true,
      nodes: [
        { id: 0, label: '0', x: 100, y: 120 }, { id: 1, label: '1', x: 250, y: 48 },
        { id: 2, label: '2', x: 250, y: 195 }, { id: 3, label: '3', x: 415, y: 48 },
        { id: 4, label: '4', x: 415, y: 195 }, { id: 5, label: '5', x: 545, y: 120 }
      ],
      edges: [[0, 1], [0, 2], [1, 3], [2, 1], [2, 4], [3, 5], [4, 3], [4, 5]]
    }
  };

  function buildGraphTraversal(cfg) {
    const mode = cfg.subMode || 'bfs';
    const g = GRAPH_PRESETS[cfg.input] || GRAPH_PRESETS.undirected6;
    const start = clamp(Number.isFinite(Number(cfg.extra1)) ? Math.floor(Number(cfg.extra1)) : 0, 0, g.nodes.length - 1);
    const adj = Array.from({ length: g.nodes.length }, () => []);
    g.edges.forEach(([u, v]) => { adj[u].push(v); if (!g.directed) adj[v].push(u); });
    adj.forEach(l => l.sort((a, b) => a - b));

    const steps = [], visited = new Set(), order = [], treeEdges = [];
    if (mode === 'bfs') {
      const code = [
        '// BFS 广度优先（队列，无权图最短路）',
        'void BFS(int start) {',
        '  queue<int> Q; vis[start]=1; Q.push(start);',
        '  while (!Q.empty()) {',
        '    int u = Q.front(); Q.pop(); visit(u);',
        '    for (int v : adj[u])',
        '      if (!vis[v]) { vis[v]=1; Q.push(v); }',
        '  }',
        '}'
      ];
      const q = [start]; visited.add(start);
      steps.push({
        type: 'graph', graph: g, activeNode: start, visited: [start], frontier: q.slice(),
        treeEdges: [], order: [], auxLabel: '队列 Q', auxList: q.slice(), activeLine: 3,
        vars: { 起点: start, 队列: q.join(',') }, desc: `起点 ${start} 标记已访问并入队。`
      });
      while (q.length) {
        const u = q.shift(); order.push(u);
        steps.push({
          type: 'graph', graph: g, activeNode: u, visited: Array.from(visited), frontier: q.slice(),
          treeEdges: treeEdges.slice(), order: order.slice(), auxLabel: '队列 Q', auxList: q.slice(), activeLine: 5,
          vars: { 出队: u, 序列: order.join('→') }, desc: `顶点 ${u} 出队并访问，扫描邻接点 [${adj[u].join(',')}].`
        });
        for (const v of adj[u]) {
          if (!visited.has(v)) {
            visited.add(v); q.push(v); treeEdges.push([u, v]);
            steps.push({
              type: 'graph', graph: g, activeNode: u, checkingEdge: [u, v], visited: Array.from(visited),
              frontier: q.slice(), treeEdges: treeEdges.slice(), order: order.slice(), auxLabel: '队列 Q', auxList: q.slice(), activeLine: 7,
              vars: { 新发现: v, 队列: q.join(',') }, desc: `发现未访问邻接点 ${v}，立即标 vis[${v}]=1 并入队！`
            });
          }
        }
      }
      steps.push({
        type: 'graph', graph: g, activeNode: -1, visited: Array.from(visited), frontier: [],
        treeEdges: treeEdges.slice(), order: order.slice(), auxLabel: '队列 Q', auxList: [], activeLine: 9,
        vars: { BFS序列: order.join('→') }, desc: `BFS 完成：${order.join(' → ')}。`
      });
      return { code, steps, meta: { time: 'O(V+E) / O(V²)', space: 'O(V)', note: '入队时立即标 visited，防重复入队！' } };
    } else {
      const code = [
        '// DFS 深度优先（递归栈，撞墙回溯）',
        'void DFS(int u) {',
        '  vis[u] = true; visit(u);',
        '  for (int v : adj[u]) {',
        '    if (!vis[v]) DFS(v);',
        '  }',
        '}'
      ];
      const st = [];
      function dfs(u, from) {
        visited.add(u); order.push(u); st.push(u);
        if (from !== -1) treeEdges.push([from, u]);
        steps.push({
          type: 'graph', graph: g, activeNode: u, checkingEdge: from !== -1 ? [from, u] : null,
          visited: Array.from(visited), frontier: st.slice(), treeEdges: treeEdges.slice(), order: order.slice(),
          auxLabel: '递归栈', auxList: st.slice(), activeLine: 3, vars: { 当前: u, 序列: order.join('→') },
          desc: `访问顶点 ${u}，按编号顺序探测邻接点。`
        });
        for (const v of adj[u]) {
          if (!visited.has(v)) {
            steps.push({
              type: 'graph', graph: g, activeNode: u, checkingEdge: [u, v], visited: Array.from(visited),
              frontier: st.slice(), treeEdges: treeEdges.slice(), order: order.slice(),
              auxLabel: '递归栈', auxList: st.slice(), activeLine: 5, vars: { 深入: `${u}→${v}` },
              desc: `沿边 ${u} → ${v} 深入递归！`
            });
            dfs(v, u);
          }
        }
        st.pop();
      }
      dfs(start, -1);
      steps.push({
        type: 'graph', graph: g, activeNode: -1, visited: Array.from(visited), frontier: [],
        treeEdges: treeEdges.slice(), order: order.slice(), auxLabel: '递归栈', auxList: [], activeLine: 7,
        vars: { DFS序列: order.join('→') }, desc: `DFS 完成：${order.join(' → ')}。`
      });
      return { code, steps, meta: { time: 'O(V+E) / O(V²)', space: 'O(V)', note: '邻接矩阵遍历序列唯一，邻接表不唯一！' } };
    }
  }

  // ==================== 14. Dijkstra & Prim ====================
  const WEIGHTED_PRESETS = {
    classic5: {
      name: '408 经典带权图 (5顶点)',
      nodes: [
        { id: 0, label: '0', x: 95, y: 120 }, { id: 1, label: '1', x: 255, y: 45 },
        { id: 2, label: '2', x: 255, y: 195 }, { id: 3, label: '3', x: 435, y: 45 },
        { id: 4, label: '4', x: 435, y: 195 }
      ],
      edges: [[0, 1, 10], [0, 2, 3], [1, 2, 4], [1, 3, 2], [2, 3, 8], [2, 4, 2], [3, 4, 7]]
    },
    network6: {
      name: '进阶6顶点带权图',
      nodes: [
        { id: 0, label: '0', x: 85, y: 120 }, { id: 1, label: '1', x: 225, y: 42 },
        { id: 2, label: '2', x: 225, y: 198 }, { id: 3, label: '3', x: 390, y: 42 },
        { id: 4, label: '4', x: 390, y: 198 }, { id: 5, label: '5', x: 540, y: 120 }
      ],
      edges: [[0, 1, 3], [0, 2, 1], [1, 2, 2], [1, 3, 4], [2, 3, 5], [2, 4, 6], [3, 4, 2], [3, 5, 4], [4, 5, 6]]
    }
  };

  function buildGraphAlgo(cfg) {
    const mode = cfg.subMode || 'dijkstra';
    const g = WEIGHTED_PRESETS[cfg.input] || WEIGHTED_PRESETS.classic5;
    const n = g.nodes.length;
    const start = clamp(Number.isFinite(Number(cfg.extra1)) ? Math.floor(Number(cfg.extra1)) : 0, 0, n - 1);
    const INF = 9999;
    const adj = Array.from({ length: n }, () => []);
    g.edges.forEach(([u, v, w]) => { adj[u].push([v, w]); adj[v].push([u, w]); });
    const steps = [];

    if (mode === 'dijkstra') {
      const code = [
        '// Dijkstra 单源最短路（无负权边）',
        'dist[start] = 0;  // 其余初始化 ∞',
        'for (int r = 0; r < n; r++) {',
        '  int u = argmin(未确定点中 dist 最小);',
        '  final[u] = true;',
        '  for (auto [v, w] : adj[u])',
        '    if (!final[v] && dist[u]+w < dist[v]) {',
        '      dist[v] = dist[u] + w; path[v] = u;',
        '    }',
        '}'
      ];
      const dist = new Array(n).fill(INF), path = new Array(n).fill(-1), fin = new Array(n).fill(false);
      dist[start] = 0;
      const mk = () => g.nodes.map(nd => ({ v: nd.id, done: fin[nd.id], val: dist[nd.id] >= INF ? '∞' : String(dist[nd.id]), prev: path[nd.id] === -1 ? '-' : String(path[nd.id]) }));
      const te = () => { const r = []; for (let i = 0; i < n; i++) if (fin[i] && path[i] !== -1) r.push([path[i], i]); return r; };

      steps.push({ type: 'graph-weighted', mode: 'dijkstra', graph: g, activeNode: start, visited: [], treeEdges: [], table: mk(), activeLine: 2, vars: { 源点: start }, desc: `初始化 dist[${start}] = 0，其余 ∞。` });
      for (let r = 0; r < n; r++) {
        let u = -1;
        for (let i = 0; i < n; i++) if (!fin[i] && (u === -1 || dist[i] < dist[u])) u = i;
        if (u === -1 || dist[u] >= INF) break;
        fin[u] = true;
        steps.push({ type: 'graph-weighted', mode: 'dijkstra', graph: g, activeNode: u, visited: g.nodes.filter(d => fin[d.id]).map(d => d.id), treeEdges: te(), table: mk(), activeLine: 5, vars: { 选中u: u, 'dist[u]': dist[u] }, desc: `第 ${r + 1} 轮：确定 dist 最小的顶点 ${u}（dist=${dist[u]}）。` });
        for (const [v, w] of adj[u]) {
          if (!fin[v] && dist[u] + w < dist[v]) {
            const oldD = dist[v] >= INF ? '∞' : dist[v];
            dist[v] = dist[u] + w; path[v] = u;
            steps.push({ type: 'graph-weighted', mode: 'dijkstra', graph: g, activeNode: u, checkingEdge: [u, v], visited: g.nodes.filter(d => fin[d.id]).map(d => d.id), treeEdges: te(), table: mk(), activeLine: 8, vars: { 松弛: `${u}→${v}`, 更新: `${oldD}→${dist[v]}` }, desc: `松弛成功：dist[${v}] 从 ${oldD} 降至 ${dist[v]}！` });
          }
        }
      }
      steps.push({ type: 'graph-weighted', mode: 'dijkstra', graph: g, activeNode: -1, visited: g.nodes.filter(d => fin[d.id]).map(d => d.id), treeEdges: te(), table: mk(), activeLine: 10, vars: { 状态: '全部确定' }, desc: `Dijkstra 完成！下表为源点 ${start} 到各点最短距。` });
      return { code, steps, meta: { time: 'O(V²) / O(E log V)', space: 'O(V)', note: '含负权边时 Dijkstra 失效！' } };
    } else {
      const code = [
        '// Prim 最小生成树（按点扩张，适合稠密图）',
        'lowCost[start] = 0;',
        'for (int r = 0; r < n; r++) {',
        '  int u = argmin(未入树点中 lowCost 最小);',
        '  inMST[u] = true; total += lowCost[u];',
        '  for (auto [v, w] : adj[u])',
        '    if (!inMST[v] && w < lowCost[v]) {',
        '      lowCost[v] = w; parent[v] = u;',
        '    }',
        '}'
      ];
      const lc = new Array(n).fill(INF), par = new Array(n).fill(-1), inM = new Array(n).fill(false);
      lc[start] = 0; let totalW = 0; const mstE = [];
      const mk = () => g.nodes.map(nd => ({ v: nd.id, done: inM[nd.id], val: lc[nd.id] >= INF ? '∞' : String(lc[nd.id]), prev: par[nd.id] === -1 ? '-' : String(par[nd.id]) }));

      steps.push({ type: 'graph-weighted', mode: 'prim', graph: g, activeNode: start, visited: [], treeEdges: [], table: mk(), activeLine: 2, vars: { 起点: start, 总权: 0 }, desc: `Prim 启动：从顶点 ${start} 开始按点扩张。` });
      for (let r = 0; r < n; r++) {
        let u = -1;
        for (let i = 0; i < n; i++) if (!inM[i] && (u === -1 || lc[i] < lc[u])) u = i;
        if (u === -1 || lc[u] >= INF) break;
        inM[u] = true; totalW += lc[u];
        if (par[u] !== -1) mstE.push([par[u], u]);
        steps.push({ type: 'graph-weighted', mode: 'prim', graph: g, activeNode: u, visited: g.nodes.filter(d => inM[d.id]).map(d => d.id), treeEdges: mstE.slice(), table: mk(), activeLine: 5, vars: { 入树点: u, 总权: totalW }, desc: par[u] === -1 ? `起点 ${u} 入树。` : `选中边 (${par[u]}-${u}, 权 ${lc[u]})，总权 = ${totalW}。` });
        for (const [v, w] of adj[u]) {
          if (!inM[v] && w < lc[v]) {
            const oldC = lc[v] >= INF ? '∞' : lc[v];
            lc[v] = w; par[v] = u;
            steps.push({ type: 'graph-weighted', mode: 'prim', graph: g, activeNode: u, checkingEdge: [u, v], visited: g.nodes.filter(d => inM[d.id]).map(d => d.id), treeEdges: mstE.slice(), table: mk(), activeLine: 8, vars: { 候选边: `${u}-${v}`, 更新: `${oldC}→${w}` }, desc: `更新 lowCost[${v}] = ${w}（只比单边权 w！）。` });
          }
        }
      }
      steps.push({ type: 'graph-weighted', mode: 'prim', graph: g, activeNode: -1, visited: g.nodes.filter(d => inM[d.id]).map(d => d.id), treeEdges: mstE.slice(), table: mk(), activeLine: 10, vars: { 边数: mstE.length, 最小总权: totalW }, desc: `Prim 完成！共 ${mstE.length} 条边，最小总权值 = ${totalW}。` });
      return { code, steps, meta: { time: 'O(V²)', space: 'O(V)', note: 'Prim 比较单边权 w；Dijkstra 比较累计 dist[u]+w！' } };
    }
  }

  // ==================== 15. 并查集路径压缩 & Kruskal MST（v2.0 新增！） ====================
  function buildKruskal(cfg) {
    const mode = cfg.subMode || 'kruskal';
    const steps = [];

    if (mode === 'union-find') {
      const n = 6;
      const parent = Array.from({ length: n }, (_, i) => i);
      const rawOps = parseTokens(cfg.input, ['U:4-3', 'U:3-2', 'U:2-1', 'U:1-0', 'F:4', 'U:5-3', 'F:5']);
      const code = [
        '// 并查集（带路径压缩 Find，均摊 O(α(n)) ≈ O(1)）',
        'int find(int x) {',
        '  if (parent[x] != x)',
        '    parent[x] = find(parent[x]); // ★路径压缩直连根',
        '  return parent[x];',
        '}',
        'void unite(int a, int b) {',
        '  int ra = find(a), rb = find(b);',
        '  if (ra != rb) parent[ra] = rb; // 合并两棵树',
        '}'
      ];

      function layoutUF() {
        const children = Array.from({ length: n }, () => []);
        const roots = [];
        for (let i = 0; i < n; i++) {
          if (parent[i] === i) roots.push(i);
          else children[parent[i]].push(i);
        }
        const nodes = [];
        let cursor = 0;
        function countSub(u) { return children[u].length ? children[u].reduce((s, c) => s + countSub(c), 0) : 1; }
        const totalLeaves = roots.reduce((s, r) => s + countSub(r), 0);
        function place(u, depth, parId) {
          if (!children[u].length) {
            const x = totalLeaves === 1 ? 320 : 58 + (cursor / (totalLeaves - 1)) * 524;
            cursor++;
            const y = 42 + Math.min(depth, 4) * 48;
            nodes.push({ id: u, label: String(u), x, y, parent: parId });
            return x;
          }
          const xs = children[u].map(c => place(c, depth + 1, u));
          const x = (xs[0] + xs[xs.length - 1]) / 2;
          const y = 42 + Math.min(depth, 4) * 48;
          nodes.push({ id: u, label: String(u), x, y, parent: parId });
          return x;
        }
        roots.forEach(r => place(r, 0, -1));
        return nodes;
      }

      const snapUF = (line, desc, activeId, visitedIds) => {
        steps.push({
          type: 'tree', nodes: layoutUF(), activeId: activeId != null ? activeId : -1,
          visitedIds: visitedIds || [], auxLabel: 'parent[] 数组', auxList: parent.map((p, i) => `${i}→${p}`),
          result: [], activeLine: line, vars: { 集合数: parent.filter((p, i) => p === i).length }, desc
        });
      };

      snapUF(1, '初始 6 个独立元素 (0..5)，每个元素都是自己的根：parent[i] = i。');
      rawOps.slice(0, 10).forEach(op => {
        const up = op.toUpperCase();
        if (up.startsWith('U:')) {
          const parts = up.slice(2).split(/[-,]/).map(Number);
          if (parts.length >= 2 && parts[0] >= 0 && parts[0] < n && parts[1] >= 0 && parts[1] < n) {
            const a = parts[0], b = parts[1];
            let ra = a; while (parent[ra] !== ra) ra = parent[ra];
            let rb = b; while (parent[rb] !== rb) rb = parent[rb];
            if (ra !== rb) {
              parent[ra] = rb;
              snapUF(9, `执行 Union(${a}, ${b})：根 ${ra} 挂到根 ${rb} 下面！`, ra, [ra, rb]);
            } else {
              snapUF(9, `Union(${a}, ${b})：两者已在同一集合（同根 ${ra}），无需合并。`, a, [ra]);
            }
          }
        } else if (up.startsWith('F:')) {
          const x = Number(up.slice(2));
          if (x >= 0 && x < n) {
            const chain = [];
            let cur = x;
            while (parent[cur] !== cur) { chain.push(cur); cur = parent[cur]; }
            const rootId = cur;
            snapUF(3, `执行 Find(${x})：沿路径 ${chain.concat(rootId).join(' → ')} 找到根结点 ${rootId}！`, x, chain.concat(rootId));
            if (chain.length > 1) {
              chain.forEach(nd => { parent[nd] = rootId; });
              snapUF(4, `★路径压缩生效！路径上 [${chain.join(', ')}] 全部直接指向根 ${rootId}，树瞬间压扁！`, rootId, chain.concat(rootId));
            }
          }
        }
      });
      return { code, steps, meta: { time: '均摊 O(α(n)) ≈ O(1)', space: 'O(n)', note: '并查集是 Kruskal 判环和无向图连通分量统计的标配工具！' } };
    }

    // Kruskal MST mode
    const g = WEIGHTED_PRESETS[cfg.input] || WEIGHTED_PRESETS.classic5;
    const n = g.nodes.length;
    const edges = g.edges.slice().sort((a, b) => a[2] - b[2]);
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const mstEdges = [];
    let totalW = 0;

    const code = [
      '// Kruskal 最小生成树（按边贪心 + 并查集判环，适合稀疏图）',
      'sort(edges.begin(), edges.end(), byWeight); // 边按权升序',
      'for (auto [u, v, w] : edges) {',
      '  int ru = find(u), rv = find(v);',
      '  if (ru != rv) {               // ★不同集合不构成环',
      '    parent[ru] = rv;            // 合并集合',
      '    mst.push_back({u, v}); total += w;',
      '    if (mst.size() == n - 1) break;',
      '  } // 否则同根成环，直接舍弃！',
      '}'
    ];

    const mkTable = () => g.nodes.map(nd => ({
      v: nd.id,
      done: mstEdges.some(([a, b]) => a === nd.id || b === nd.id),
      val: '根 ' + find(nd.id),
      prev: String(parent[nd.id])
    }));

    steps.push({
      type: 'graph-weighted', mode: 'kruskal', graph: g, activeNode: -1, visited: [], treeEdges: [],
      table: mkTable(), activeLine: 2, vars: { 边总数: edges.length, MST总权: 0 },
      desc: `将全部 ${edges.length} 条边按权值从小到大排序：${edges.map(e => `(${e[0]}-${e[1]}:${e[2]})`).join(' ')}。`
    });

    for (const [u, v, w] of edges) {
      const ru = find(u), rv = find(v);
      if (ru !== rv) {
        parent[ru] = rv;
        mstEdges.push([u, v]);
        totalW += w;
        const visSet = new Set(); mstEdges.forEach(([a, b]) => { visSet.add(a); visSet.add(b); });
        steps.push({
          type: 'graph-weighted', mode: 'kruskal', graph: g, activeNode: u, checkingEdge: [u, v],
          visited: Array.from(visSet), treeEdges: mstEdges.slice(), table: mkTable(), activeLine: 7,
          vars: { 选中边: `${u}-${v}(权${w})`, 已选边数: `${mstEdges.length}/${n - 1}`, 总权: totalW },
          desc: `考察最轻边 (${u}-${v}, 权 ${w})：find(${u})=${ru} ≠ find(${v})=${rv}，不成环！收入 MST，总权 = ${totalW}。`
        });
        if (mstEdges.length === n - 1) break;
      } else {
        const visSet = new Set(); mstEdges.forEach(([a, b]) => { visSet.add(a); visSet.add(b); });
        steps.push({
          type: 'graph-weighted', mode: 'kruskal', graph: g, activeNode: -1, rejectedEdge: [u, v],
          visited: Array.from(visSet), treeEdges: mstEdges.slice(), table: mkTable(), activeLine: 9,
          vars: { 舍弃边: `${u}-${v}(权${w})`, 共同根: ru },
          desc: `考察边 (${u}-${v}, 权 ${w})：find(${u}) == find(${v}) == ${ru}！选它会形成回路，直接舍弃！`
        });
      }
    }

    steps.push({
      type: 'graph-weighted', mode: 'kruskal', graph: g, activeNode: -1,
      visited: g.nodes.map(nd => nd.id), treeEdges: mstEdges.slice(), table: mkTable(), activeLine: 8,
      vars: { 边数: mstEdges.length, 最小总权: totalW },
      desc: `Kruskal 最小生成树完成！选满 V-1 = ${mstEdges.length} 条边，总权值 = ${totalW}（与 Prim 结果一致）。`
    });

    return { code, steps, meta: { time: 'O(E log E)', space: 'O(V)', note: '稀疏图用 Kruskal（按边排 + 并查集），稠密图用 Prim！' } };
  }

  // ==================== 15 套算法注册目录 ====================
  const CATALOG = [
    {
      id: 'linked-list', cat: 'linear', catName: '线性表/串', name: '单链表插删', subtitle: '指针先接后继防断链',
      subModes: [{ id: 'insert', label: '按位插入' }, { id: 'delete', label: '按位删除' }, { id: 'head-insert', label: '头插法' }],
      defaultInput: '10, 20, 30, 40', inputLabel: '链表初始值', extra1Label: '插入值 e', defaultExtra1: '25', extra2Label: '位序 i (1起)', defaultExtra2: '3',
      presets: [
        { label: '中间插25', input: '10, 20, 30, 40', subMode: 'insert', extra1: '25', extra2: '3' },
        { label: '删第2位', input: '10, 20, 30, 40', subMode: 'delete', extra1: '25', extra2: '2' },
        { label: '头插99', input: '10, 20, 30, 40', subMode: 'head-insert', extra1: '99', extra2: '1' }
      ],
      build: buildLinkedList
    },
    {
      id: 'seq-list', cat: 'linear', catName: '线性表/串', name: '顺序表插删', subtitle: '元素搬移方向与次数',
      subModes: [{ id: 'insert', label: '按位插入' }, { id: 'delete', label: '按位删除' }],
      defaultInput: '12, 25, 38, 50, 64', inputLabel: '数组元素', extra1Label: '插入值 e', defaultExtra1: '30', extra2Label: '位序 i (1起)', defaultExtra2: '3',
      presets: [
        { label: '插第3位', input: '12, 25, 38, 50, 64', subMode: 'insert', extra1: '30', extra2: '3' },
        { label: '表头插入(最坏)', input: '12, 25, 38, 50, 64', subMode: 'insert', extra1: '5', extra2: '1' },
        { label: '删第2位', input: '12, 25, 38, 50, 64', subMode: 'delete', extra1: '0', extra2: '2' }
      ],
      build: buildSeqList
    },
    {
      id: 'kmp', cat: 'linear', catName: '线性表/串', name: 'KMP 匹配与 next', subtitle: '主串零回溯 + next推导',
      subModes: [{ id: 'match', label: 'KMP 匹配过程' }, { id: 'next', label: 'next 数组推导' }],
      defaultInput: 'ABABABCABA, ABABC', inputLabel: '主串, 模式串 (推导next只填模式串)',
      presets: [
        { label: '经典KMP匹配', input: 'ABABABCABA, ABABC', subMode: 'match' },
        { label: '严蔚敏ABAABCAC', input: 'ABAABCAC', subMode: 'next' },
        { label: 'ABABAAAB推导', input: 'ABABAAAB', subMode: 'next' }
      ],
      build: buildKMP
    },
    {
      id: 'stack-expr', cat: 'stack', catName: '栈和队列', name: '栈：表达式/括号', subtitle: '中缀转后缀 & 括号匹配',
      subModes: [{ id: 'infix', label: '中缀转后缀' }, { id: 'bracket', label: '括号匹配' }],
      defaultInput: 'a+b*(c-d)-e/f', inputLabel: '表达式 / 括号串',
      presets: [
        { label: '408经典中缀', input: 'a+b*(c-d)-e/f', subMode: 'infix' },
        { label: '嵌套括号式', input: '(a+b)*c-(d+e)/f', subMode: 'infix' },
        { label: '合法括号', input: '{[()()]}', subMode: 'bracket' },
        { label: '错配括号', input: '{[(])}', subMode: 'bracket' }
      ],
      build: buildStackExpr
    },
    {
      id: 'circular-queue', cat: 'stack', catName: '栈和队列', name: '循环队列', subtitle: '环形指针判空与判满',
      subModes: [],
      defaultInput: 'E:10, E:20, E:30, D, E:40, E:50, E:60, E:70, D, E:80', inputLabel: '操作序列 (E:值 入队, D 出队)',
      presets: [
        { label: '绕回+判满', input: 'E:10, E:20, E:30, D, E:40, E:50, E:60, E:70, D, E:80' },
        { label: '连续填满5格', input: 'E:1, E:2, E:3, E:4, E:5, E:6' },
        { label: '队空出队测试', input: 'E:8, D, D, E:15, E:22' }
      ],
      build: buildCircularQueue
    },
    {
      id: 'tree-traversal', cat: 'tree', catName: '树和堆', name: '二叉树遍历', subtitle: '前/中/后/层序与调用栈',
      subModes: [{ id: 'preorder', label: '前序' }, { id: 'inorder', label: '中序' }, { id: 'postorder', label: '后序' }, { id: 'levelorder', label: '层序' }],
      defaultInput: 'A, B, C, D, E, #, F', inputLabel: '层序序列 (# 表空)',
      presets: [
        { label: '408 经典树', input: 'A, B, C, D, E, #, F', subMode: 'preorder' },
        { label: '满二叉树', input: '1, 2, 3, 4, 5, 6, 7', subMode: 'inorder' },
        { label: '非对称树', input: 'A, B, C, #, D, E, #, #, #, F', subMode: 'postorder' }
      ],
      build: buildTreeTraversal
    },
    {
      id: 'bst', cat: 'tree', catName: '树和堆', name: '二叉搜索树 BST', subtitle: '左小右大插查动态建树',
      subModes: [{ id: 'build', label: '插入建树' }, { id: 'search', label: '查找目标' }],
      defaultInput: '50, 30, 70, 20, 40, 60, 80, 35', inputLabel: '关键字序列', extra1Label: '查找 key', defaultExtra1: '35',
      presets: [
        { label: '均衡插入', input: '50, 30, 70, 20, 40, 60, 80, 35', subMode: 'build', extra1: '35' },
        { label: '查找成功(35)', input: '50, 30, 70, 20, 40, 60, 80, 35', subMode: 'search', extra1: '35' },
        { label: '有序退化斜树', input: '10, 20, 30, 40, 50', subMode: 'build', extra1: '40' }
      ],
      build: buildBST
    },
    {
      id: 'avl', cat: 'tree', catName: '树和堆', name: 'AVL 平衡旋转', subtitle: 'LL/RR/LR/RL 四种旋转',
      subModes: [],
      defaultInput: '30, 10, 20', inputLabel: '依次插入的关键字 (2~9个)',
      presets: [
        { label: 'LL 右单旋', input: '30, 20, 10' },
        { label: 'RR 左单旋', input: '10, 20, 30' },
        { label: 'LR 先左后右', input: '30, 10, 20' },
        { label: 'RL 先右后左', input: '10, 30, 20' },
        { label: '连续多次旋转', input: '30, 20, 40, 10, 25, 5, 22, 27, 26' }
      ],
      build: buildAVL
    },
    {
      id: 'heap', cat: 'tree', catName: '树和堆', name: '大根堆构建', subtitle: '树形与数组联动下沉',
      subModes: [],
      defaultInput: '15, 28, 10, 45, 32, 50, 18', inputLabel: '初始数组',
      presets: [
        { label: '经典7元素', input: '15, 28, 10, 45, 32, 50, 18' },
        { label: '408 教材例题', input: '53, 17, 78, 9, 45, 65, 87, 32' },
        { label: '升序变大根堆', input: '10, 20, 30, 40, 50, 60, 70' }
      ],
      build: buildHeap
    },
    {
      id: 'huffman', cat: 'tree', catName: '树和堆', name: '哈夫曼树与 WPL', subtitle: '贪心合并 + 编码生成',
      subModes: [],
      defaultInput: '2, 3, 5, 7, 11', inputLabel: '权值 (2~7个正整数)',
      presets: [
        { label: '经典 2,3,5,7,11', input: '2, 3, 5, 7, 11' },
        { label: '408 真题权值', input: '5, 29, 7, 8, 14, 23' },
        { label: '相同权值测试', input: '4, 4, 4, 4, 8' }
      ],
      build: buildHuffman
    },
    {
      id: 'sorting', cat: 'sort', catName: '排序查找', name: '六大经典排序', subtitle: '快排挖坑/希尔/归并/堆排',
      subModes: [
        { id: 'quick', label: '快速排序' }, { id: 'insertion', label: '直接插入' },
        { id: 'shell', label: '希尔排序' }, { id: 'bubble', label: '冒泡排序' },
        { id: 'merge', label: '归并排序' }, { id: 'heapSort', label: '堆排序' }
      ],
      defaultInput: '49, 38, 65, 97, 76, 13, 27, 49', inputLabel: '待排数组 (3~10个数)',
      presets: [
        { label: '严蔚敏经典序列', input: '49, 38, 65, 97, 76, 13, 27, 49', subMode: 'quick' },
        { label: '希尔增量演示', input: '49, 38, 65, 97, 76, 13, 27, 49', subMode: 'shell' },
        { label: '逆序测试', input: '90, 75, 60, 45, 30, 15', subMode: 'insertion' },
        { label: '归并分治', input: '38, 27, 43, 3, 9, 82, 10', subMode: 'merge' }
      ],
      build: buildSorting
    },
    {
      id: 'binary-search', cat: 'sort', catName: '排序查找', name: '二分查找', subtitle: '闭区间边界与折半次数',
      subModes: [],
      defaultInput: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', inputLabel: '有序数组 (自动升序)', extra1Label: '目标 key', defaultExtra1: '35',
      presets: [
        { label: '命中 35', input: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', extra1: '35' },
        { label: '命中右界 81', input: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', extra1: '81' },
        { label: '查找失败 30', input: '3, 9, 14, 21, 28, 35, 42, 56, 68, 81', extra1: '30' }
      ],
      build: buildBinarySearch
    },
    {
      id: 'graph-traversal', cat: 'graph', catName: '图论进阶', name: '图遍历 DFS/BFS', subtitle: '递归栈与层序队列对比',
      subModes: [{ id: 'bfs', label: 'BFS 广度优先' }, { id: 'dfs', label: 'DFS 深度优先' }],
      defaultInput: 'undirected6', inputLabel: '预设图', inputType: 'select',
      inputOptions: [
        { id: 'undirected6', label: '无向连通图 (6顶点)' },
        { id: 'textbook7', label: '经典7顶点图' },
        { id: 'directed6', label: '有向图 (6顶点)' }
      ],
      extra1Label: '起点编号', defaultExtra1: '0',
      presets: [
        { label: '无向图 BFS(0)', input: 'undirected6', subMode: 'bfs', extra1: '0' },
        { label: '无向图 DFS(0)', input: 'undirected6', subMode: 'dfs', extra1: '0' },
        { label: '有向图 DFS(0)', input: 'directed6', subMode: 'dfs', extra1: '0' }
      ],
      build: buildGraphTraversal
    },
    {
      id: 'graph-algo', cat: 'graph', catName: '图论进阶', name: 'Dijkstra & Prim', subtitle: '最短路径 vs 最小生成树',
      subModes: [{ id: 'dijkstra', label: 'Dijkstra 最短路' }, { id: 'prim', label: 'Prim 最小生成树' }],
      defaultInput: 'classic5', inputLabel: '预设带权图', inputType: 'select',
      inputOptions: [
        { id: 'classic5', label: '408 经典带权图 (5顶点)' },
        { id: 'network6', label: '进阶6顶点带权图' }
      ],
      extra1Label: '源点/起点', defaultExtra1: '0',
      presets: [
        { label: 'Dijkstra(0)', input: 'classic5', subMode: 'dijkstra', extra1: '0' },
        { label: 'Prim(0)', input: 'classic5', subMode: 'prim', extra1: '0' },
        { label: '6顶点最短路', input: 'network6', subMode: 'dijkstra', extra1: '0' }
      ],
      build: buildGraphAlgo
    },
    {
      id: 'kruskal', cat: 'graph', catName: '图论进阶', name: '并查集 & Kruskal', subtitle: '路径压缩 + 按边贪心判环',
      subModes: [{ id: 'kruskal', label: 'Kruskal MST' }, { id: 'union-find', label: '并查集路径压缩' }],
      defaultInput: 'network6', inputLabel: '图(Kruskal) / 操作串(并查集)',
      presets: [
        { label: '6顶点 Kruskal(含判环)', input: 'network6', subMode: 'kruskal' },
        { label: '5顶点 Kruskal', input: 'classic5', subMode: 'kruskal' },
        { label: '长链路径压缩', input: 'U:4-3, U:3-2, U:2-1, U:1-0, F:4, U:5-3, F:5', subMode: 'union-find' }
      ],
      build: buildKruskal
    }
  ];

  global.DS_ALGORITHMS = {
    CATALOG,
    getById(id) { return CATALOG.find(a => a.id === id) || CATALOG[0]; }
  };
})(window);
