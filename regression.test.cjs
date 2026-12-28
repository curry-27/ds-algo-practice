const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('app.js', 'utf8').replaceAll('\r\n', '\n');

// 从应用脚本提取具名函数，浏览器接口由测试桩提供。
function functions(names, context) {
  for (const name of names.split(' ')) {
    const start = source.indexOf('  function ' + name + '(');
    assert.notEqual(start, -1, name);
    const end = source.indexOf('\n  }', start);
    vm.runInNewContext(source.slice(start, end + 4), context);
  }
  return context;
}

test('缓存升级保留其他科目', async () => {
  const events = {}, removed = [];
  const code = fs.readFileSync('sw.js', 'utf8');
  const name = code.match(/CACHE_NAME = '([^']+)'/)[1];
  const old = name.replace(/\d+$/, '0');
  vm.runInNewContext(code, {
    self: { addEventListener: (key, fn) => events[key] = fn, clients: { claim() {} } },
    caches: { keys: async () => [name, old, 'other-pwa-v3'], delete: key => removed.push(key) }
  });
  let done;
  events.activate({ waitUntil: p => done = p });
  await done;
  assert.deepEqual(removed, [old]);
});

test('断网、存档不可读和公开存档均不写入，恢复后只更新本科目', async () => {
  const window = { addEventListener() {} };
  const storage = new Map();
  const writes = [];
  let status = 404, isPublic = false;
  const navigator = { onLine: false };
  const ctx = {
    window, navigator, setInterval() {}, clearTimeout() {},
    localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    document: { readyState: 'loading', getElementById: () => null, addEventListener() {} },
    async fetch(url, opts) {
      if (opts.method) writes.push(JSON.parse(opts.body));
      return { status, ok: status === 200, json: async () => ({ id: 'existing', public: isPublic, files: {} }) };
    }
  };
  vm.runInNewContext(fs.readFileSync('cloud_sync.js', 'utf8'), ctx);
  const api = window.SuiteCloudSync;
  const key = 'curry_suite_gh_sync_v1';
  const auth = JSON.stringify({ token: 'mock-only', gistId: 'existing', autoSync: false });
  storage.set(key, auth);
  api.register({ appId: 'test', fileName: 'subject.json', exportPayload: () => ({ total: 7 }) });
  await api.syncSaved();
  navigator.onLine = true;
  await api.syncSaved();
  status = 200;
  isPublic = true;
  await api.syncSaved();
  assert.equal(storage.get(key), auth);
  assert.equal(writes.length, 0);
  isPublic = false;
  await api.syncSaved();
  assert.equal(writes.length, 1);
  assert.deepEqual(Object.keys(writes[0].files), ['subject.json']);
  assert.equal(JSON.parse(writes[0].files['subject.json'].content).total, 7);
  assert.ok(!JSON.stringify(writes).includes('mock-only'));
  assert.equal(storage.get(key), auth);
});
const window = {};
for (const file of fs.readdirSync('.').filter(f => /^(questions.*|dynamic_gen)\.js$/.test(f))) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window });
}

test('内置题与一万道动态题的选项和答案', () => {
  const bank = window.DS_QUESTIONS;
  const questions = bank ? bank.STATIC_QUESTIONS : Object.values(window).filter(Array.isArray).flat();
  assert.ok(questions.length >= (bank ? 85 : 320));
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
  for (let i = 0; i < 10000; i++) {
    questions.push(bank ? bank.generateDynamicQuestion('all') : window.CPP_DYNAMIC_GEN.generate('all', 'all'));
  }
  for (const q of questions) {
    const options = q.options.map(t => String(t).trim());
    assert.ok(Number.isInteger(q.answer) && options[q.answer], q.id);
    assert.ok(options.every(t => t && !t.includes('NaN')), q.id);
    assert.equal(new Set(options).size, options.length, q.id);
  }
});

test('难度筛选不返回其他难度或章节的题目', () => {
  const practice = { cat: 'tree', diff: '提高', useDynamic: true, history: [] };
  const ctx = functions('referenceOnly getFilteredPool matchingDynamic pickNextQuestion validAiChoice', {
    practice, DS_QUESTIONS: { generateDynamicQuestion: cat => ({ cat, diff: '基础' }) },
    getAllStaticQuestions: () => [{ cat: 'linear', diff: '提高' }]
  });
  assert.equal(ctx.pickNextQuestion(), null);
  practice.diff = '基础';
  assert.equal(ctx.pickNextQuestion().cat, 'tree');
  assert.ok(!ctx.validAiChoice({ options: ['1','2','3','3'], answer: 1 }));
});

test('答错后重置，同日连对不毕业，隔 24 小时再独立答对毕业', () => {
  const store = { wrongIds: [], totalAnswered: 0, totalCorrect: 0, catStats: {}, streak: 0 };
  const ctx = functions('recordOutcome planReview addWrongQuestion', {
    store, saveStore() {}, updatePracticeStats() {}, updateBadges() {}, updateQuestionActionBtns() {}, showToast() {}
  });
  const q = { id: 'q' };
  for (const ok of [false, true, false, true]) ctx.recordOutcome(q, ok);
  assert.equal(store.wrongRightStreak.q, 1);
  assert.equal(store.wrongIds.length, 1);
  ctx.recordOutcome(q, true);
  assert.equal(store.wrongIds.length, 1);
  store.lastIndependent.q -= 86400001;
  ctx.recordOutcome(q, true);
  assert.equal(store.wrongIds.length, 0);
});
