const test = require('node:test'), assert = require('node:assert'), Module = require('node:module');
const load = Module._load, said = [];
// 日付を書式にするところだけをまねる
const shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), sunday = d => shift(d, -new Date(d).getUTCDay());
const localWeek = d => { const y = shift(sunday(d), 6).slice(0, 4); return [y, String((Date.parse(sunday(d)) - Date.parse(sunday(`${y}-01-01`))) / 6048e5 + 1).padStart(2, '0')]; }; // 週の始まりが日曜で、1月1日の入る週が第1週
const fakeMoment = d => ({ startOf: () => fakeMoment(sunday(d)), add: (n, unit) => fakeMoment(shift(d, unit === 'w' ? n * 7 : n)), format: f => { const x = String(d || '2027-01-15').slice(0, 10), q = PolarisPlanner.core.periods(x); return f.replace(/\[([^\]]*)\]|GGGG|gggg|YYYY|WW|ww|MM|DD|Q|M|D|HH|mm/g, (m, raw) => raw ?? ({ gggg: localWeek(x)[0], ww: localWeek(x)[1], GGGG: q.週.slice(0, 4), YYYY: q.年, WW: q.週.slice(-2), MM: x.slice(5, 7), DD: x.slice(8), Q: q.四半期.slice(-1), M: +x.slice(5, 7), D: +x.slice(8), HH: '00', mm: '00' })[m]); } });
Module._load = (id, ...a) => id === 'obsidian' ? { Plugin: class {}, PluginSettingTab: class {}, Modal: class {}, MarkdownRenderChild: class {}, Setting: class {}, Notice: class { constructor(t) { said.push(t); } }, moment: fakeMoment, normalizePath: p => p.replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || '/', getLinkpath: p => p.split('#')[0],
  getFrontMatterInfo: t => { const m = t.match(/^---\n([\s\S]*?)\n---/); return { exists: !!m, frontmatter: m ? m[1] : '', contentStart: m ? m[0].length + 1 : 0 }; }, stringifyYaml: o => Object.entries(o).map(([k, y]) => `${k}: ${y}\n`).join(''), parseYaml: t => Object.fromEntries(t.split('\n').filter(Boolean).map(x => { const m = x.match(/^([^:]+):\s*(.*)$/); return [m[1], m[2]]; })) } : load(id, ...a);
const PolarisPlanner = require(process.env.MAIN || '../src/main.js'), c = PolarisPlanner.core;
const D = '2027-01-15';
const P = { 集客: { id: '集客', name: '集客', 今月の目標: '動画4本', 時刻: '20:00', 場所: '自分の机' }, 簿記: { id: '簿記', name: '簿記', 全体の量: 320, 始めた時の量: 0, つながる先: ['簿記2級', '売上120万円'] }, 待: { id: '待', name: '待', 状態: '待ち' } };
const t = (name, project, o = {}) => ({ name, project, 状態: 'これから', 予定日: D, ...o });

test('選んだ仕事は、数と期限に関係なく時刻の順に出る', () => {
  const r = c.pickToday([t('b', '集客', { 今日: D, 時刻: '21:00' }), t('a', '集客', { 今日: D, 時刻: '9:30' }), t('x', '簿記', { 期限: '2026-01-01' })], P, D, 3);
  assert.deepEqual(r.map(x => x.name), ['a', 'b']);
});
test('選んでいない日は、期限順に1プロジェクト1つ、待ちと先の予定は出ない', () => {
  const r = c.pickToday([t('遅', '集客', { 期限: '2027-01-20' }), t('早', '集客', { 期限: '2027-01-16' }), t('問', '簿記'), t('待つ', '待'), t('先', '簿記', { 予定日: '2027-01-16' }), t('他', '')], P, D, 3);
  assert.deepEqual(r.map(x => x.name).sort(), ['他', '問', '早'].sort());
});
test('選んだ分が全部終わったら、別の仕事を勝手に足さない', () =>
  assert.equal(c.pickToday([t('済', '集客', { 今日: D, 状態: '完了' }), t('問', '簿記')], P, D, 3).length, 0));
test('数の上限を守る', () => assert.equal(c.pickToday(['1', '2', '3', '4'].map(n => t(n, '')), P, D, 3).length, 3));
test('質問の文', () => {
  assert.equal(c.question(t('動画の構成を書く', '集客', { timeEstimate: 45 }), P), '私は、20時に自分の机で45分、動画の構成を書くか？');
  assert.equal(c.question(t('題を書く', '集客', { 時刻: '12:30', 場所: '休憩室' }), P), '私は、12時30分に休憩室で、題を書くか？');
  assert.equal(c.question(t('題を書く', '集客', { 時刻: 750 }), P), '私は、12時30分に自分の机で、題を書くか？');
  assert.equal(c.question(t('8問解く（1月18日）', '集客'), P), '私は、20時に自分の机で、8問解くか？');
  assert.equal(c.question(t('片づける', ''), P), '私は、今日片づけるか？');
});
const SHEET = `---
目標: 店
期間: "2027-Q1"
---

\`\`\`polaris-planner
シート
\`\`\`

## ターゲット

- 来店40人。予約の入口が動いている

## 重要度チェック
入口がないと、
来店は増えない

### 具象イメージング
![[朝.png|300]] 40人目の知らせ

## リバースプランニング
- [ ] [[シート/2027-02 店|2月]]：予約は累計20件
- [[2027-01 店]] 予約6件
- 1月15日：構成を書く

## メモ
- 関係ない行
`;
test('シートを見出しごとに読む', () => {
  const x = c.parseSheet(SHEET);
  assert.equal(x.ターゲット.text, '来店40人。予約の入口が動いている'); assert.equal(x.重要度チェック.text, '入口がないと、 来店は増えない');
  assert.deepEqual([x.具象イメージング.image, x.具象イメージング.text], ['朝.png', '40人目の知らせ']); assert.equal(x.デイリータスク.text, '');
  assert.deepEqual(x.steps, [{ link: '2027-02 店', path: 'シート/2027-02 店', items: ['予約は累計20件'] }, { link: '2027-01 店', items: ['予約6件'] }, { link: '', items: ['1月15日：構成を書く'] }]);
  assert.equal(c.parseSheet('').ターゲット.text, ''); assert.equal(c.parseSheet('## ターゲット\n- \n').ターゲット.text, '');
});
test('期間は、年末年始の週をまたいでも合う', () => {
  assert.deepEqual(c.periods('2027-01-15'), { 年: '2027', 四半期: '2027-Q1', 月: '2027-01', 週: '2027-W02' });
  assert.deepEqual(['2027-01-01', '2027-01-03', '2027-01-04', '2026-12-28', '2027-12-31', '2028-01-01', '2024-12-30'].map(d => c.periods(d).週), ['2026-W53', '2026-W53', '2027-W01', '2026-W53', '2027-W52', '2027-W52', '2025-W01']);
});
const S = (期間, name, target, steps = '') => ({ 期間, name, シート: '基本設定', data: c.parseSheet(`## ターゲット\n${target}\n## 重要度チェック\n## 具象イメージング\n## リバースプランニング\n${steps}`) });
test('ターゲットを見出しごとに読み、上にあって下にないものが分かる', () => {
  const y = S('2027', '2027年', '### 仕事\n- [ ] 売上120万円\n### 勉強\n- [x] 受かる\n\t- [ ] 細かいこと\n### 空', '- [[2027年1〜3月]]\n\t- 来店40人\n    - 試験に受かる\n- [[2027年4〜6月]]：来店150人');
  assert.deepEqual(y.data.groups, [{ name: '仕事', items: [{ text: '売上120万円', done: false }] }, { name: '勉強', items: [{ text: '受かる', done: true }] }]);
  assert.deepEqual(y.data.steps, [{ link: '2027年1〜3月', items: ['来店40人', '試験に受かる'] }, { link: '2027年4〜6月', items: ['来店150人'] }]);
  const q = S('2027-Q1', '2027年1〜3月', '### 仕事\n- [ ] 来店 40人。\n- [ ] 足したもの\n### 勉強\n- [ ] 別のこと'), w = S('2027-W02', '週', '### 仕事\n- 動画1本\n- 記事1本'), all = [y, q, w];
  assert.deepEqual(c.above(q, all).lacks, ['試験に受かる']); assert.equal(c.above(w, all), null);
  const p = c.plan(all, D); assert.equal(p.月, null);
  assert.deepEqual(c.chain(p, '仕事').map(y => y.text), ['動画1本、記事1本', '来店 40人。、足したもの', '売上120万円']); assert.deepEqual(c.chain(p, 'ない'), []); assert.deepEqual(c.chain(null, '仕事'), []); assert.deepEqual(c.chain(p, undefined), []);
  assert.deepEqual(S('2027', 'a', 'ただの文').data.groups, [{ name: '', items: [{ text: 'ただの文', done: false }] }]); assert.deepEqual(S('2027', 'a', '- [ ] \n- \n---').data.groups, []);
  assert.equal(c.plan(all, '2028-01-10'), null);
});
test('見出しの書き方が少し違っても読み、ないものは分かる', () => {
  for (const h of ['## 1. ターゲット', '## **ターゲット**', '## ターゲット：', '##ターゲット', '##　ターゲット', '# １．ターゲット']) assert.equal(c.parseSheet(`${h}\n動画1本\n\n---\n`).ターゲット.text, '動画1本', h);
  assert.equal(c.parseSheet('## 具象イメージング\n### 日曜の昼\n公開した\n#仕事 の話\n## 変えたこと\nx').具象イメージング.text, '公開した #仕事 の話');
  assert.deepEqual(c.parseSheet('## ターゲット\nx').missing, ['重要度チェック', '具象イメージング', 'リバースプランニング']);
});
test('週のリンクに添えた日付は、短期目標にしない', () =>
  assert.deepEqual(S('2027-01', 'm', 'x', '- [[2027-W02]]（1/11〜1/17）\n\t- 動画\n- [[2027-W01]]（1/4〜1/10）：準備').data.steps, [{ link: '2027-W02', items: ['動画'] }, { link: '2027-W01', items: ['準備'] }]));
test('ターゲットと逆算の、書き方の揺れを読む', () => {
  const T = x => S('2027', 'y', x).data, names = x => T(x).groups.map(g => [g.name, g.items.map(i => i.text)]);
  assert.deepEqual(names('### 仕事\n  - [ ] a\n  - b\n    - 細かい\n#### 勉強\n\t- c\n1. [x] d'), [['仕事', ['a', 'b']], ['勉強', ['c', 'd']]]);
  assert.equal(T('1. [x] d').groups[0].items[0].done, true);
  assert.deepEqual(names('### 2027年の仕事\n- a\n### 1. 勉強\n- b'), [['2027年の仕事', ['a']], ['勉強', ['b']]]);
  assert.match(c.problems([S('2027', 'y', '## 仕事\n- a')], D).map(p => p.text).join(), /# を1つ多く/); assert.equal(T('### 仕事\n- a\n## 変えたこと\n- b').flat, false);
  assert.deepEqual(c.chain({ 年: S('2027', 'y', '### 仕事（教室）\n- a') }, '仕事（教室）').map(y => y.text), ['a']); assert.deepEqual(c.chain({ 年: S('2027', 'y', '### 仕事\n- a') }, ['仕事']).map(y => y.text), ['a']);
  for (const r of ['- [[q]]\n　- a\n　- b', '- **[[q]]**\n\t- a\n\t\t- 細かい\n\t- b', '### [[q]]\n- a\n- b', '1. [[q|別名]]\n   - a\n   - b']) assert.deepEqual(S('2027', 'y', 'x', r).data.steps, [{ link: 'q', items: ['a', 'b'] }], r);
  assert.deepEqual(S('2027', 'y', 'x', '### [[q]]\n- a\n### [[r]]\n- b').data.steps, [{ link: 'q', items: ['a'] }, { link: 'r', items: ['b'] }]);
  assert.equal(c.above(S('2027-Q1', 'q', 'a'), [S('2027', 'y', 'x', '- [[q]]\n- a')]).empty, true);
});
test('書きまちがえたノートを、直すところと一緒に知らせる', () => {
  const F = 期間 => ({ ...S(期間, 期間, 'x'), data: { ...S(期間, 期間, 'x').data, block: true } }), say = (...x) => c.problems(x, D).map(p => p.text);
  assert.deepEqual(say(F('2027'), F('2027-Q1'), F('2027-W53'), F('2026-W53')), []);
  for (const bad of ['2027-1', '2027-W2', '2027-Q5', '2027-13', '2027-W02 1']) assert.match(say(F('2027'), F(bad)).join(), /名前を、2027/);
  assert.equal(say(F('2027年'), F('2027-Q1'), F('2027-01')).length, 1);
  assert.deepEqual(say(F('2027'), S('FY2026の計画', 'FY2026の計画', 'x')), []); // 前からある、似た見出しのノート
  assert.match(say(F('2027-W02'), F('2027-01')).join('|'), /^1年のノート「2027」がありません$/); assert.deepEqual(say(F('2026-W10')), []);
  assert.match(say(F('2027'), F('2027-W02'), F('2027-W02')).join('|'), /^同じ名前のノートが[^|]*$/);
  assert.match(say({ 期間: '2027', data: c.parseSheet('## ターゲット\nx') }).join(), /見出し「重要度チェック」「具象イメージング」「リバースプランニング」が見つかりません/);
  assert.deepEqual(say({ 期間: 'ただのメモ', data: c.parseSheet('買い物') }, { 期間: '分析', data: c.parseSheet('## ターゲット\nx') }), []);
  assert.deepEqual(say({ 期間: '2027', error: true, data: c.parseSheet('') }), ['読めませんでした。開いて確かめてください']);
  assert.deepEqual(say({ 期間: '2027', unread: true, data: c.parseSheet('## ターゲット') }), []);
});
test('昔のノートは知らせず、年間計画にも数えない', () => {
  const old = (期間, text = '日記') => ({ 期間, name: 期間, data: c.parseSheet(text) });
  assert.deepEqual(c.problems([S('2027', '2027', 'x'), old('2025-W10'), old('2026'), old('2027-W01')], D), []);
  assert.equal(c.plan([old('2026'), S('2027', '2027', 'x')], '2026-12-25').年.name, '2027'); assert.equal(c.plan([old('2027')], D), null);
  assert.deepEqual(['2026', '2026-Q4', '2026-12', '2027-W01', '2026-W53', '2025-W1'].map(n => c.past(n, D)), [true, true, true, true, true, true]);
  assert.deepEqual(['2027', '2027-Q1', '2027-01', '2027-W02', '2027-W03', '2028', '2027-W2'].map(n => c.past(n, D)), [false, false, false, false, false, false, false]);
});
test('ノートの名前から、上と下の期間が分かる', () => {
  assert.deepEqual(c.around('2027-W02'), { up: ['2027-01', '2027-Q1', '2027'], down: ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'] });
  assert.deepEqual(c.around('2027-01'), { up: ['2027-Q1', '2027'], down: ['2027-W01', '2027-W02', '2027-W03', '2027-W04'] });
  assert.deepEqual(c.around('2026-12').down, ['2026-W49', '2026-W50', '2026-W51', '2026-W52', '2026-W53']); assert.deepEqual(c.around('2026-W53').up, ['2026-12', '2026-Q4', '2026']);
  assert.deepEqual(c.around('2027-Q4'), { up: ['2027'], down: ['2027-10', '2027-11', '2027-12'] }); assert.deepEqual(c.around('2027').down, ['2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4']);
  assert.deepEqual(['2027', '2027-Q1', '2027-01', '2027-W02', '2027-01-15'].map(c.nick), ['2027年', 'Q1（1〜3月）', '1月', 'W02（1/11〜1/17）', '1/15（金）']);
  for (let y = 2024; y <= 2032; y++) { const all = Array.from({ length: 12 }, (_, m) => c.around(`${y}-${String(m + 1).padStart(2, '0')}`).down).flat(); assert.equal(new Set(all).size, all.length); assert.ok(all.length === 52 || all.length === 53, `${y} ${all.length}`); for (const w of all) { assert.equal(c.periods(c.monday(w)).週, w); assert.equal(c.around(w).up[2], String(y)); } }
});
test('年末年始も、書いたシートが消えない', () => {
  const all = [S('2027', 'a', 'a'), S('2027-Q1', 'b', 'b'), S('2027-01', 'c', 'c'), S('2027-W01', 'd', 'd')], keys = ['年', '四半期', '月', '週'];
  assert.deepEqual(keys.map(k => c.plan(all, '2026-12-25')[k].name), ['a', 'b', 'c', 'd']);
  assert.deepEqual(keys.map(k => c.when(c.plan(all, '2026-12-25')[k], '2026-12-25')), ['2027年', '2027年1〜3月', '2027年1月', '2027年 W01']);
  for (const d of ['2026-12-31', '2027-01-01', '2027-01-03', '2027-01-04']) assert.equal(c.plan(all, d).週?.name, 'd', d);
  assert.equal(c.plan([...all, S('2026-W53', '前', 'x')], '2027-01-01').週.name, '前'); assert.equal(c.plan([S('2026', 'z', 'z'), ...all], '2026-12-25').年.name, 'z');
  assert.equal(c.plan(all, '2026-11-30'), null);
});
test('進み具合は件数でなく量。全体が0か空なら出さない', () => {
  assert.equal(c.progress(P.簿記, [t('a', '簿記', { 状態: '完了', 進んだ量: 8 }), t('b', '簿記', { 状態: '完了', 進んだ量: 24 }), t('c', '簿記', { 進んだ量: 5 })], D).done, 32);
  assert.equal(c.progress({ name: 'x', 全体の量: 0 }, [], D), null);
  assert.equal(c.progress({ name: 'x' }, [], D), null);
});
const run = (fm, ...steps) => { for (const f of steps) f(fm); return fm; };
const fin = fm => c.complete(fm, D);
test('完了は目安の量を書き、手で入れた量は文字でも残し、2回目は何もしない', () => {
  assert.deepEqual(run({ 状態: 'これから', 目安の量: 8 }, fin), { 状態: '完了', 完了日: D, 目安の量: 8, 進んだ量: 8, 自動で入れた量: 8 });
  for (const v of [0, 5, '5問']) assert.equal(run({ 状態: 'これから', 目安の量: 8, 進んだ量: v }, fin).進んだ量, v);
  assert.equal(run({ 状態: '完了', 完了日: '2027-01-01' }, fin).完了日, '2027-01-01');
});
test('戻すと元どおり。完了のあと手で直した量は残る', () => {
  assert.deepEqual(run({ 状態: '進行中', 目安の量: 8 }, fin, c.reopen), { 状態: '進行中', 目安の量: 8 });
  for (const v of [0, 5, '5問']) assert.equal(run({ 状態: 'これから', 目安の量: 8 }, fin, f => { f.進んだ量 = v; }, c.reopen, fin).進んだ量, v);
  assert.equal(run({ 状態: 'これから', 目安の量: 8 }, fin, f => { f.目安の量 = 10; }, c.reopen).進んだ量, undefined);
});
test('繰り返しのタスクは書き換えず、その日の分を終えたら出さない', () => {
  assert.deepEqual(run({ 状態: 'これから', recurrence: 'FREQ=DAILY' }, fin), { 状態: 'これから', recurrence: 'FREQ=DAILY' });
  assert.equal(c.pickToday([t('歩く', '', { recurrence: 'x', complete_instances: [D] })], P, D, 3).length, 0);
});
test('TaskNotesで終えたタスクも量に入る。手で入れた0は0', () => {
  const d = o => t('x', '簿記', { 状態: '完了', 完了日: D, 目安の量: 8, ...o });
  assert.equal(c.progress(P.簿記, [d()], D).done, 8);
  assert.equal(c.progress(P.簿記, [d({ 進んだ量: 0 }), d({ 進んだ量: '5問' })], D).done, 5);
  assert.equal(c.progress(P.簿記, [d({ 進んだ量: 0.1 }), d({ 進んだ量: 0.2 })], D).done, 0.3);
});
test('月が変わったら、先月の目標と量を持ち越さない', () => {
  const p = { id: '集客', 今月: '2027-01', 今月の目標: '動画4本', 全体の量: 4, 量の期間: '月' };
  const ts = [t('x', '集客', { 状態: '完了', 完了日: '2027-01-31', 進んだ量: 1 })];
  assert.deepEqual(['2027-01-31', '2027-02-01', '2028-01-31'].map(d => c.progress(p, ts, d).done), [1, 0, 0]);
});
test('選んでいない日も、終えた分だけ減る。休みと完了のプロジェクトは出ない', () => {
  const ts = [t('済', '簿記', { 状態: '完了', 完了日: D }), t('問', '簿記'), t('1', ''), t('2', ''), t('3', ''), t('休', '休')];
  assert.deepEqual(c.pickToday(ts, { ...P, 休: { 状態: '休み' } }, D, 3).map(x => x.name), ['1', '2']);
});
test('保管した仕事は、終えたものだけ量と件数に残る', () => {
  const ts = [t('a', '簿記', { 状態: '完了', 完了日: D, 進んだ量: 8, tags: ['task', 'archived'] }), t('b', '簿記', { tags: ['archived'] }), t('c', '簿記', { 状態: '完了', 完了日: D, 進んだ量: 8 })].filter(c.visible);
  assert.equal(c.progress(P.簿記, ts, D).done, 16); assert.equal(c.doneThisWeek(ts, D).length, 2); assert.equal(ts.length, 2);
});
test('選んだ繰り返しを終えた日も、別の仕事を足さない', () =>
  assert.equal(c.pickToday([t('歩く', '', { 今日: D, recurrence: 'x', complete_instances: [D] }), t('問', '簿記')], P, D, 3).length, 0));
test('TaskNotesで戻してから、もう一度完了しても古い控えを使わない', () => {
  const back = f => { f.状態 = 'これから'; delete f.完了日; f.目安の量 = 10; };
  const x = run({ 状態: '進行中', 目安の量: 8 }, fin, back, fin); assert.equal(x.進んだ量, 10);
  assert.equal(run(x, c.reopen).状態, 'これから');
  assert.equal(run({ 状態: 'これから', 目安の量: 8 }, fin, f => { f.進んだ量 = 5; }, back, fin).進んだ量, 5);
});
test('年が違えば前の年の目標を出さない。桁区切りの量も読む', () => {
  assert.equal(c.progress({ id: 'x', 全体の量: 5000 }, [t('a', 'x', { 状態: '完了', 完了日: D, 進んだ量: '1,000' })], D).done, 1000);
});
test('見込みの式を計算し、読めない式は数字にしない', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  near(c.calc('277 × 1% ÷ 3 × 15'), 13.85); near(c.calc('(2 + 5+10+15+20+25+30+35+40+45+50) × 1% ÷ 3 × 15 + 15'), 28.85);
  near(c.calc('１，０００ × 5％'), 50); near(c.calc('10 - 2 - 3'), 5); near(c.calc('-(2+3)×2'), -10);
  for (const v of ['', null, '約14万円', '3 +', '(1+2', '1/0', '2 3', 'alert(1)', '1..2']) assert.equal(c.calc(v), null, String(v));
});
test('3案を並べる。届くかは丸める前の数字で決める', () => {
  const o = c.outlook({ 目標の数字: 30, ボーダーの数字: 15, 'このまま 式': '277×1%÷3×15', '案1 名前': 'a', '案1 式': '277×1%÷3×15+15', '案2 名前': 'b', '案2 式': '330×1%÷3×15', '案3 名前': 'c', '案3 式': '29.9' });
  assert.deepEqual(o.plans.map(p => c.near(p.value)), ['約29', '16.5', '約30']); assert.ok(o.plans.every(p => !p.reaches)); assert.equal(c.near(o.now), '約14');
  assert.equal(c.outlook({}).plans.length, 0); assert.equal(c.outlook({ '案1 名前': 'x', '案1 式': 'だめ' }).plans[0].value, null);
});
test('丸めても、目標とボーダーの反対側に見えない', () => {
  const n = v => c.near(v, 'kg', [30, 15]);
  assert.deepEqual([14.8, 29.8, 29.96, 15.2, 13.85, 15, 30].map(n), ['14.8kg', '29.8kg', '29.96kg', '15.2kg', '約14kg', '15kg', '30kg']);
  assert.equal(c.near(281.5, '人', [300]), '約282人'); assert.equal(c.near(0.2, 'kg', [0]), '0.2kg'); assert.equal(c.near(-14, '', [0]), '-14');
});
test('小さいほどよい目標は、判定が逆になる', () => {
  const o = c.outlook({ 向き: '小さいほどよい', 目標の数字: 60, ボーダーの数字: 63, 'このまま 式': '64', '案1 名前': 'a', '案1 式': '62', '案2 名前': 'b', '案2 式': '58', '案3 名前': 'c', '案3 式': '60' });
  assert.deepEqual(o.plans.map(p => p.reaches), [false, true, true]); assert.equal(o.plans[0].gap, 2); assert.equal(o.danger, true);
});
test('ちょうど届く案、読めない目標、マイナス', () => {
  assert.equal(c.outlook({ 目標の数字: 21, '案1 名前': 'a', '案1 式': '0.7 × 3 × 10' }).plans[0].reaches, true);
  const o = c.outlook({ 目標の数字: '30kg', '案1 名前': 'a', '案1 式': '14' }); assert.equal(o.target, null); assert.equal(o.plans[0].gap, null);
  assert.equal(c.outlook({ 目標の数字: -10, 'このまま 式': '-20' }).drawable, false); assert.equal(c.calc('10²'), null);
  assert.equal(c.outlook({ ボーダーの数字: 15, 'このまま 式': '14.8' }).danger, true); assert.equal(c.outlook({ ボーダーの数字: 15, 'このまま 式': '15' }).danger, false);
});
test('見直しを飛ばした月を知らせる', () => {
  const m = { 最後に見直した月: '2026-12' };
  assert.equal(c.missedReview(m, '2027-01-31'), ''); assert.equal(c.missedReview(m, '2027-02-01'), '1月'); assert.equal(c.missedReview({ 最後に見直した月: '2027-01' }, '2027-02-28'), '');
  assert.equal(c.missedReview({ 最後に見直した月: '2027-11' }, '2028-01-01'), '12月'); assert.equal(c.missedReview({}, '2027-02-01'), '');
});
test('週の締めは8日目から知らせる', () => {
  const m = { 最後に週を締めた日: '2027-01-24' };
  assert.equal(c.missedWeek(m, '2027-01-31'), false); assert.equal(c.missedWeek(m, '2027-02-01'), true); assert.equal(c.missedWeek({}, '2027-02-01'), false);
});
test('混ぜた案は4つ目に並ぶ', () => assert.deepEqual(c.outlook({ '案1 名前': 'a', '案1 式': '1', '案4 名前': 'm', '案4 式': '43.85' }).plans.map(p => p.n), [1, 4]));
test('始まりと終わりの時刻', () => {
  const s = o => c.span(t('x', '集客', o), P);
  assert.equal(s({ timeEstimate: 45 }), '20:00 – 20:45'); assert.equal(s({}), '20:00'); assert.equal(s({ 時刻: '23:30', timeEstimate: 60 }), '23:30 – 0:30');
  assert.equal(c.span(t('x', '', { timeEstimate: 45 }), P), '');
});
const NOTE = ['## 頭の中', '- [ ] 9:00 これは予定ではない', '## 今日の予定', '- [x] 7:00 - 7:30 朝食', '- [ ] 20:00 - 20:45 [[動画の構成を書く|構成]] #仕事', '\t- 補足', '- 23:30〜0:30 夜の作業', '- [ ] 時刻なし', '```', '- [ ] 10:00 例', '```', '### 午後', '- [ ] 25:00 だめ', '- [ ] 14:00 打ち合わせ', '## 夜', '- [ ] 22:00 別の場所'].join('\n');
test('デイリーノートの予定だけを読む', () => {
  const rows = c.readSchedule(NOTE, '今日の予定');
  assert.deepEqual(rows.map(r => [r.start, r.minutes, r.done, r.link]), [[420, 30, true, ''], [1200, 45, false, '動画の構成を書く'], [1410, 60, false, ''], [840, null, false, '']]);
  assert.equal(c.readSchedule('', '今日の予定').length, 0);
});
test('予定の行のチェックだけを変え、上に行が足されても正しい行を探す', () => {
  const on = r => r.link === '動画の構成を書く', H = '今日の予定', after = c.tick(NOTE, H, on, true);
  assert.equal(after, NOTE.replace('- [ ] 20:00', '- [x] 20:00')); assert.equal(c.tick(after, H, on, false), NOTE);
  assert.equal(c.tick('1行足した\n' + NOTE, H, on, true), '1行足した\n' + after);
  const odd = '## 今日の予定\n- [-] 9:00 [[A]]\n- [ ] 10:00 [[A'; assert.equal(c.tick(odd, H, () => true, true), odd.replace('[ ] 10:00', '[x] 10:00')); assert.equal(c.readSchedule(odd, H)[1].link, '');
});
test('前にそろっていた状態から変わったほうに合わせる', () => {
  assert.equal(c.winner(true, true, false), 'same'); assert.equal(c.winner(true, false, false), 'line'); assert.equal(c.winner(false, true, true), 'line');
  assert.equal(c.winner(false, true, false), 'task'); assert.equal(c.winner(true, false, true), 'task'); assert.equal(c.winner(true, false), 'line'); assert.equal(c.winner(false, true), 'task');
});
test('同じタスクが2行あれば、終わっていない最初の行の時刻を使う', () =>
  assert.equal(c.applySchedule([{ id: 'a' }], [{ task: 'a', start: 420, done: true }, { task: 'a', start: 1200 }, { task: 'a', start: 1300 }], D)[0].時刻, '20:00'));
test('予定の行の時刻を、タスクより優先する', () => {
  const [a, b] = c.applySchedule([{ id: 'a', 時刻: '9:00', timeEstimate: 45 }, { id: 'b' }], [{ task: 'a', start: 1210, minutes: 30 }, { task: '', start: 1 }], D);
  assert.deepEqual([a.時刻, a.timeEstimate, a.今日], ['20:10', 30, D]); assert.equal(b.今日, undefined);
});
const USUAL = { 平日の時間: 1.5, 休日の時間: 3, 祝日: ['2027-01-01', '2027-01-11', '2027-02-11', '2027-02-23', '2027-03-22'] };
test('使える時間は、祝日を休日として足す', () => {
  assert.equal(c.hoursBetween('2027-01-15', '2027-01-29', USUAL), 28.5); assert.equal(c.hoursBetween('2027-01-01', '2027-01-31', USUAL), 64.5);
  assert.equal(c.hoursBetween('2027-02-01', '2027-03-31', USUAL), 117); assert.equal(c.hoursBetween('2027-01-15', '2027-01-15', USUAL), 1.5);
  assert.equal(c.hoursBetween('2027-01-29', '2027-01-15', USUAL), null); assert.equal(c.hoursBetween('2027-01-15', '2027-01-29', {}), null);
});
const W = ['月', '火', '水', '木', '金'];
test('休んだあとに終わる日', () => {
  assert.equal(c.finishDate(288, 8, W, '2027-01-15'), '2027-03-05'); assert.equal(c.finishDate(288, 8, W, '2027-02-01', 4), '2027-03-23');
  assert.equal(c.finishDate(8, 8, W, '2027-01-16'), '2027-01-18'); assert.equal(c.finishDate(10, 5, [], '2027-01-16'), '2027-01-17'); assert.equal(c.finishDate(10, 0, W, '2027-01-16'), '');
});
test('時間と曜日の書き方の揺れ', () => {
  for (const [v, n] of [['24', 24], ['24時間', 24], ['２４', 24], ['1.5h', 1.5], [0, 0], [15, 15]]) assert.equal(c.hours(v), n, String(v));
  for (const v of ['90分', '1時間30分', '24〜30', '1:30', '2日', '1,5', '約15', '', null, '-3']) assert.equal(c.hours(v), null, String(v));
  assert.deepEqual(c.readDays('月・水・金').on, ['月', '水', '金']); assert.deepEqual(c.readDays(['月曜日', '水曜']).on, ['月', '水']); assert.deepEqual(c.readDays('平日').on, W);
  assert.deepEqual(c.readDays(['日曜日', '日']).on, ['日', '日']); assert.deepEqual(c.readDays('月水金').bad, ['月水金']);
  assert.equal(c.hoursBetween('2027-01-15', '2027-01-29', { ...USUAL, 平日の時間: 90 }), null); assert.equal(c.hoursBetween('2027-01-15', '9999-12-31', USUAL), null);
});
const PLAN = { 始まり: '2027-01-15', 納期: '2027-01-29', 今のまま: ['A社｜24', '集客｜15', '簿記｜4.6'], 組み直し: ['A社 | 24時間 | 納期は動かさない', '集客｜3｜記事1本'], 休むもの: ['簿記｜2027-02-01｜4'] };
const BOKI = { id: 'b', name: '簿記', 全体の量: 320, 始めた時の量: 32, '1日の量': '8問', 単位: '問', 取り組む曜日: W, 期限: '2027-03-28' };
const go = (plan = {}, boki = {}, today = '2027-01-15', tasks = [], usual = {}) => c.replan({ ...PLAN, ...plan }, { ...USUAL, ...usual }, [{ ...BOKI, ...boki }], tasks, today);
test('受注で15.1時間足りず、組み直すと1.5時間残り、簿記は3月23日に終わる', () => {
  const o = go(), p = o.changes[2].pause;
  assert.deepEqual([o.errors, o.free, o.before.sum, o.before.spare, o.after.sum, o.after.spare], [[], 28.5, 43.6, -15.1, 27, 1.5]);
  assert.deepEqual([o.changes.map(x => [x.name, x.was, x.hours]), o.pauses.length], [[['A社', 24, 24], ['集客', 15, 3], ['簿記', 4.6, null]], 0]);
  assert.deepEqual([p.was, p.now, p.first, p.inTime, p.warn], ['2027-03-05', '2027-03-23', 4, true, []]);
});
test('あとの日に開くと、その日の残りから数え直す', () => {
  const late = go({}, {}, '2027-03-20').changes[2].pause;
  assert.deepEqual([late.now, late.was, late.first, late.inTime], ['2027-05-10', undefined, undefined, false]);
  const done = [{ project: 'b', 状態: '完了', 完了日: '2027-01-15', 進んだ量: 8 }];
  assert.equal(go({}, {}, '2027-01-15', done).changes[2].pause.was, '2027-03-05'); // 今日の分を二重に数えない
  const soon = { 始まり: '2027-01-25', 納期: '2027-02-05', 休むもの: ['簿記｜2027-02-08｜4'] }, s = go(soon).changes[2].pause;
  assert.deepEqual([s.was, s.now, s.inTime], ['2027-03-05', '2027-03-22', true]); // 始まりの前は、いつもどおり進む
  const e = go(soon, { 始めた時の量: 304 }).changes[2].pause; assert.deepEqual([e.early, e.now], [true, '2027-01-18']);
  assert.equal(go({}, {}, '2027-02-01').changes[2].pause.now, '2027-03-23');
  assert.equal(go({}, { 始めた時の量: 320 }).changes[2].pause.finished, true);
});
test('書きまちがえたら、判定を出さずに直す場所を言う', () => {
  for (const [plan, word, usual] of [[{ 今のまま: ['A社｜24', '集客｜約15'] }, '集客｜約15'], [{ 今のまま: undefined }, '「今のまま」に'], [{ 納期: '2027/1/29' }, '「納期」を'], [{ 納期: '9999-12-31' }, '1年のあいだ'],
    [{}, '2027/1/18', { 祝日: ['2027/1/18'] }], [{}, '平日の時間', { 平日の時間: '1:30' }]]) {
    const o = go(plan, {}, '2027-01-15', [], usual); assert.ok(o.errors.some(e => e.includes(word)), word); assert.equal(o.after.spare, null, word); assert.equal(o.before.spare, null, word);
  }
  const warn = (plan, boki) => { const o = go(plan, boki); return (o.changes.find(x => x.pause)?.pause || o.pauses[0]).warn.join(); };
  assert.match(warn({}, { 取り組む曜日: '月水金' }), /月水金/); assert.match(warn({}, { '1日の量': '' }), /1日の量/); assert.match(warn({ 休むもの: ['簿記｜2027\/2\/1'] }), /2027\/2\/1/);
  assert.match(warn({ 休むもの: ['簿記｜2027-01-20｜4'] }), /納期より前/); assert.equal(go({ 休むもの: ['簿記｜2027-01-20｜4'], 組み直し: ['A社｜24', '簿記｜2'] }).pauses[0].warn.length, 0);
  assert.match(warn({}, { 期限: '3月28日' }), /期限/); assert.match(warn({}, { 全体の量: '320問' }), /全体の量/); assert.match(warn({ 休むもの: ['簿記｜2027-02-01｜半分'] }), /半分/);
  assert.match(c.replan(PLAN, null, [BOKI], [], '2027-01-15').errors.join(), /見つかりません/); assert.equal(go({ 納期: '', 使えない時間: ['2027-01-17｜3'] }).errors.length, 1); assert.match(warn({ 休むもの: ['簿記2級｜2027-02-01'] }), /見つからない/); assert.match(warn({ 今のまま: ['A社｜24'] }), /今のまま/);
});
test('使えない時間を引く', () => {
  const o = go({ 使えない時間: ['2027-01-17｜3｜家族と出かける'] }); assert.deepEqual([o.errors, o.free, o.after.spare], [[], 25.5, -1.5]);
  assert.deepEqual([go({ 使えない時間: ['2027-01-18｜5'] }).free, go({ 使えない時間: ['2027-01-18｜5'] }).busy[0].taken], [27, 1.5]); // その日に使える時間より多くは引かない
  assert.match(go({ 使えない時間: ['17日の夜'] }).errors.join(), /17日の夜/); assert.match(go({ 使えない時間: ['2027-02-17｜3'] }).errors.join(), /外にあります/);
});
test('時刻を決めた同じ日の工程は、同じプロジェクトでも時刻の順に出る', () => {
  const P = { a: { 状態: '進行中' } }, t = (name, extra) => ({ id: name, name, project: 'a', 状態: 'これから', 予定日: '2027-01-20', ...extra });
  const names = (...x) => c.pickToday(x, P, '2027-01-20', 5).map(y => y.name);
  assert.deepEqual(names(t('A社に送る', { 時刻: '21:00' }), t('試して直す', { 時刻: '20:00' })), ['試して直す', 'A社に送る']);
  assert.deepEqual(names(t('試して直す', { 時刻: '20:00', 状態: '完了', 完了日: '2027-01-20' }), t('A社に送る', { 時刻: '21:00' })), ['A社に送る']);
  assert.equal(names(t('x'), t('y')).length, 1);
  const day4 = ['9:00', '10:00', '13:00', '15:00'].map((時刻, i) => t(`${9 - i}番`, { 時刻 }));
  assert.deepEqual(c.pickToday(day4, P, '2027-01-20', 3).map(x => x.name), ['9番', '8番', '7番', '6番']);
  assert.equal(c.pickToday(day4.map((x, i) => (i < 3 ? { ...x, 状態: '完了', 完了日: '2027-01-20' } : x)), P, '2027-01-20', 3).length, 1);
  assert.deepEqual(c.pickToday([...day4.slice(0, 2), { ...t('別'), project: 'b' }], { ...P, b: { 状態: '進行中' } }, '2027-01-20', 3).map(x => x.name).sort(), ['8番', '9番', '別']);
});
test('同じ名前の行は足し、コロンで組になった行も読む', () => {
  const o = go({ 今のまま: ['集客｜12｜動画', '集客｜3｜記事', { 'A社｜24｜納期': '29日' }], 組み直し: ['集客｜3'], 休むもの: [] });
  assert.deepEqual([o.errors, o.changes[0].was, o.before.parts[1].note], [[], 15, '納期：29日']);
});
test('時刻と日付の書き方', () => {
  assert.equal(c.clockText(20), '20:00'); assert.equal(c.clockText(540), '9:00'); assert.equal(c.clockText('9：00'), '9:00');
  assert.deepEqual(['2027-02-28', '2027-02-30', '2027-13-01', ''].map(c.realDate), [true, false, false, false]);
});
test('今週は月曜から今日まで', () => {
  assert.equal(c.weekStart(D), '2027-01-11'); assert.equal(c.weekStart('2027-01-17'), '2027-01-11'); assert.equal(c.weekStart('2027-01-18'), '2027-01-18');
  assert.equal(c.doneThisWeek([10, 11, 15, 16].map(d => t('x', '', { 状態: '完了', 完了日: `2027-01-${d}` })), D).length, 2);
});
const DAY = `## 実践設定シート

### デイリータスクの選択

- [ ] [[動画の構成を書く]]
- [ ] 部屋を片づける
- 

### 障害コントラスト
Q. 今日じゃまになりそうなことは？
- 題が決まらない
- [[SNS|スマホ]]を見る

### 質問型アクション

\`\`\`polaris-planner
実践設定
\`\`\`

- 

### 現実イメージング

- 机に座る

## 今日の予定

- [ ] 20:00 - 20:20 [[動画の構成を書く]]
- [ ] 20:30 - 20:45 [[動画の構成を書く]]
`;
test('実践設定シートを、デイリーノートの文字から読む', () => {
  const r = c.readPractice(DAY); assert.deepEqual(r.rows.map(x => [x.text, x.link, x.done]), [['[[動画の構成を書く]]', '動画の構成を書く', false], ['部屋を片づける', '', false]]);
  assert.deepEqual(r.parts.障害コントラスト, ['題が決まらない', 'スマホを見る']); assert.deepEqual(r.parts.現実イメージング, ['机に座る']); assert.deepEqual(r.parts.質問型アクション, []);
  assert.deepEqual(c.readPractice('### デイリータスク選択\n- [x] ランニング\n### Day\n## 固定型ビジュアルリマインダー\n- 付箋').parts.固定式ビジュアルリマインダー, ['付箋']);
  assert.deepEqual(c.readPractice('').rows, []); assert.deepEqual(c.readPractice('普通のノート\n- [ ] x').rows, []);
});
test('質問の下書きは、空の行だけを置き換え、書いた文は残す', () => {
  const a = c.addQuestions(DAY, ['私は、書くか？']); assert.equal(a, DAY.replace('実践設定\n```\n\n- \n', '実践設定\n```\n\n- 私は、書くか？\n'));
  const b = c.addQuestions(a, ['私は、片づけるか？']); assert.deepEqual(c.readPractice(b).parts.質問型アクション, ['私は、書くか？', '私は、片づけるか？']); assert.deepEqual(c.readPractice(b).parts.現実イメージング, ['机に座る']);
  assert.equal(c.addQuestions('## メモ', ['x']), '## メモ'); assert.equal(c.addQuestions('### 質問型アクション', ['x']), '### 質問型アクション\n\n- x');
});
test('選択と予定のチェックをそろえ、分けた予定の途中は残す', () => {
  const H = '今日の予定', on = r => r.link === '動画の構成を書く', all = c.tick(DAY, H, on, true);
  assert.equal(all.match(/\[x\]/g).length, 3); assert.equal(c.tick(all, H, on, false), DAY);
  const half = DAY.replace('- [ ] 20:00', '- [x] 20:00'); assert.equal(c.tick(half, H, on, false), half); assert.equal(c.tick(half, H, on, true), all);
  assert.match(c.tick('### デイリータスクの選択\n- 走る', H, r => r.text === '走る', true), /- \[x\] 走る/);
  const L = (sel, plan, base) => c.lineDone([{ box: true, start: null, done: sel }, { box: true, start: 1, done: plan }], base);
  assert.deepEqual([L(true, false, false), L(false, true, false), L(true, false, true), L(false, false, true), L(true, false)], [true, true, false, false, true]);
});
test('選んだだけの仕事も今日に入り、時刻は予定から取る', () => {
  const r = c.applySchedule([{ id: 'a', 時刻: '9:00' }, { id: 'b' }], [{ task: 'a', start: null }, { task: 'a', start: 1200, minutes: 30 }, { task: 'b', start: null }], D);
  assert.deepEqual(r.map(x => [x.今日, x.時刻]), [[D, '20:00'], [D, undefined]]);
  assert.equal(c.question(t('ランニング', ''), P), '私は、今日ランニングをするか？');
});

test('質問の文を、書き直しても仕事に結びつける', () => {
  const t = [{ id: 'a', name: '動画の構成を書く', time: '20:00' }, { id: 'b', name: '構成を書く', time: '21:30' }], run = (x, items = t, o = []) => { const r = c.matchQuestions(items, x, o); return [Object.fromEntries(r.map), r.rest]; };
  assert.deepEqual(run(['構成を書くか？', '動画の構成を書くか？'])[0], { a: '動画の構成を書くか？', b: '構成を書くか？' });
  assert.deepEqual(run(['21時30分に見直すか？', '２０時に終えるか？'])[0], { b: '21時30分に見直すか？', a: '２０時に終えるか？' });
  for (const x of ['120時間やるか？', '20時間やるか？', '最後までやるか？']) assert.deepEqual(run([x]), [{}, [x]]);
  // 仕事を入れ替えたあとに残った質問を、別の仕事に当てない
  const old = ['私は、20時に動画の構成を書くか？'];
  assert.deepEqual(run(old, [{ id: 'c', name: '部屋を片づける', time: '20:00' }], ['動画の構成を書く']), [{}, old]);
  assert.deepEqual(run(old, [t[1]], ['動画の構成を書く']), [{}, old]);
  assert.deepEqual(run(['20時にやるか？'], [t[0], { id: 'd', name: '洗濯', time: '20:00' }])[0], {}); // 同じ時刻が2つ
});
test('あとから足した行では、完了を取り消さない', () => {
  const S = done => ({ box: true, start: null, done }), P = done => ({ box: true, start: 720, done }), L = (rows, sides, base) => c.lineDone(c.settled(rows, sides), base);
  assert.equal(L([S(false), P(true)], '予', true), true); assert.equal(L([S(true), P(false)], '選', true), true);
  assert.equal(L([S(true), P(false)], '予', false), true); // 足した行に、はじめから印が付いている
  assert.equal(L([S(false), P(true)], '選予', true), false); assert.equal(L([S(false), P(true)], '選予', false), true);
  assert.equal(c.sidesOf([S(true)]), '選'); assert.equal(c.sidesOf([S(true), P(true)]), '選予');
});
test('選択の行の書き方のゆれ', () => {
  const rows = c.readPractice('### デイリータスクの選択\n- [ ] [[A]]\n  - 先に題を決める\n- [-] やめた\n- [ ]空白なし\n- [x](https://example.com)\n- [ ] B').rows;
  assert.deepEqual(rows.map(r => r.text), ['[[A]]', '空白なし', '[x](https://example.com)', 'B']);
  const g = c.readPractice('### デイリータスクの選択\n- 仕事\n  - メモ\n\t- [ ] [[A]]\n  - [x] B\n- 勉強\n- [ ] C\n  - [ ] 小さい手順').rows;
  assert.deepEqual(g.map(r => [r.text, r.done]), [['[[A]]', false], ['B', true], ['勉強', false], ['C', false]]);
  const w = '### 質問型アクション\r\n\r\n- \r\n'; assert.equal(c.addQuestions(w, ['書くか？']), '### 質問型アクション\r\n\r\n- 書くか？\r\n');
});

/* ---- プロジェクトの画面と、ホームの今週 ---- */
const PNOTE = `---
状態: 進行中
---

\`\`\`polaris-planner
プロジェクト
\`\`\`

## 終わったと言える状態

- [x] 数えない

## 進め方
%% 大きな区切りを、日付の順に書く
- [ ] 1月9日　例
%%

- [x] 1月9日　1本目の動画を公開する
- [-] やめた区切り
- [ ] 1月24日　[[記事1 本文|記事]]を公開する
- [ ] 
\`\`\`
- [ ] コードの中
\`\`\`

## 決めたこと

- 2027-01-20　決めたことは記録に数えない

## 作業の記録

- 2027-01-10　本人の話　最初の予約が1件
- 2027-01-14　AI　チェック表を直した。[[請求書チェック表|表]]と[[A社/範囲]]
- 2027-01-14　同じ日の古い行
- 2027-13-40　日付でない
- 
`;
test('プロジェクトの本文から、進め方と最後の記録だけを読む', () => {
  const x = c.parseNote(PNOTE);
  assert.deepEqual(x.steps, [{ done: true, text: '1月9日　1本目の動画を公開する' }, { done: false, text: '1月24日　記事を公開する' }]);
  assert.deepEqual(c.lastLog(x, D), { date: '2027-01-14', text: 'AI　チェック表を直した。表と範囲' });
  assert.deepEqual(c.parseNote(PNOTE.replace(/\n/g, '\r\n')), x);
});
test('ひな形のままのプロジェクトは、進み具合も記録も出さない', () => {
  const text = require('node:fs').readFileSync(require('node:path').join(__dirname, '../templates/プロジェクト.md'), 'utf8');
  for (const h of ['何のため', '終わったと言える状態', '進め方', '決めたこと', '資料とメモ', '作業の記録', 'つまずいたこと']) assert.match(text, new RegExp(`^## ${h}$`, 'm'));
  const note = c.parseNote(text);
  assert.deepEqual([note.steps, c.lastLog(note, D)], [[], null]);
  const o = c.outline({ id: '新', 状態: '進行中', 全体の量: null, 期限: null }, [], D, note);
  assert.deepEqual([o.bar, o.next, o.done, o.minutes, o.limit], [null, [], [], 0, '']);
});
test('プロジェクトの次の仕事、終えた仕事、かかった時間', () => {
  const p = { id: '集客', 状態: '進行中', 期限: '2027-03-31' };
  const ts = [t('後', '集客', { 予定日: '2027-01-20' }), t('日なし', '集客', { 予定日: null }), t('今日21時', '集客', { 時刻: '21:00' }), t('今日9時', '集客', { 時刻: '9:00', 予定日: '2027-01-30', 今日: D }), t('ほか', '簿記'),
    t('古', '集客', { 状態: '完了', 完了日: '2027-01-05', かかった時間: 75 }), t('新', '集客', { 状態: '完了', 完了日: '2027-01-14', かかった時間: '45' }), t('時間なし', '集客', { 状態: '完了', 完了日: '2027-01-09' })];
  const o = c.outline(p, ts, D, c.parseNote(PNOTE));
  assert.deepEqual(o.next.map(x => x.name), ['今日9時', '今日21時', '後', '日なし']);
  assert.deepEqual(o.done.map(x => x.name), ['新', '時間なし', '古']);
  assert.deepEqual([o.minutes, o.timed, o.limit], [120, 2, '期限まであと75日']);
  assert.deepEqual(o.bar, { name: '進め方', done: 1, total: 2, unit: '', percent: 50 });
});
test('進み具合は、全体の量があればそちらを出す', () =>
  assert.deepEqual(c.outline({ ...P.簿記, 単位: '問', 量の名前: '問題集' }, [t('8問', '簿記', { 状態: '完了', 完了日: D, 進んだ量: 32 })], D, c.parseNote(PNOTE)).bar, { name: '問題集', done: 32, total: 320, unit: '問', percent: 10 }));
test('期限の日、過ぎた日、終わったプロジェクト、読めない期限', () => {
  const at = o => c.outline({ id: 'x', 状態: '進行中', ...o }, [], D).limit;
  assert.deepEqual([at({ 期限: D }), at({ 期限: '2027-01-12' }), at({ 期限: '2027-01-12', 状態: '完了' }), at({ 期限: '3月末' })], ['今日が期限', '期限を3日過ぎています', '', '']);
});
test('仕事の日付は、今日、明日、それ以外で言い方が変わる', () => {
  assert.deepEqual([t('a', '集客'), t('b', '', { 予定日: '2027-01-16' }), t('c', '集客', { 予定日: '2027-01-18', 時刻: '9:05' }), t('d', '', { 予定日: null })].map(x => c.due(x, P, D)), ['今日 20:00', '明日', '1/18（月） 9:05', '']);
});
test('今週の7日。完了の合計は「完了　今週N件」と同じで、待ちの仕事と文字だけの仕事は数えない', () => {
  const ts = [t('月', '集客', { 状態: '完了', 完了日: '2027-01-11' }), t('今', '簿記', { 状態: '完了', 完了日: D }), t('残り', '集客', { 予定日: '2027-01-13' }), t('先を今日に', '集客', { 予定日: '2027-01-17', 今日: D }), t('日', '集客', { 予定日: '2027-01-17' }), t('待つ', '待'), t('文字', '', { plain: 'x', 今日: D }), t('来週', '集客', { 予定日: '2027-01-18' }), t('先週', '集客', { 状態: '完了', 完了日: '2027-01-10' }), t('文字済', '', { plain: 'y', 状態: '完了', 完了日: D })];
  const w = c.week(ts, P, D);
  assert.deepEqual(w.map(x => x.date.slice(8)), ['11', '12', '13', '14', '15', '16', '17']);
  assert.deepEqual(w.map(x => `${x.done}/${x.left}`), ['1/0', '0/0', '0/1', '0/0', '1/1', '0/0', '0/1']);
  assert.equal(w.reduce((n, x) => n + x.done, 0), c.doneThisWeek(ts, D).filter(x => !x.plain).length);
});
test('プロジェクトの名前。使えない字と、もうある名前を断る', () => {
  const has = ['集客', 'Blog'];
  assert.equal(c.nameError('英会話', has), ''); assert.equal(c.nameError('A社の請求処理', has), '');
  assert.match(c.nameError('  ', has), /名前を入れて/);
  for (const x of ['a/b', 'a:b', 'a#b', '[a]', 'a|b', 'a^b', 'a\\b', '.a', 'a?', 'a.']) assert.match(c.nameError(x, has), /使えません/, x);
  for (const x of ['集客', 'blog', '集客 ']) assert.match(c.nameError(x, has), /もうあります/, x);
});
test('ひな形の日付と名前を入れる', () =>
  assert.equal(c.fill('{{title}} {{ date }} {{date:YYYY}} {{time}} {{other}}', { title: '英$1会話', date: D, time: '09:00' }, f => f + '!'), `英$1会話 ${D} YYYY! 09:00 {{other}}`));
test('メモは、見出しと表と区切りを飛ばした最初の1行を出す', () =>
  assert.deepEqual(['---\n作った日: 2027-01-05\n---\n\n# 題\n\n| a | b |\n|---|---|\n---\n- [ ] **請求書**を[[A社|A社]]へ\n次の行', ''].map(x => c.parseNote(x).first), ['請求書をA社へ', '']));
test('題のあるノートでも、進め方と記録を読む', () => {
  const x = c.parseNote('# 集客\n\n## 何のため\n\n- [ ] 数えない\n\n## 進め方\n\n### 1月\n\n- [x] 1本目\n- [ ] 2本目\n\n## 決めたこと\n\n- [ ] 数えない\n- 2027-01-15　数えない\n\n## 作業の記録\n\n- 2027-01-10　公開した\n\n# つまずいたこと\n\n- 2027-01-14　数えない');
  assert.deepEqual(x.steps.map(y => y.text), ['1本目', '2本目']); assert.deepEqual(c.lastLog(x, D), { date: '2027-01-10', text: '公開した' });
  for (const h of ['### 作業の記録', '# 作業の記録']) assert.equal(c.lastLog(c.parseNote(`## 決めたこと\n${h}\n- 2027-01-10　した`), D)?.text, 'した', h);
});
test('記録の日付は、スラッシュ、太字、1けたの月と日も読み、今日より先の日付は外す', () => {
  const log = (...rows) => c.lastLog(c.parseNote(`## 作業の記録\n${rows.map(x => `- ${x}`).join('\n')}`), D);
  assert.deepEqual(log('**2027/01/14**　AI　直した', '2027-01-13　前'), { date: '2027-01-14', text: 'AI　直した' });
  assert.deepEqual(log('2027-01-13　前', '2027/1/9　古い', '__2027-01-14__ 太字'), { date: '2027-01-14', text: '太字' });
  assert.equal(log('2027/1/9　直した').date, '2027-01-09');
  assert.equal(log('2027-01-16　あした', '2027-01-15　今日', '2027-01-14　きのう').text, '今日');
  assert.deepEqual([log('2027-01-20　先だけ'), log('1/14　年がない'), log('2026/02/30　ない日'), log('2027-01-141　数字')], [null, null, null, null]);
});
test('長すぎる名前と、Windowsで使えない名前を断る', () => {
  assert.equal(c.nameError('あ'.repeat(80), []), ''); for (const x of ['あ', 'a']) assert.match(c.nameError(x.repeat(81), []), /長すぎます/); assert.match(c.nameError('👍'.repeat(70), []), /長すぎます/); // 絵文字はファイル名の上限（255バイト）に先に届く
  for (const x of ['CON', 'nul', 'Com1', 'LPT9', 'aux.書類']) assert.match(c.nameError(x, []), /Windows/, x);
  for (const x of ['CONTACT', 'com10', 'コン']) assert.equal(c.nameError(x, []), '', x);
});
test('ホームは閲覧で開き、出たら前の表示に戻す。表示が変わった合図が来なくても、先に来ても残らない', async () => {
  for (const early of [false, true]) {
    let mode = 'source';
    const view = { file: null, getMode: () => mode, getState: () => ({}), setState: async s => { await null; mode = s.mode; } };
    const me = { settings: { homePath: 'ホーム.md' }, modes: new WeakMap(), app: { vault: {}, workspace: { getLeavesOfType: () => [{ view }] } } }; view.leaf = {};
    const go = async path => { view.file = { path }; PolarisPlanner.prototype.homeView.call(me); if (early) PolarisPlanner.prototype.homeView.call(me); await new Promise(r => setTimeout(r)); return mode; };
    const seen = []; for (const p of ['A', 'ホーム.md', 'B', 'ホーム.md', 'C']) seen.push(await go(p));
    assert.deepEqual(seen, ['source', 'preview', 'source', 'preview', 'source'], early ? '先に来る' : '来ない');
  }
});

/* ---- 年から日までの、ノートの作成と紐付け ---- */
const fs = require('node:fs'), path = require('node:path');
const TPL = n => fs.readFileSync(path.join(__dirname, '../templates', `${n}.md`), 'utf8');
const EMPTY = (body, targets = '### 仕事\n\n- [ ] \n\n### 勉強\n\n- [ ] \n') => `## ターゲット\n\n${targets}\n## 重要度チェック\n\n\n## リバースプランニング\n\n${body}`;
const sheetOf = (name, text) => ({ name, 期間: name, data: c.parseSheet(text) });
test('空のリバースプランニングに、下の期間へのリンクを遠いほうから入れる', () => {
  assert.equal(c.fillSteps(EMPTY('- \n'), '2027-Q1').split('## リバースプランニング\n')[1], '\n- [[2027-03]]\n\t- 仕事：\n\t- 勉強：\n- [[2027-02]]\n\t- 仕事：\n\t- 勉強：\n- [[2027-01]]\n\t- 仕事：\n\t- 勉強：\n');
  const m = c.fillSteps(EMPTY('- \n'), '2027-01'); assert.deepEqual(m.match(/^- .*W.*$/gm), ['- [[2027-W04]]（1/25〜1/31）', '- [[2027-W03]]（1/18〜1/24）', '- [[2027-W02]]（1/11〜1/17）', '- [[2027-W01]]（1/4〜1/10）']);
  const w = c.fillSteps(EMPTY('- \n\n## デイリータスク\n\n- \n'), '2027-W02'); assert.deepEqual(w.match(/^- \[\[.*$/gm).filter((_, i) => i % 6 === 0), ['- [[2027-01-17|1月17日（日）]]：', '- [[2027-01-11|1月11日（月）]]：']); assert.match(w, /1月11日（月）\]\]：\n\n## デイリータスク\n\n- \n$/);
  assert.match(c.fillSteps(EMPTY('- [ ] \n', '- [ ] \n'), '2027'), /- \[\[2027-Q4\]\]\n\t- \n- \[\[2027-Q3\]\]/); // 見出しのないシート
  assert.equal(c.fillSteps(EMPTY('- \n').replace(/\n/g, '\r\n'), '2027-Q1'), c.fillSteps(EMPTY('- \n'), '2027-Q1').replace(/\n/g, '\r\n'));
});
test('リンクは2回入れても増えず、書いてあるものは変えない', () => {
  for (const n of ['2027', '2027-Q1', '2027-01', '2027-W02']) { const x = c.fillSteps(EMPTY('- \n'), n); assert.equal(c.fillSteps(x, n), x, n); assert.deepEqual(c.parseSheet(x).steps.flatMap(s => s.items), [], n); }
  for (const body of ['- 書きかけ\n', '- [[2027-02]]\n', '- [[2027-03]]\n\t- 登録\n', '- 1月末：\n', '- [[2027-03]]\n\t- 仕事：a\n', '![[絵.png]]\n', '### 前半\n', '```\n- a\n```\n']) assert.equal(c.fillSteps(EMPTY(body), '2027-Q1'), EMPTY(body), body);
  assert.equal(c.fillSteps('## ターゲット\n- a\n', '2027-Q1'), '## ターゲット\n- a\n');
  const cut = c.fillSteps(EMPTY('- \n'), '2027-Q1').replace(/\t- 勉強：\n/g, ''); assert.equal(c.fillSteps(cut, '2027-Q1'), cut); // 自分で消した行は戻さない
});
test('自分で変えた頭の言葉は、中身がなくても戻さない', () => {
  const x = c.fillSteps(EMPTY('- \n'), '2027-Q1').replaceAll('\t- 仕事：', '\t- 売上：'); assert.equal(c.fillSteps(x, '2027-Q1'), x);
  const y = c.fillSteps(EMPTY('- \n'), '2027-Q1').replace('### 仕事', '### 教室'); assert.equal(c.fillSteps(y, '2027-Q1'), y); // 見出しのほうを変えたとき
});
test('書いてあるシートとひな形は、開いても書き換わらない', () => {
  let n = 0;
  for (const name of ['2027', '2027-Q1', '2027-Q2', '2027-Q3', '2027-Q4', '2027-01', '2027-02', '2027-03', '2027-W01', '2027-W02', '2027-W03']) {
    const text = c.fillSteps(EMPTY('- \n', '### 仕事\n\n- [ ] 決めたこと\n'), name);
    assert.equal(c.fillSteps(text, name), text, name); assert.equal(c.noTargets(text), false, name); n++;
  }
  assert.ok(n >= 10); // 数えたシートが0枚でないこと
  assert.equal(c.fillSteps(TPL('年間').replaceAll('{{date:YYYY}}', '2027'), '2027'), TPL('年間').replaceAll('{{date:YYYY}}', '2027')); // 年は、ひな形の形とプラグインの形が同じ
  assert.equal(c.fillSteps(TPL('年間').replace(/\n- \[\[[\s\S]*$/, '\n- \n'), '2027'), TPL('年間').replaceAll('{{date:YYYY}}', '2027'));
});
test('「仕事：」の下の短期目標を読み、中身のない頭の言葉は数えない', () => {
  const up = sheetOf('2027-Q1', EMPTY('- [[2027-01]]\n\t- 仕事：予約6件\n\t- 仕事：\n\t\t- 動画4本\n\t\t- 記事2本\n\t\t\t- 細かい\n\t- 勉強：\n\t- 1月15日：構成を書く\n\t- 前の書き方\n- [[2027-02]]\n\t- 仕事：\n'));
  assert.deepEqual(up.data.steps.map(x => x.items), [['仕事：予約6件', '仕事：動画4本', '仕事：記事2本', '1月15日：構成を書く', '前の書き方'], []]);
  const a = c.above(sheetOf('2027-01', EMPTY('- \n', '### 仕事\n- [x] 予約 6件\n\n### 勉強\n- [ ] 前の書き方\n')), [up]);
  assert.deepEqual(a.goals, [{ group: '仕事', text: '動画4本' }, { group: '仕事', text: '記事2本' }, { group: '', text: '1月15日：構成を書く' }]); assert.deepEqual(a.lacks, a.goals.map(x => x.text));
  assert.equal(c.above(sheetOf('2027-02', ''), [up]).empty, true);
});
test('短期目標を、同じ見出しのターゲットに足す', () => {
  const t = c.addGoals(EMPTY('- \n'), [{ group: '仕事', text: 'a' }, { group: '仕事', text: 'b' }, { group: '教室', text: 'c' }, { group: '', text: 'd' }]);
  assert.equal(t.split('## 重要度')[0], '## ターゲット\n\n- [ ] d\n\n### 仕事\n\n- [ ] a\n- [ ] b\n\n### 勉強\n\n- [ ] \n\n### 教室\n\n- [ ] c\n\n');
  assert.deepEqual(c.parseSheet(t).groups.map(g => [g.name, g.items.map(x => x.text)]), [['', ['d']], ['仕事', ['a', 'b']], ['教室', ['c']]]);
  const own = EMPTY('- \n', '### 仕事\n\n- [x] 済んだ\n\t- 細かい\n\n### 勉強\n\n- [ ] \n'); assert.match(c.addGoals(own, [{ group: '仕事', text: 'a' }]), /- \[x\] 済んだ\n\t- 細かい\n- \[ \] a\n\n### 勉強/);
});
test('ターゲットが空のときだけ、見出しを上のシートに合わせる', () => {
  assert.match(c.inherit(EMPTY('- \n'), ['教室', '健康']), /^## ターゲット\n\n### 教室\n\n- \[ \] \n\n### 健康\n\n- \[ \]\s*\n\n## 重要度/);
  for (const x of ['### 仕事\n\n- [ ] 書いた\n', '### 仕事\n\n![[絵.png]]\n']) assert.equal(c.inherit(EMPTY('- \n', x), ['教室']), EMPTY('- \n', x));
});
test('開いたノートの見出しは消さず、上にある見出しだけを足す', () => {
  const t = '### 仕事\n\n- [ ] \n\n### 教室\n\n- [ ] \n'; assert.deepEqual(c.parseSheet(c.addHeads(EMPTY('- \n', t), ['仕事', '勉強'])).names, ['仕事', '教室', '勉強']);
  assert.equal(c.addHeads(EMPTY('- \n', t), ['教室', '仕事']), EMPTY('- \n', t));
  for (const h of ['### **仕事**', '### 1. 仕事', '### 仕事：', '### １．仕事', '#### __仕事__']) assert.equal(c.addHeads(EMPTY('- \n', `${h}\n\n- [ ] \n`), ['仕事']), EMPTY('- \n', `${h}\n\n- [ ] \n`), h);
});
test('作るノートの名前と枚数', () => {
  const n = (d, years, opened) => c.toMake(d, y => years.includes(y), opened), count = x => [/Q/, /^\d{4}-\d{2}$/, /W/, /^\d{4}-\d{2}-\d{2}$/].map(r => x.filter(y => r.test(y)).length);
  assert.deepEqual(n('2027-01-15', []), []); // 年のノートを作るまでは、何も作らない
  assert.deepEqual(count(n('2027-01-15', ['2027'])), [4, 3, 4, 7]);
  assert.deepEqual(count(n('2027-01-15', ['2027'], '2027-W03')), [4, 3, 4, 14]); assert.deepEqual(count(n('2027-01-15', ['2027'], '2027-W01')), [4, 3, 4, 7]); assert.deepEqual(count(n('2027-01-15', ['2027', '2028'], '2028')), [8, 3, 4, 7]); assert.deepEqual(count(n('2027-01-15', ['2027'], '2028')), [4, 3, 4, 7]); // 計画でない「2028」を開いても増えない
  assert.deepEqual(n('2027-01-15', [], '2027-W03'), []); assert.deepEqual(n('2027-01-15', [], '2027'), []);
  assert.deepEqual(count(n('2027-01-15', ['2027'], '2027-05')), [4, 3, 4, 7]);
  assert.deepEqual(count(n('2026-12-25', ['2027'], '2027')), [4, 3, 4, 0]); assert.deepEqual(count(n('2026-12-25', ['2026', '2027'], '2027')), [8, 6, 9, 7]);
  const jan = n('2027-01-02', ['2027']); assert.ok(jan.includes('2027-01-04') && !jan.includes('2026-W53')); assert.ok(n('2027-01-02', ['2026', '2027']).includes('2026-W53'));
  assert.ok(!n('2025-12-30', ['2025']).some(x => x.startsWith('2026'))); assert.ok(n('2025-12-30', ['2025', '2026']).includes('2026-W01'));
});
test('1日ずつ進めて開くと、いつもその日のノートがあり、上へのリンクの先もあって、二重にならない', () => {
  const have = new Set(['2026', '2027', '2028']), miss = []; let made = 0, most = 0;
  for (let d = '2026-12-20'; d <= '2028-01-10'; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) {
    const list = c.toMake(d, y => have.has(y)), fresh = list.filter(x => !have.has(x)); assert.equal(new Set(list).size, list.length);
    for (const x of fresh) have.add(x); made += fresh.length; if (d > '2026-12-20') most = Math.max(most, fresh.length);
    const p = c.periods(d); for (const x of [d, p.週, p.月, p.四半期, ...c.around(p.週).up]) if (!have.has(x)) miss.push(`${d}:${x}`);
    assert.deepEqual(c.toMake(d, y => have.has(y)).filter(x => !have.has(x)), []); // もう1度開いても増えない
  }
  assert.deepEqual(miss, []); assert.ok(most <= 24, `1日で${most}枚`); assert.equal(made, have.size - 3);
  assert.ok([...have].filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).every(x => x >= '2026-12-14' && x <= '2028-01-16'));
});
test('日のノートの頭の1行を、リンクの行と前の書き方の両方から読む', () => {
  const s = body => sheetOf('2027-W02', EMPTY(body));
  assert.equal(c.dayLine(s('- [[2027-01-15|1月15日（金）]]：構成を書く。[[A/集客|集客]]を見る\n- [[2027-01-14|1月14日（木）]]：\n'), D), '構成を書く。集客を見る'); assert.equal(c.dayLine(s('- [[2027-01-14|1月14日（木）]]：\n'), '2027-01-14'), '');
  assert.equal(c.dayLine(s('- 1月16日（土）：撮る\n- 1月15日（金）：構成を書き終える\n'), D), '構成を書き終える'); assert.equal(c.dayLine(s('- 11月15日（月）：違う\n'), D), ''); assert.equal(c.dayLine(null, D), '');
});
test('ひな形の曜日の言葉も埋まる', () => {
  const t = c.fill(TPL('週間'), { date: '2027-W02', title: '2027-W02', time: '' }, (f, i = 0) => { const d = new Date(Date.UTC(2027, 0, 11 + i)).toISOString().slice(0, 10); return f === 'YYYY-MM-DD' ? d : f === 'M月D日' ? `${+d.slice(5, 7)}月${+d.slice(8)}日` : f === 'YYYY' ? '2027' : f === 'YYYY-MM' ? '2027-01' : '2027-Q1'; });
  assert.ok(!t.includes('{{')); assert.equal(c.fillSteps(t, '2027-W02'), t); assert.equal(t.match(/リバースプランニング\n\n([\s\S]*?)\n\n/)[1], c.fillSteps(EMPTY('- \n'), '2027-W02').match(/リバースプランニング\n\n([\s\S]*?)\n$/)[1]); // ひな形とプラグインの形が同じ
});
test('見出しの書き方がゆれても、同じ見出しとして写す', () => {
  for (const h of ['**仕事**', '1. 仕事', '仕事：', '２）仕事', '==仕事==']) {
    const low = EMPTY('- \n', `### ${h}\n\n- [ ] \n`), up = sheetOf('2027-Q1', EMPTY('- [[2027-01]]\n\t- 仕事：a\n', `### ${h}\n- b\n`)); assert.deepEqual(up.data.names, ['仕事'], h);
    assert.match(c.addGoals(low, c.above(sheetOf('2027-01', low), [up]).goals), new RegExp(`### ${h.replace(/[*.]/g, '\\$&')}\n\n- \\[ \\] a\n`), h);
  }
  assert.deepEqual(c.parseSheet('## ターゲット\n### 1.5倍にする\n- a\n### 仕事（教室）\n- b').names, ['1.5倍にする', '仕事（教室）']);
});
test('計画のノートと見なすのは、「シート」のブロックと計画の見出しがあるものだけ', () => {
  const block = '```polaris-planner\nシート\n```\n', plan = t => c.isPlan(c.parseSheet(t));
  assert.equal(plan(block + EMPTY('- \n')), true); assert.equal(plan((block + EMPTY('- \n')).replace(/\n/g, '\r\n')), true); assert.equal(plan(TPL('年間')), true);
  for (const t of ['', '# 2027\n\n家計の合計', EMPTY('- \n'), block, '```polaris-planner\n今日\n```\n' + EMPTY('- \n'), 'シート\n' + EMPTY('- \n'), block + '## 目標\n- a', block + '## ターゲット\n- a']) assert.equal(plan(t), false, t);
});
test('消したノートの控えは、作り直したときに、その下の分も忘れる', () => {
  const gone = ['2027-Q3', '2027-W02', '2027-01-16', '2028-01-01', '2026-W53']; // 2028-01-01 は 2027-W52 の日
  assert.deepEqual(c.forget(gone, '2027-W02'), ['2027-Q3', '2028-01-01', '2026-W53']); assert.deepEqual(c.forget(gone, '2027-01'), ['2027-Q3', '2028-01-01', '2026-W53']);
  assert.deepEqual(c.forget(gone, '2027'), ['2026-W53']); assert.deepEqual(c.forget(gone, '2027-01-16'), ['2027-Q3', '2027-W02', '2028-01-01', '2026-W53']);
});
/* ---- 前からの人のVault：プラグインの処理を、まねたObsidianの上で動かす ---- */
const OLD = (files, { daily, core } = {}) => {
  const data = new Map(Object.entries(files)), log = [], on = {}, store = {}; said.length = 0;
  const file = p => ({ path: p, basename: p.split('/').pop().replace(/\.md$/, ''), extension: 'md', stat: { mtime: data.get(p), size: data.get(p).length } });
  const get = p => (data.has(p) ? file(p) : null), read = async f => data.get(f.path).replace(/^\uFEFF/, '');
  const vault = { getMarkdownFiles: () => [...data.keys()].map(file), read, cachedRead: read, getFileByPath: get, getFolderByPath: () => true, on: (name, fn) => { on[name] = fn; },
    create: async (p, t) => { if (data.has(p)) throw Error('もうある'); log.push(`作る ${p}`); data.set(p, t); on.create?.(file(p)); return file(p); },
    readBinary: async f => new TextEncoder().encode(data.get(f.path)).buffer, process: async (f, fn) => { const t = fn(data.get(f.path)); if (t !== data.get(f.path)) log.push(`書く ${f.path}`); data.set(f.path, t); return t; },
    remove: p => { const f = file(p); data.delete(p); on.delete?.(f); }, move: (a, b) => { data.set(b, data.get(a)); data.delete(a); on.rename?.(file(b), a); } };
  const workspace = { getLeavesOfType: () => [], getLeaf: () => ({ openFile: async f => log.push(`開く ${f.path}`) }), openLinkText: async link => log.push(`Obsidianへ ${link}`) };
  const p = Object.assign(Object.create(PolarisPlanner.prototype), { _loaded: true, saved: {}, settings: { ...c.DEFAULTS, date: D }, sheets: new Map(), notes: new Map(), registerEvent: () => {}, register: fn => { p.undo = fn; },
    app: { vault, workspace, metadataCache: { getFileCache: () => ({}), getFirstLinkpathDest: n => vault.getMarkdownFiles().find(f => f.basename === n) || null }, plugins: { plugins: daily ? { 'periodic-notes': { settings: { daily } } } : {} }, internalPlugins: { getEnabledPluginById: () => (core ? { options: core } : null) }, loadLocalStorage: k => store[k], saveLocalStorage: (k, v) => { store[k] = v; } } });
  p.keepGone(); p.watchLinks();
  return { p, data, log, vault, workspace };
};
const TPLS = Object.fromEntries(['年間', '四半期', '月間', '週間', 'デイリーノート'].map(n => [`08_テンプレート/${n}.md`, TPL(n)]));
const YEAR = '01_計画/2027/2027.md', PLANNED = '```polaris-planner\nシート\n```\n' + EMPTY('- [[2027-Q1]]\n', '### 仕事\n\n- [ ] a\n'), same = async (files, opt, opens) => {
  const v = OLD({ ...TPLS, ...files }, opt), was = JSON.stringify([...v.data]);
  for (const x of opens) await v.p.grow(x);
  assert.equal(JSON.stringify([...v.data]), was); assert.deepEqual(v.log, []); return v;
};
test('前からの人：計画のノートがなければ、どのノートを開いても作らず、書かない', async () => {
  const W = '01_計画/2027/03_週/2027-W02.md';
  for (const year of [{}, { [YEAR]: '# 2027\n\n家計の合計' }, { '家計/2027.md': PLANNED }, { [YEAR]: '' }, { [YEAR]: EMPTY('- \n') }]) await same({ ...year, [W]: EMPTY('- \n'), '01_計画/2027/02_月/2027-01.md': PLANNED, 'Daily/2027-01-15.md': '' }, {}, ['', '2027', '2027-W02', '2027-01']);
  // 前の年だけが計画のノートなら、今年の分は作らない
  await same({ '01_計画/2025/2025.md': PLANNED, [YEAR]: '# 2027', [W]: PLANNED }, {}, ['', '2027', '2027-W02']);
  // 計画のノートがないVaultでは、開いているノートの保存もしない
  const v = OLD({ ...TPLS, [W]: PLANNED }); v.workspace.getLeavesOfType = () => [{ view: { file: v.vault.getFileByPath(W), save: () => v.log.push('保存') } }]; await v.p.grow('2027-W02'); assert.deepEqual(v.log, []);
});
test('計画の年の中でも、「シート」のブロックがないノートには書かない', async () => {
  const W = '01_計画/2027/03_週/2027-W02.md', v = OLD({ ...TPLS, [YEAR]: PLANNED, [W]: EMPTY('- \n') }); await v.p.grow('2027-W02'); assert.equal(v.data.get(W), EMPTY('- \n')); assert.ok(!v.log.some(x => x.includes(`書く ${W}`)));
});
test('前からの人：ほかの場所の空のノートは、動かさず、書かず、同じ名前をもう1枚作らない', async () => {
  const v = OLD({ ...TPLS, [YEAR]: PLANNED, 'Daily/2027-01-15.md': '', '家計/2027-Q2.md': '', '家計/2028.md': '' });
  for (const x of ['', '2027', '2027-W02', '2028']) await v.p.grow(x);
  for (const x of ['Daily/2027-01-15.md', '家計/2027-Q2.md', '家計/2028.md']) assert.equal(v.data.get(x), '', x);
  const names = [...v.data.keys()].map(x => x.split('/').pop()); assert.equal(new Set(names).size, names.length); assert.ok(names.includes('2027-01-14.md') && names.includes('2027-Q3.md'));
  assert.equal(said.filter(x => /ほかの場所/.test(x)).length, 1); assert.match(said.find(x => /ほかの場所/.test(x)), /Daily\/2027-01-15\.md/); assert.ok(!said.some(x => /作れません/.test(x)));
  assert.equal(await v.p.makeSheet('2027-Q2'), false); assert.equal(v.data.has('01_計画/2027/01_四半期/2027-Q2.md'), false); // ボタンでも2枚目は作らない
});
test('前からの人：自分で書いた見出しと頭の言葉は、開いても残る', async () => {
  const M = '01_計画/2027/02_月/2027-01.md', Q = '01_計画/2027/01_四半期/2027-Q1.md', block = '```polaris-planner\nシート\n```\n', own = EMPTY('- [[2027-W01]]\n\t- 売上：\n\n- [[2027-W02]]\n\t- 売上：\n', '### 教室\n\n- [ ] \n');
  const v = OLD({ ...TPLS, [YEAR]: PLANNED, [Q]: block + EMPTY('- [[2027-01]]\n\t- 仕事：b\n', '### 仕事\n\n- [ ] a\n'), [M]: block + own });
  for (const x of ['2027-01', '', '2027-01']) await v.p.grow(x);
  const t = v.data.get(M); assert.match(t, /## ターゲット\n\n### 教室\n\n- \[ \] \n\n### 仕事\n\n- \[ \] b\n/);
  assert.equal(t.split('## リバースプランニング')[1], own.split('## リバースプランニング')[1]);
});
test('前からの人：過ぎた週・月・四半期を開いても、作らず、書かない', async () => {
  const v = OLD({ ...TPLS, [YEAR]: PLANNED, '01_計画/2026/2026.md': PLANNED, '01_計画/2026/03_週/2026-W40.md': PLANNED.replace('- [[2027-Q1]]', '- '), '01_計画/2026/02_月/2026-10.md': PLANNED.replace('- [[2027-Q1]]', '- ').replace('- [ ] a', '- [ ] '), '01_計画/2026/01_四半期/2026-Q4.md': PLANNED.replace('- [[2027-Q1]]', '- [[2026-10]]\n\t- 仕事：x') });
  await v.p.grow(); const was = JSON.stringify([...v.data]), n = v.log.length; assert.ok(n);
  for (const x of ['2026-W40', '2026-10', '2026-Q4', '2026']) await v.p.grow(x);
  assert.equal(JSON.stringify([...v.data]), was); assert.equal(v.log.length, n);
});
test('前からの人：デイリーノートの場所がちがえば、日を作らずに1回だけ知らせる', async () => {
  const days = v => [...v.data.keys()].filter(x => /\d-\d\d-\d\d\.md$/.test(x)).length, ours = { folder: '01_計画', format: 'YYYY/[04_日]/YYYY-MM-DD' };
  for (const [opt, n] of [[{}, 7], [{ core: ours }, 7], [{ daily: { ...ours, enabled: true }, core: {} }, 7], [{ core: {} }, 0], [{ core: { folder: 'Daily' } }, 0], [{ daily: { folder: 'Daily', format: '', enabled: true }, core: ours }, 0], [{ daily: { folder: 'Daily', enabled: false } }, 7]]) {
    const v = OLD({ ...TPLS, [YEAR]: PLANNED }, opt); await v.p.grow(); await v.p.grow();
    assert.equal(days(v), n, JSON.stringify(opt)); assert.equal(v.data.has('01_計画/2027/03_週/2027-W02.md'), true); assert.equal(said.filter(x => /日のノートが .* になります/.test(x)).length, n ? 0 : 1);
    if (!n) { await v.p.openDaily(); assert.equal(days(v), 1); assert.match(v.data.get(v.p.dailyPath()), /## 頭の中を書き出す/); assert.ok(!v.p.dailyPath().startsWith('01_計画/')); } // ホームから開いたときは、Obsidianの設定の場所に1枚だけ作る
  }
  const v = OLD({ ...TPLS, 'Daily/2027-01-15.md': '日記' }, { core: { folder: 'Daily' } }); await v.p.openDaily(); assert.deepEqual(v.log, ['開く Daily/2027-01-15.md']); // もうある今日のノートを開く
});
test('消したノートと名前を変えたノートは、自動では作り直さない。「作る」とリンクで戻せる', async () => {
  const v = OLD({ ...TPLS, [YEAR]: PLANNED }), W = '01_計画/2027/03_週/2027-W02.md', d = x => `01_計画/2027/04_日/2027-01-${x}.md`; await v.p.grow();
  v.vault.remove(W); v.vault.remove(d(16)); v.vault.move(d(17), '日記/休み.md'); await v.p.grow(); await v.p.grow('2027'); for (const x of [W, d(16), d(17)]) assert.equal(v.data.has(x), false, x);
  assert.equal(await v.p.makeSheet('2027-W02'), true); await v.p.grow('2027-W02'); for (const x of [W, d(16), d(17)]) assert.equal(v.data.has(x), true, x);
});
test('まだない期間のリンクは、計画のノートの中から押したときだけ、ひな形から正しい場所に作る', async () => {
  const v = OLD({ ...TPLS, [YEAR]: PLANNED, '01_計画/2027/01_四半期/2027-Q1.md': '# メモ', '日記/a.md': '[[2027-05]]' }), M = '01_計画/2027/02_月/2027-05.md', open = v.workspace.openLinkText;
  for (const from of ['日記/a.md', '', undefined, '01_計画/2027/01_四半期/2027-Q1.md']) await open('2027-05', from); assert.equal(v.data.has(M), false);
  await open('メモ', YEAR); await open('2027-05#ターゲット', YEAR); assert.ok(v.data.get(M).includes('### 仕事')); assert.equal(v.log.at(-1), 'Obsidianへ 2027-05#ターゲット'); assert.equal(v.log.filter(x => x.startsWith('作る')).length, 1);
  v.p.settings.autoMake = false; await open('2027-06', YEAR); assert.equal(v.data.has(M.replace('05', '06')), true); // 「ノートを先に作る」がオフでも、押した1枚は作る
  v.p.settings.autoMake = true; const create = v.vault.create, n = v.log.length; v.vault.create = async () => { throw Error('x'); }; await open('2027-Q3', YEAR); v.vault.create = create; assert.equal(v.log.length, n); assert.match(said.at(-1), /2027-Q3/); // 作れないときは、空のノートも作らせない
  v.p.app.internalPlugins.getEnabledPluginById = () => null; v.p._loaded = false; await open('2027-08', YEAR); assert.equal(v.data.has(M.replace('05', '08')), false); v.p._loaded = true; // 切ったあと
  v.p.undo(); await v.workspace.openLinkText('2027-07', YEAR); assert.equal(v.data.has(M.replace('05', '07')), false);
});

test('直すところがなければ、改行の混ざりも変えない', () => {
  const t = '## ターゲット\r\n\n## リバースプランニング\r\n\n- [[2027-Q4]]\n\t- 仕事：書いてある\r\n';
  assert.equal(c.fillSteps(t, '2027'), t);
});

test('前の漢字（具像）で書いたシートも読める', () => {
  const x = c.parseSheet('## ターゲット\nx\n## 重要度チェック\n## 具像イメージング\n朝の駅\n## リバースプランニング\n');
  assert.equal(x.具象イメージング.text, '朝の駅'); assert.deepEqual(x.missing, []);
});

/* ---- 人のノートを書き換えない ---- */
// デイリーノートとタスクを置いて、チェックをそろえる処理を動かす。real は本物の今日
const DAY_OF = d => `01_計画/2027/04_日/${d}.md`, MEMO = '03_タスク/メモ.md', LINE = (x, n = 'メモ') => `## 今日の予定\n\n- [${x}] 10:00 - 11:00 [[${n}]]\n`;
const SYNC = (files, date = '') => {
  const v = OLD(files), { p, data, log, workspace } = v; p.settings.date = date; p.rows = []; workspace.trigger = () => {};
  p.app.fileManager = { processFrontMatter: async (f, fn) => {
    if (data.get(f.path)[0] === '\uFEFF') { const fm = {}; fn(fm); log.push('枠が2つ'); return void data.set(f.path, `---\n${Object.entries(fm).map(([k, y]) => `${k}: ${y}`).join('\n')}\n---\n${data.get(f.path)}`); } // 本物と同じまちがい
    const m = data.get(f.path).match(/^---\n([\s\S]*?)\n---([\s\S]*)$/), fm = Object.fromEntries(m[1].split('\n').map(x => x.split(/:\s*/))); fn(fm);
    log.push(`書く ${f.path}`); data.set(f.path, `---\n${Object.entries(fm).map(([k, y]) => `${k}: ${y}`).join('\n')}\n---${m[2]}`);
  } };
  return v;
};
test('タスクのフォルダーにあっても、タスクではないノートには完了と書かない', async () => {
  for (const own of ['作った日: 2027-01-10', '前の状態: 進行中\n自動で入れた量: 3', '状態: ', '状態: これから\ntags: archived']) {
    const memo = `---\n${own}\n---\n本文`, v = SYNC({ [DAY_OF(D)]: LINE('x'), [MEMO]: memo }); await v.p.sync(DAY_OF(D)); await v.p.sync(DAY_OF(D));
    assert.equal(v.data.get(MEMO), memo, own); assert.equal(v.data.get(DAY_OF(D)), LINE('x'), own); assert.deepEqual(v.log, [], own);
  }
  const back = SYNC({ [DAY_OF('2027-01-14')]: LINE('x'), [DAY_OF(D)]: '', [MEMO]: '---\n作った日: 2027-01-10\n---\n' }); back.p.remember('2027-01-14', MEMO, false); await back.p.sync(DAY_OF('2027-01-14')); assert.deepEqual(back.log, []);
});
test('ふつうのタスクは、チェックを付けると完了になり、外すと戻る。タスクを完了にすると、行にもチェックが付く', async () => {
  const v = SYNC({ [DAY_OF(D)]: LINE(' '), [MEMO]: '---\n状態: 進行中\n---\n本文' }), put = async (path, a, b) => { v.data.set(path, v.data.get(path).replace(a, b)); await v.p.sync(DAY_OF(D)); };
  await v.p.sync(DAY_OF(D)); assert.deepEqual(v.log, []);
  await put(DAY_OF(D), '[ ]', '[x]'); assert.match(v.data.get(MEMO), /状態: 完了\n[\s\S]*完了日: 2027-01-15\n[\s\S]*本文/);
  await put(DAY_OF(D), '[x]', '[ ]'); assert.match(v.data.get(MEMO), /^---\n状態: 進行中\n---\n本文$/);
  await put(MEMO, '進行中', '完了'); assert.equal(v.data.get(DAY_OF(D)), LINE('x'));
});
test('前の日のノートにあとから付けたチェックは、これまでどおりタスクに写す', async () => {
  const v = SYNC({ [DAY_OF('2027-01-14')]: LINE('x'), [DAY_OF(D)]: '', [MEMO]: '---\n状態: これから\n---\n' }); v.p.remember('2027-01-14', MEMO, false); await v.p.sync(DAY_OF('2027-01-14'));
  assert.match(v.data.get(MEMO), /状態: 完了\n完了日: 2027-01-14/);
});
test('「表示する日付」が過ぎた日なら、その日のチェックも今のタスクも変えない。ボタンでも変えない', async () => {
  const old = '2027-01-10';
  for (const [x, state] of [['x', '状態: これから'], [' ', '状態: 完了\n完了日: 2027-01-14']]) {
    const v = SYNC({ [DAY_OF(old)]: LINE(x), [DAY_OF(D)]: LINE(x), [MEMO]: `---\n${state}\n---\n` }, old), was = JSON.stringify([...v.data]);
    v.p.remember(old, MEMO, x !== 'x'); v.p.remember(D, MEMO, x !== 'x');
    await v.p.sync(DAY_OF(old)); await v.p.sync(DAY_OF(D)); assert.equal(v.p.rows.length, 1); // 予定は読んで見せる
    const task = { file: v.vault.getFileByPath(MEMO) }; await v.p.finish(task, x === 'x'); await v.p.finish({ file: v.vault.getFileByPath(DAY_OF(old)), plain: MEMO }, x !== 'x');
    assert.equal(JSON.stringify([...v.data]), was); assert.deepEqual(v.log, []); assert.match(said.at(-1), /表示する日付/);
    v.p.settings.date = ''; await v.p.sync(DAY_OF(D)); assert.equal(v.log.length, 1); // 空に戻すと、今日の分をそろえる
  }
});
test('「表示する日付」が今日か先の日なら、これまでどおりそろえる', async () => {
  for (const d of [D, '2027-02-01']) {
    const v = SYNC({ [DAY_OF(d)]: LINE('x'), [MEMO]: '---\n状態: これから\n---\n' }, d); await v.p.sync(DAY_OF(d)); assert.match(v.data.get(MEMO), new RegExp(`状態: 完了\n完了日: ${d}`));
    await v.p.finish({ file: v.vault.getFileByPath(MEMO) }, false); assert.match(v.data.get(MEMO), /状態: これから/);
  }
});
test('印だけの行と、日付だけの行は、人が書いたものとして残す', () => {
  for (const x of ['- [仮]', '- [x]', '- [X]', '- [?]', '* [仮]', '1. [仮]', '- [仮] ']) {
    const s = EMPTY(`${x}\n`); assert.equal(c.fillSteps(s, '2027-Q1'), s, x);
    const t = EMPTY('- \n', `### 仕事\n\n${x}\n`); assert.equal(c.noTargets(t), false, x); assert.equal(c.inherit(t, ['教室']), t, x);
    assert.ok(c.addGoals(t, [{ group: '仕事', text: 'a' }]).includes(`${x.trimEnd()}`), x); assert.match(c.addGoals(t, [{ group: '仕事', text: 'a' }]), /\n- \[ \] a\n/, x);
  }
  for (const x of ['- 1月15日（金）：', '- 1月15日:', '- 2027-01-15', '1月15日']) { const s = EMPTY(`${x}\n`); assert.equal(c.fillSteps(s, '2027-W02'), s, x); }
  assert.deepEqual(c.parseSheet(EMPTY('- \n', '- [仮]\n- [/] 進めている\n- [x] 済んだ\n- [ ] \n- [x] \n')).groups[0].items, [{ text: '[仮]', done: false }, { text: '進めている', done: false }, { text: '済んだ', done: true }]);
  for (const x of ['', '-', '- ', '- [ ]', '- [ ] ', '* [ ]', '1. ']) { assert.notEqual(c.fillSteps(EMPTY(`${x}\n`), '2027-Q1'), EMPTY(`${x}\n`), `空：${x}`); assert.equal(c.noTargets(EMPTY('- \n', `${x}\n`)), true, `空：${x}`); }
});
test('先頭にBOM（見えない印）があるノートでも、プロパティの枠を増やさず、BOMと本文を残す', async () => {
  const B = '\uFEFF', memo = `${B}---\n状態: 進行中\n場所: 机\n---\n本文\n`, v = SYNC({ [DAY_OF(D)]: B + LINE(' '), [MEMO]: memo }), set = async (path, a, b) => { v.data.set(path, v.data.get(path).replace(a, b)); await v.p.sync(DAY_OF(D)); };
  await v.p.sync(DAY_OF(D)); assert.equal(v.p.rows.length, 1); assert.deepEqual(v.log, []);
  await set(DAY_OF(D), '[ ]', '[x]'); assert.equal(v.data.get(MEMO), `${B}---\n状態: 完了\n場所: 机\n前の状態: 進行中\n完了日: 2027-01-15\n---\n本文\n`);
  await set(DAY_OF(D), '[x]', '[ ]'); assert.equal(v.data.get(MEMO), memo);
  // 1行目が見出しのデイリーノートでも、タスクの完了が行に写り、次にそろえても戻らない
  await v.p.finish({ file: v.vault.getFileByPath(MEMO) }, true); await v.p.sync(DAY_OF(D)); await v.p.sync(DAY_OF(D)); assert.equal(v.data.get(DAY_OF(D)), B + LINE('x')); assert.match(v.data.get(MEMO), /状態: 完了/);
  const none = OLD({ 'a.md': B + '本文\n' }); await none.p.props(none.vault.getFileByPath('a.md'), fm => { fm.選んだ案 = 1; }); assert.equal(none.data.get('a.md'), B + '---\n選んだ案: 1\n---\n本文\n');
  await none.p.props(none.vault.getFileByPath('a.md'), fm => { delete fm.選んだ案; }); assert.equal(none.data.get('a.md'), B + '本文\n');
});
test('1行目が見出しで、BOMがあるシートにも、リンクと短期目標が入る', async () => {
  const B = '\uFEFF', v = OLD({ 'a.md': B + EMPTY('- \n') }), f = v.vault.getFileByPath('a.md');
  await v.p.edit(f, t => c.addGoals(t, [{ group: '', text: 'x' }])); assert.equal(v.data.get('a.md'), B + c.addGoals(EMPTY('- \n'), [{ group: '', text: 'x' }])); assert.match(v.data.get('a.md'), /- \[ \] x/);
});
test('設定のファイルにBOMがあっても、設定を読む。読めなければ初めの値を使い、保存の前に元のファイルを残す', async () => {
  const make = (text, data, had = false) => { const log = []; return Object.assign(Object.create(PolarisPlanner.prototype), { log, settings: {}, queue: () => {}, manifest: { dir: 'd' }, loadData: async () => data, saveData: async () => log.push('保存'), app: { vault: { adapter: { exists: async p => (p.endsWith('/data.json') ? text !== null : had), read: async () => text, copy: async (a, b) => { if (had === 'だめ') throw Error('x'); log.push(`写す ${a} ${b}`); } } } } }); };
  const get = async (...a) => { const p = make(...a), d = await p.savedSettings(); p.settings.date = ''; p.dailyPath = () => ''; await p.saveSettings(); await p.saveSettings(); return [d, p.log]; };
  assert.deepEqual(await get('\uFEFF{"count":5}', undefined), [{ count: 5 }, ['保存', '保存']]); assert.deepEqual((await get('{"count":5}', { count: 7 }))[0], { count: 7 }); assert.deepEqual(await get(null, null), [{}, ['保存', '保存']]);
  const p0 = fakeMoment().format('HHmmss'); said.length = 0; assert.deepEqual(await get('{こわれた', undefined), [{}, ['写す d/data.json d/data-読めなかった設定-20270115-HHmmss.json'.replace('HHmmss', p0), '保存', '保存']]); assert.equal(said.length, 1);
  const p = make('{こわれた', undefined); p.app.vault.adapter.copy = async () => { throw Error('x'); }; p.dailyPath = () => ''; await p.savedSettings(); await p.saveSettings(); assert.deepEqual(p.log, []); // 残せなければ、上書きしない
});
test('「表示する日付」が過ぎた日なら、ホームを開いてもノートを作らず、シートに書かない。空に戻すと作る', async () => {
  const W = '01_計画/2027/03_週/2027-W01.md', files = { ...TPLS, [YEAR]: PLANNED, [W]: '```polaris-planner\nシート\n```\n' + EMPTY('- \n') }, v = OLD(files), was = JSON.stringify([...v.data]);
  v.p.settings.date = '2027-01-05'; for (const x of ['', '2027', '2027-W01']) await v.p.grow(x); assert.equal(JSON.stringify([...v.data]), was); assert.deepEqual(v.log, []);
  v.p.settings.date = ''; await v.p.grow(''); assert.ok(v.log.some(x => /2027-01-15/.test(x)));
});
test('BOMがあるノートでも、写す、文字だけの仕事の完了、リンクを入れる処理が、1行目から読む', async () => {
  const B = '\uFEFF', W = '01_計画/2027/03_週/2027-W02.md', sheet = EMPTY('- \n', '### 仕事\n\n- [ ] 前から\n') + '\n```polaris-planner\nシート\n```\n';
  const a = OLD({ [W]: B + sheet }); await a.p.copyGoals(a.vault.getFileByPath(W), [{ group: '仕事', text: '足す' }, { group: '仕事', text: '前から' }]);
  assert.equal(a.data.get(W), B + sheet.replace('- [ ] 前から\n', '- [ ] 前から\n- [ ] 足す\n'));
  const day = DAY_OF(D), b = SYNC({ [day]: `${B}## 今日の予定\n\n- [ ] 10:00 - 11:00 片づける\n` }); await b.p.finish({ file: b.vault.getFileByPath(day), plain: b.p.keyOf({ text: '片づける' }, day) }, true); assert.match(b.data.get(day), /^\uFEFF## 今日の予定\n\n- \[x\] 10:00/);
  const g = OLD({ ...TPLS, [YEAR]: PLANNED, [W]: B + '## リバースプランニング\n\n- \n\n## ターゲット\n\n- [ ] a\n\n## 重要度チェック\n\n## 具象イメージング\n\n```polaris-planner\nシート\n```\n' }); await g.p.grow('2027-W02'); assert.match(g.data.get(W), /^\uFEFF## リバースプランニング\n\n- \[\[2027-01-17/);
  const src = require('node:fs').readFileSync(process.env.MAIN || require.resolve('../src/main.js'), 'utf8'); assert.equal(src.match(/vault\.process\(/g).length, 1); // 書き換えは、BOMを見る edit だけを通す（質問の下書きも）
  const e = SYNC({ [day]: B + LINE(' '), [MEMO]: '---\n状態: これから\n---\n' }); await e.p.sync(day); e.data.set(MEMO, '---\n状態: 完了\n---\n'); await e.p.sync(day); assert.equal(e.p.rows.length, 1); assert.equal(e.data.get(day), B + LINE('x')); // そろえた直後も、予定が消えない
});

/* ---- 0.1.1 ---- */
test('日のノートの頭の週へのリンク：「今日」のブロックがあって1年のノートがなければ、空のノートを作らず知らせ、あればひな形から作る。日のノートは場所と名前で見分け、ほかの場所の日記には手を出さない', async () => {
  const open = async (year, link, body = '[[2026-W52]]\n\n```polaris-planner\n今日\n```\n', from = '01_計画/2026/04_日/2026-12-26.md') => {
    const v = OLD({ ...TPLS, ...(year ? { [`01_計画/${year}/${year}.md`]: PLANNED } : {}), [from]: body }); await v.workspace.openLinkText(link, from); return v;
  };
  for (const [year, link] of [['2027', '2026-W52'], ['2027', '2026-W53'], ['', '2026-W52'], ['2027', '2026-12'], ['2027', '2026']]) {
    const v = await open(year, link); assert.deepEqual(v.log, [], link); assert.deepEqual(said, [`1年のノート「2026」がないので、「${link}」は作りませんでした。今日の仕事は、このノートにそのまま書けます`]);
  }
  const made = await open('2026', '2026-W52'); assert.deepEqual(made.log, ['作る 01_計画/2026/03_週/2026-W52.md', 'Obsidianへ 2026-W52']); assert.deepEqual(said, []);
  // CRLFのノートでも同じ
  assert.deepEqual((await open('2027', '2026-W52', '[[2026-W52]]\r\n\r\n```polaris-planner\r\n今日\r\n```\r\n')).log, []);
  // 日のノートが読めなければ、空のノートを作らせない
  const bad = OLD({ ...TPLS, [`01_計画/2027/2027.md`]: PLANNED, '01_計画/2026/04_日/2026-12-26.md': 'x' }), read = bad.vault.cachedRead; bad.vault.cachedRead = async f => { if (/2026/.test(f.path)) throw Error('読めない'); return read(f); }; await bad.workspace.openLinkText('2026-W52', '01_計画/2026/04_日/2026-12-26.md'); assert.deepEqual(bad.log, []);
  // コードブロックがなければ、1年のノートがないときはObsidianに任せる。あれば同じに作る。「ノートを先に作る」がオフの人も、前の版と同じにObsidianに任せる
  const off = OLD({ ...TPLS, '01_計画/2026/04_日/2026-12-26.md': '```polaris-planner\n今日\n```\n' }); off.p.settings.autoMake = false; off.p.saved = { autoMake: false }; await off.workspace.openLinkText('2026-W52', '01_計画/2026/04_日/2026-12-26.md'); assert.deepEqual(off.log, ['Obsidianへ 2026-W52']); assert.deepEqual(said, []);
  // 日付へのリンクは、その日のノートを作る
  for (const body of ['[[2026-W52]]\n', '```polaris-planner\n実践設定\n```\n']) { assert.deepEqual((await open('2027', '2026-W52', body)).log, ['Obsidianへ 2026-W52']); assert.deepEqual((await open('2026', '2026-W52', body)).log, made.log); }
  assert.deepEqual((await open('2027', '2026-12-27')).log, ['作る 01_計画/2026/04_日/2026-12-27.md', 'Obsidianへ 2026-12-27']);
  // ほかの場所の日記は、これまでどおりObsidianに任せる
  for (const [link, ...rest] of [['2026-W52', undefined, 'Daily/2026-12-26.md'], ['2026-W52', undefined, '01_計画/メモ.md'], ['2026-W52', undefined, '01_計画/自分の日記/2026-12-26.md'], ['買い物']]) assert.deepEqual((await open('2027', link, ...rest)).log, [`Obsidianへ ${link}`], String([link, ...rest]));
});
test('ホームから移る先は、初めから元の表示で開く。ホームを編集で見ているときと、ほかのノートからは、これまでどおり', async () => {
  const { p, vault } = OLD({ 'ホーム.md': '', [MEMO]: 'x' }), f = vault.getFileByPath(MEMO), leaf = { openFile: (file, state) => [file.path, state] }; p.modes = new WeakMap();
  assert.deepEqual(p.openIn(leaf, f), [MEMO, undefined]); // 新しいタブ
  p.modes.set(leaf, { path: 'ホーム.md', mode: 'preview', back: 'source' }); assert.deepEqual(p.openIn(leaf, f), [MEMO, { state: { mode: 'source' } }]);
  assert.deepEqual(p.openIn(leaf, vault.getFileByPath('ホーム.md')), ['ホーム.md', undefined]);
  p.modes.set(leaf, { path: 'ホーム.md', mode: 'preview', back: 'preview' }); assert.deepEqual(p.openIn(leaf, f)[1], { state: { mode: 'preview' } }); // ふだんから閲覧で見る人
  p.modes.set(leaf, { path: 'ホーム.md', mode: 'source', back: 'preview' }); assert.equal(p.openIn(leaf, f)[1], undefined);
  p.modes.set(leaf, { path: MEMO, mode: 'preview', back: 'source' }); assert.equal(p.openIn(leaf, f)[1], undefined);
  assert.equal(p.hasCard(), false); p.app.plugins.plugins.tasknotes = { settings: {} }; assert.equal(p.hasCard(), true); p.app.plugins.plugins.tasknotes.settings.showTaskCardInNote = false; assert.equal(p.hasCard(), false);
});
test('TaskNotesの「タスクノートに変換」の印が、行をこわす設定のときだけ知らせる', () => {
  const { p } = OLD({}), on = o => { p.app.plugins.plugins.tasknotes = { settings: { enableInstantTaskConvert: true, preserveCheckboxOnConvert: true, inlineTaskConvertFolder: '', tasksFolder: '03_タスク', ...o } }; return p.converts(); };
  assert.equal(p.converts(), false); // TaskNotesがない
  assert.equal(on({ inlineTaskConvertFolder: '{{currentNotePath}}', preserveCheckboxOnConvert: false }), true); // TaskNotesの初めの設定
  assert.equal(on({ inlineTaskConvertFolder: '{{currentNotePath}}' }), true); assert.equal(on({ preserveCheckboxOnConvert: false }), true); assert.equal(on({ tasksFolder: 'TaskNotes' }), true);
  assert.equal(on({}), false); assert.equal(on({ inlineTaskConvertFolder: '03_タスク/' }), false); assert.equal(on({ enableInstantTaskConvert: false, inlineTaskConvertFolder: '{{currentNotePath}}' }), false);
});
test('繰り返しの仕事は、予定日が先に進んでいたら、丸を押すよう案内しない', () => {
  assert.match(c.repeatHint({ 予定日: '2027-01-18' }, D, true), /次は1月18日（月）です/); assert.ok(!/丸/.test(c.repeatHint({ 予定日: '2027-01-18' }, D, true)));
  for (const d of [D, '2027-01-11', undefined, '来週']) { assert.match(c.repeatHint({ 予定日: d }, D, true), /開いて、名前の左の丸/); assert.match(c.repeatHint({ 予定日: d }, D, false), /タスクビューを開く/); }
});

/* ---- 0.1.2：前から書いてある予定 ---- */
const T = (text, h = 'Today', d = '2026-12-28') => c.readAgenda(text, h, d), brief = rows => rows.map(r => [r.clock, r.text, r.done, r.box]);
test('Day Plannerの時刻の形を読む。終わりのない時刻、am/pm、点、タグが前、文の中', () => {
  const s = x => { const r = c.readSlot(x); return r && [r.start, r.minutes, r.rest]; };
  assert.deepEqual(s('10:00 - 10:30 Wake up'), [600, 30, 'Wake up']); assert.deepEqual(s('7:00 Wake'), [420, null, 'Wake']); assert.deepEqual(s('9.30 - 10.15 Read'), [570, 45, 'Read']);
  assert.deepEqual(s('9:00 am - 1:30 pm Work'), [540, 270, 'Work']); assert.deepEqual(s('12:00 pm Lunch'), [720, null, 'Lunch']); assert.deepEqual(s('12:15 am Sleep'), [15, null, 'Sleep']); assert.deepEqual(s('930am Standup'), [570, null, 'Standup']); assert.deepEqual(s('9am - 10am Call'), [540, 60, 'Call']);
  assert.deepEqual(s('9:00〜10:00 会議'), [540, 60, '会議']); assert.deepEqual(s('9:00から10:00まで 会議'), [540, 60, '会議']); assert.deepEqual(s('9：00 会議'), [540, null, '会議']); assert.deepEqual(s('23:30 - 0:30 夜勤'), [1410, 60, '夜勤']);
  assert.deepEqual(s('#task 08:00 - 10:00 Write'), [480, 120, '#task Write']); assert.deepEqual(s('**9:00** 会議'), [540, null, '会議']); assert.deepEqual(s('⏰ 9:00 会議'), [540, null, '⏰ 会議']); assert.deepEqual(s('Meeting 10:00 - 11:00'), [600, 60, 'Meeting 10:00 - 11:00']);
  for (const x of ['3本目の動画', '特典を 16:59 までに使う', '0.35.1 を出す', '12/25 16:59 に締め切り', '比率を [16:9](https://a.b/?t=10:00) にする', '1:234', '9 amazing things']) assert.equal(s(x), null, x);
  assert.equal(c.readSlot('9:00 am - 1:30 pm Work').clock, '9:00 am – 1:30 pm'); assert.equal(c.readSlot('07:00-08:00 a').clock, '7:00 – 8:00');
});
test('チェックのない時刻の行、入れ子、やめた印、番号の行、引用の中を読む', () => {
  const rows = T('# Day planner\n- 9:00 Standup\n- [ ] 10:00 - 12:00 Deep work\n\t- [ ] outline\n\t- [x] 11:00 - 11:30 review\n\t- memo\n\t- 14:00 の筋トレは明日に移した\n- [-] 13:00 cancelled\n- [>] 14:00 moved\n1. [ ] 15:00 numbered\n> - [ ] 16:00 quoted\n- [/] 17:00 half\n- [ ] \n- note only\n', 'Day planner');
  assert.deepEqual(brief(rows), [['9:00', 'Standup', false, false], ['10:00 – 12:00', 'Deep work', false, true], ['11:00 – 11:30', 'review', true, true], ['15:00', 'numbered', false, true], ['16:00', 'quoted', false, true], ['17:00', 'half', false, false]]);
  assert.deepEqual(rows[1].kids.map(k => k.text), ['outline']);
  assert.deepEqual(brief(T('## Today\n- [x] 9:00 上\n\t- [ ] 残り\n\t- [x] 済み\n')), [['9:00', '上', true, true], ['', '残り', false, true]]); // 上が終わっていても、残りは出す
});
test('今日ではない行を分ける', () => {
  const far = text => T(text).map(r => [r.text, r.later]);
  assert.deepEqual(far('#### Today\n- [ ] a\n\n先の予定\n- [ ] b\n\n昨日からの引き継ぎ（時間はまだ）\n- [ ] c\n\n明日に回したもの\n- [ ] d\n---\n- [ ] e\n##### 明日\n- [ ] f\n\n今日のこと\n- [ ] g\n##### 午後\n- [ ] h\n'), [['a', false], ['b', true], ['c', false], ['d', true], ['e', false], ['f', true], ['g', true], ['h', false]]);
  const o = (x, d = '2026-12-28') => c.otherDay(x, d);
  for (const x of ['12/30 レンタカーで行く', '12/29 13:00 美容室', '12/29（火）10:00 会う', '1/5 仕事始め', '2027-01-05 仕事始め', '12月30日 帰る', '12/29〜12/31 帰省', '明日 13:00 美容室', '#Work 12/30 会議', '書く ⏳ 2026-12-30']) assert.equal(o(x), true, x);
  for (const x of ['12/30 のレンタカーを予約する', '12/30 までに出す', '12/26 に出した動画を見る', '12/28 会議', '12/27 残り', '明日の準備をする', '1.5 時間歩く', '書く ⏳ 2026-12-28', '書く 📅 2026-12-30']) assert.equal(o(x), false, x);
  for (const x of ['今日の準備', '明日の準備', '今日進めること', '時間を決めていないこと']) assert.equal(T(`## Today\n\n${x}\n- [ ] a\n`)[0].later, false, x);
});
test('同じ文の行が2つあっても、押した行だけを変える。ノートが変わって決められなければ触らない', () => {
  const t = '## Today\r\n- [ ] 休憩 #a\r\n- [ ] 9:00 会議\r\n- [ ] 休憩 #a\r\n', [one, , two] = T(t);
  const done = c.tickRow(t, two, true); assert.equal(done, '## Today\r\n- [ ] 休憩 #a\r\n- [ ] 9:00 会議\r\n- [x] 休憩 #a\r\n'); assert.equal(c.tickRow(done, two, false), t);
  assert.equal(c.tickRow('足した行\n' + t, one, true), '足した行\n' + t.replace('- [ ] 休憩', '- [x] 休憩')); // 上に行が足されても、同じ行を変える
  assert.equal(c.tickRow(t + '- [ ] 休憩 #a\r\n', two, true), null); assert.equal(c.tickRow(t.replace('9:00 会議', '9:00 打ち合わせ'), T(t)[1], true), null);
  assert.equal(c.tickRow(done, two, true), done); // もう終わっていれば、そのまま
  const q = '> - [ ] 16:00 x\n1. [ ] y\n', r = T('# Today\n' + q); assert.equal(c.tickRow('# Today\n' + q, r[0], true), '# Today\n> - [x] 16:00 x\n1. [ ] y\n'); assert.equal(c.tickRow('# Today\n' + q, r[1], true), '# Today\n> - [ ] 16:00 x\n1. [x] y\n');
});
test('予定の見出しを探す。少し違う書き方、Day Plannerの見出し、選ぶ候補', () => {
  const pick = (t, w) => c.pickHeading(t, w, D);
  assert.equal(pick('## 📌 Today（リモート）\n- [ ] a', ['Today']), '📌 Today（リモート）'); assert.equal(pick('## Today\n- [ ] a\n## Today（休日）\n- [ ] b', ['Today']), 'Today');
  assert.equal(pick('## 今日の予定\n- [ ] \n# Schedule\n- 9:00 a', ['今日の予定', 'Schedule']), 'Schedule'); assert.equal(pick('## 今日の予定\n- [ ] \n', ['Day planner', '今日の予定']), '今日の予定'); assert.equal(pick('a\n', ['Day planner']), '');
  assert.equal(pick('- [ ] 9:00 a\n', ['Day planner', '*']), '*');
  const t = '---\na: 1\n---\n- [ ] 6:00 start\n# My day\n## Morning\n- [ ] 9:00 a\n- 10:00 b\n## 買い物\n- [ ] 牛乳\n## Tomorrow\n- [ ] 9:00 c\n```\n- [ ] 9:00 code\n```\n';
  assert.deepEqual(c.offers(t, D).map(x => [x.name, x.timed, x.count]), [['Morning', 2, 2], ['My day', 2, 3], ['*', 1, 1], ['買い物', 0, 1]]);
});
test('いちばん上に出す1つを、今の時刻で選ぶ', () => {
  const items = T('## Today\n- [x] 6:00 - 7:00 朝\n- [ ] 7:00 - 13:00 仕上げ\n- [ ] 13:00 - 18:00 撮影\n- 15:00 電話\n- [ ] 19:00 就寝\n- [ ] 予約\n'), at = (h, m = 0) => { const x = c.arrange(items, h * 60 + m); return [x.kind, x.top?.text, x.next.map(y => y.text), x.free.length, x.missed.map(y => y.text), x.gone.length]; };
  assert.deepEqual(at(6, 30), ['つぎ', '仕上げ', ['撮影', '電話', '就寝'], 1, [], 1]); assert.deepEqual(at(12, 59), ['いま', '仕上げ', ['撮影', '電話', '就寝'], 1, [], 1]); assert.deepEqual(at(13), ['いま', '撮影', ['電話', '就寝'], 1, ['仕上げ'], 1]);
  assert.deepEqual(at(18, 30), ['いま', '電話', ['就寝'], 1, ['仕上げ', '撮影'], 1]); assert.deepEqual(at(19), ['いま', '就寝', [], 1, ['仕上げ', '撮影'], 2]);
  assert.equal(c.arrange(T('## Today\n- [ ] 9:00 - 10:00 a\n- [ ] 予約\n'), 720).kind, '時間が過ぎた予定'); assert.equal(c.arrange(T('## Today\n- [ ] 予約\n'), 720).kind, '時間なし'); assert.equal(c.arrange([], 720).top, null);
});
test('残りの時間と、始まるまでの時間', () => {
  const [a, b, x] = T('## Today\n- [ ] 7:00 - 13:00 a\n- [ ] 14:00 b\n- [ ] c\n'); assert.equal(c.remain(a, 'いま', 630), 'あと2時間30分'); assert.equal(c.remain(a, 'いま', 779), 'あと1分'); assert.equal(c.remain(b, 'つぎ', 810), '30分後'); assert.equal(c.remain(b, 'いま', 850), ''); assert.equal(c.remain(x, '時間なし', 1), ''); assert.equal(c.remain(null, '', 1), '');
});
test('長い行は、意味の切れ目で短くする。書いてある文は変えない', () => {
  const s = c.shorten;
  assert.equal(s('スタバで4本目の動画の仕上げ（構成の続き、タイトル、画像、デモ）。13時までに撮影できる状態にする #Business'), 'スタバで4本目の動画の仕上げ');
  assert.equal(s('TikTok に、ショートの1本目（トークンが1.49倍）をスマホから出す。2日に1本くらい（[決定](a/b.md)） #Business'), 'TikTok に、ショートの1本目をスマホから出す');
  assert.equal(s('「長い題。二つめの文も入った題」を出す準備をして、確かめてから公開する'), '「長い題。二つめの文も入った題」を出す準備をして、確かめてから公開する');
  assert.equal(s('AeroBike #Training → [[20_Areas/health/index|健康管理]]'), 'AeroBike'); assert.equal(s('Building business #Business：Jay の動画'), 'Building business：Jay の動画'); assert.equal(s('（全部がかっこの中に入っている、とても長い一行の予定です）'), '（全部がかっこの中に入っている、とても長い一行の予定です）');
  assert.equal(s('Write 🔼 🔁 every day ⏳ 2026-12-28 📅 2026-12-30'), 'Write'); assert.deepEqual(c.tagsOf('- [ ] a #Work #仕事/会議 [x](b#c) #123'), ['Work', '仕事/会議']);
});
test('書いてあるだけの予定の完了は、その1行だけを変え、元に戻すと同じになる。過ぎた日を見ているあいだと、行が分からないときは変えない', async () => {
  const day = DAY_OF(D), t = '---\ndate: x\n---\n## 今日の予定\n\n- [ ] 9:00 - 10:00 休憩\n- [ ] 休憩\n- 11:00 電話\n- [ ] 休憩\n', v = SYNC({ [day]: t }); v.p.queue = () => {}; await v.p.sync(day);
  assert.equal(v.data.get(day), t); assert.deepEqual(v.p.agenda.map(r => [r.text, r.key]), [['休憩', ''], ['休憩', ''], ['電話', ''], ['休憩', '']]);
  const last = v.p.agenda[3]; await v.p.finishRow(last, true); assert.equal(v.data.get(day), t.replace(/- \[ \] 休憩\n$/, '- [x] 休憩\n')); await v.p.finishRow(last, false); assert.equal(v.data.get(day), t);
  v.data.set(day, t + '- [ ] 休憩\n'); await v.p.finishRow(last, true); assert.equal(v.data.get(day), t + '- [ ] 休憩\n'); assert.match(said.at(-1), /行が変わっていた/);
  v.p.settings.date = '2000-01-01'; await v.p.finishRow(last, true); assert.equal(v.data.get(day), t + '- [ ] 休憩\n');
});
test('ひな形のファイルがなくても、年から週までのノートを作れる。日のノートを前からの場所に書いている人には、日を作らず、知らせも出さない', async () => {
  const fs = require('node:fs'), at = require('node:path').join(__dirname, '../templates'); for (const f of fs.readdirSync(at).filter(x => x.endsWith('.md'))) assert.equal(c.TEMPLATES[`08_テンプレート/${f}`].replace(/polaris-planner|polaris-planner/g, ''), fs.readFileSync(`${at}/${f}`, 'utf8').replace(/polaris-planner|polaris-planner/g, ''), f);
  const v = OLD({ 'Daily/2027-01-15.md': '# Day planner\n- [ ] 9:00 a\n' }, { core: { folder: 'Daily' } }); assert.equal(v.p.dailyPath(), 'Daily/2027-01-15.md'); assert.equal(await v.p.makeSheet('2027'), true); const n = said.length; await v.p.grow();
  assert.ok(v.data.get(YEAR).includes('## リバースプランニング')); assert.ok(v.data.has('01_計画/2027/03_週/2027-W02.md')); assert.equal([...v.data.keys()].filter(x => /\d-\d\d-\d\d\.md$/.test(x)).length, 1); assert.equal(said.slice(n).filter(x => /作れませんでした/.test(x)).length, 0);
  const own = OLD({ 'Daily/2027-01-15.md': '' }, { core: { folder: 'Daily' } }); own.p.settings.dailyFolder = '日記'; assert.equal(own.p.dailyPath(), '日記/2027/04_日/2027-01-15.md'); // 自分で場所を決めた人は、そのまま
});
const SLOTS = async (note, tasks = {}, minute = 600) => {
  const day = DAY_OF(D), v = SYNC({ [day]: `## 今日の予定\n${note}`, ...Object.fromEntries(Object.entries(tasks).map(([k, y]) => [`03_タスク/${k}.md`, `---\n状態: ${y}\n---\n`])) }); v.p.queue = () => {}; v.p.minute = () => minute;
  v.p.app.metadataCache.getFileCache = f => { const m = (v.data.get(f.path) || '').match(/^---\n状態: (.*)\n/); return { frontmatter: m ? { 状態: m[1] } : {} }; }; await v.p.sync(day);
  const h = Object.create(PolarisPlanner.Home.prototype); h.plugin = v.p; h.app = v.p.app; const x = h.slots(), n = i => i && (i.task ? `仕事:${i.task.name}` : i.text) + (i.kids.length ? `{${i.kids.map(k => k.text)}}` : '');
  return { v, day, x, see: { own: x.own, top: n(x.top) || '', kind: x.kind, next: x.next.map(n), free: x.free.map(n), missed: x.missed.map(n), gone: x.gone.map(n), later: x.later.map(n) } };
};
test('見直し：チェックのない親の時刻が過ぎても、終わっていない子を隠さない', async () => {
  const { see } = await SLOTS('- 9:00 - 12:00 作業\n\t- [ ] 請求書を送る\n- 8:00 - 9:00 移動\n', {}, 780); assert.equal(see.top, '作業{請求書を送る}'); assert.deepEqual(see.gone, ['移動']);
});
test('見直し：文の中でふれているだけのタスクは、行を完了にしても完了にしない', async () => {
  const { v, day, x } = await SLOTS('- [ ] [[A]] の進め方を聞く\n- [ ] [[A]] の資料を印刷する\n', { A: 'これから' }); assert.equal(x.items.length, 2); await v.p.finishRow(x.items[0], true);
  assert.equal(v.data.get(day), '## 今日の予定\n- [x] [[A]] の進め方を聞く\n- [ ] [[A]] の資料を印刷する\n'); assert.match(v.data.get('03_タスク/A.md'), /状態: これから/);
  const b = await SLOTS('- [ ] [[A]]\n', { A: 'これから' }); await b.v.p.finishRow(b.x.items[0], true); assert.match(b.v.data.get('03_タスク/A.md'), /状態: 完了/); // リンクだけの行は、タスクも完了にする
});
test('見直し：リンク付きのam/pm、同じ仕事の2行、明日の下のリンク', async () => {
  const pm = await SLOTS('- [ ] 2:00 pm - 3:00 pm [[B]]\n', { B: 'これから' }); assert.deepEqual([pm.see.own, pm.see.kind, pm.x.top.start, pm.x.top.clock], [true, 'つぎ', 840, '2:00 pm – 3:00 pm']);
  const two = await SLOTS('- [ ] 9:00 - 10:00 [[A]]\n\t- [ ] a1\n- [ ] 14:00 - 15:00 [[A]]\n\t- [ ] a2\n- [ ] 11:00 会議\n', { A: 'これから' }); assert.deepEqual([two.see.missed, two.see.top, two.see.next], [['仕事:A{a1}'], '会議', ['[[A]]{a2}']]);
  const far = await SLOTS('- [ ] 11:00 会議\n### 明日\n- [ ] 10:00 [[A]]\n', { A: 'これから' }); assert.deepEqual([far.see.top, far.see.next, far.see.later], ['会議', [], ['[[A]]']]);
  const usual = await SLOTS('- [ ] 9:00 - 10:00 [[A]]\n', { A: 'これから' }); assert.equal(usual.see.own, false); // リンクだけで使っている人の画面は、前のまま
});
test('見直し：「来年の目標づくり」「2-3 ページ読む」は今日の行。同じ文の行が別のまとまりへ動いたら触らない', () => {
  for (const x of ['### 来年の目標づくり', '\n明日は早起きなので早く寝る', '### 明日の準備', '### 来週のプレゼン']) assert.equal(T(`## Today\n- [ ] a\n${x}\n- [ ] b\n`)[1].later, false, x);
  for (const x of ['### 明日', '### 📅 明日の予定', '\n明日以降', '\n来週やること：', '### Tomorrow', '### 12/29（火）', '\n12/30 の予定', '\n明日へ回す']) assert.equal(T(`## Today\n- [ ] a\n${x}\n- [ ] b\n`)[1].later, true, x);
  for (const x of ['2-3 ページ読む', '1/2 ページ目を直す', '3/4 終わらせる', '5-6 章を読む', '2/3 終わった資料を仕上げる', '1-2 時 会議', '1-2 案を出す']) assert.equal(c.otherDay(x, '2026-12-28'), false, x);
  const t = '## Today\n- [ ] 薬\n### 明日\n- [ ] 薬\n', row = T(t)[0]; assert.equal(c.tickRow('## Today\n### 明日\n- [ ] 薬\n- [ ] 薬\n', row, true), null); assert.equal(c.tickRow(t, row, true), t.replace('[ ]', '[x]'));
  assert.deepEqual(brief(T('## Today\n- 午前\n\t- [ ] 会議 10:00 - 11:00\n')).map(x => x[0]), ['10:00 – 11:00']);
});

/* ---- 予定として読むチェックのない行と、シートの囲み ---- */
const HOME_FIX = async (note, files = {}, set = {}, minute = 600) => {
  const day = DAY_OF(D), v = SYNC({ [day]: `## 今日の予定\n${note}`, ...files }); v.p.queue = () => {}; v.p.minute = () => minute; Object.assign(v.p.settings, set);
  v.p.app.metadataCache.getFileCache = f => { const m = (v.data.get(f.path) || '').match(/^---\n([\s\S]*?)\n---/); return { frontmatter: m ? Object.fromEntries(m[1].split('\n').map(x => x.split(/:\s*/))) : undefined }; };
  const was = JSON.stringify([...v.data]); await v.p.sync(day); assert.equal(JSON.stringify([...v.data]), was); // 読むだけで、ノートは変えない
  const h = Object.create(PolarisPlanner.Home.prototype); h.plugin = v.p; h.app = v.p.app; const x = h.slots(), n = i => (i.task ? `仕事:${i.task.name}` : c.brief(i));
  return { v, x, own: x.own, open: [x.top, ...x.next, ...x.free, ...x.missed].filter(i => i && !i.done).map(n), gone: x.gone.map(n), later: x.later.map(n) };
};
const TNOTE = (status, more = '') => `---\ntype: task\nstatus: ${status}\n${more}---\n本文`;
test('時刻もチェックもない行は、タスクのノートへのリンクがあれば、時間なしの予定として出す', async () => {
  const to = '[→Task](../../../Tasks/HDD%20を注文する.md)', line = `- HDD を注文する：[Seagate 4TB（店、29,980円）](https://example.com/a.html) ${to}\n`, r = await HOME_FIX(line, { 'Tasks/HDD を注文する.md': TNOTE('Not started') });
  assert.deepEqual([r.own, r.open, r.x.kind, r.x.top.clock, r.x.top.box], [true, ['HDD を注文する'], '時間なし', '', false]);
  for (const l of ['- [[HDD を注文する]]\n', '- 店で [[HDD を注文する|注文]] をする\n', '- 店に行く [→](<../../../Tasks/HDD を注文する.md>)\n', '* 店に行く [t](/Tasks/HDD%20を注文する.md#見出し)\n']) assert.equal((await HOME_FIX(l, { 'Tasks/HDD を注文する.md': TNOTE('未着手') })).open.length, 1, l);
  assert.deepEqual((await HOME_FIX('- 失敗 12/12 09:15：メールの判定。原因はまだ [→タスク](../../../Tasks/a.md)\n', { 'Tasks/a.md': TNOTE('Not started') })).open, ['失敗 12/12 09:15']);
  assert.deepEqual((await HOME_FIX('- 会議の準備 10:00 - 11:00 [[a]]\n', { 'Tasks/a.md': TNOTE('Not started') })).x.top.start, null); // 文の途中の時刻は、予定の時刻にしない
  assert.deepEqual((await HOME_FIX('- 1/19（火）10:00 店へ行く [[a]]\n', { 'Tasks/a.md': TNOTE('Not started') })).later.length, 1); // 今日より先の行
});
test('タスクへのリンクがない行、タスクではないノートへのリンク、字下げした行は、出ないまま', async () => {
  const files = { 'Tasks/a.md': TNOTE('Not started'), 'メモ/b.md': '---\ntitle: b\n---\n', '02_プロジェクト/p.md': '---\n状態: 進行中\n---\n', 'Tasks/z.md': TNOTE('Not started', 'tags: archived\n') };
  for (const l of ['- 牛乳を買う\n', '- [[b]] を読んだ\n', '- [[ないノート]]\n', '- [[p]] の話をした\n', '- [[z]]\n', '- 図 ![[a]]\n', '- [店](https://example.com/a.md)\n', '- メモ\n\t- [[a]]\n', '- [-] [[a]]\n', '- [壊れた](%E0%A4%A.md)\n']) { const r = await HOME_FIX(l, files); assert.deepEqual([r.own, r.open, r.gone], [false, [], []], l); }
});
test('リンク先のタスクが終わっていれば、終わった予定に入れる。タスクを終えると読み直す', async () => {
  for (const s of ['Done', 'done', '完了']) { const r = await HOME_FIX('- 出す [[a]]\n- [ ] 11:00 会議\n', { 'Tasks/a.md': TNOTE(s) }); assert.deepEqual([r.open, r.gone], [['会議'], ['出す a']], s); }
  const { v } = await HOME_FIX('- 出す [[a]]\n- 送る [[b]]\n- 書く [[まだないノート]]\n', { 'Tasks/a.md': TNOTE('Not started'), 'メモ/b.md': 'b' });
  assert.deepEqual(['Tasks/a.md', 'メモ/b.md', 'Tasks/まだないノート.md', 'メモ/c.md'].map(p => v.p.follows(v.vault.getFileByPath(p) || { path: p, basename: p.split('/').pop().replace('.md', '') })), [true, true, true, false]);
});
test('タスクのフォルダーの中のタスクは、2件にならず、完了のボタンも残る', async () => {
  const T1 = { '03_タスク/見積もり.md': `---\n状態: これから\n予定日: ${D}\n---\n` };
  for (const l of ['- [[見積もり]]\n', '- 見積もりを送る [[見積もり]]\n']) { const r = await HOME_FIX(l, T1); assert.deepEqual([r.own, r.open, r.x.top.task?.name], [false, ['仕事:見積もり'], '見積もり'], l); }
  const both = await HOME_FIX('- 見積もりを送る [[見積もり]]\n- [ ] 11:00 会議\n', T1); assert.deepEqual(both.open.sort(), ['仕事:見積もり', '会議'].sort());
  const kid = await HOME_FIX('- [[見積もり]]\n\t- [ ] 下書き\n', T1); assert.deepEqual(kid.open.sort(), ['下書き', '仕事:見積もり'].sort()); // 下の行も消えない
  const many = Object.fromEntries(['い', 'ろ', 'は', '見積もり'].map((n, i) => [`03_タスク/${n}.md`, `---\n状態: これから\n予定日: ${D}\n期限: 2027-01-${16 + i}\n---\n`])); assert.deepEqual((await HOME_FIX('- [[見積もり]]\n', many)).open.sort(), ['仕事:い', '仕事:ろ', '仕事:は', '見積もり'].sort()); // 数の上限で仕事に出ないものは、行として出す
  const done = await HOME_FIX('- [[見積もり]]\n', { '03_タスク/見積もり.md': `---\n状態: 完了\n完了日: ${D}\n---\n` }); assert.deepEqual([done.own, done.gone], [false, []]); // 今日終えたものは「完了」の欄に出ている
});
test('チェックのない行は、時刻で始まるものだけを予定と読む', () => {
  assert.deepEqual(T('## Today\n- 4本目のショート3本：7:00、8:00、10:00（予約の記録）\n- [ ] 7:00 - 10:00 スタバ\n').map(r => r.text), ['スタバ']);
  for (const x of ['- 会議 10:00 - 11:00', '- 電話 10:00', '- 会議 9:00 am']) assert.equal(T(`## Today\n${x}\n`).length, 0, x);
  for (const x of ['- 9:00 会議', '- 9:00 - 10:00 会議', '- **9:00** 会議', '- ⏰ 9:00 会議', '- #Work 9:00 会議', '- [ ] 会議 10:00 - 11:00', '- [ ] 牛乳を買う']) assert.equal(T(`## Today\n${x}\n`).length, 1, x);
});
test('予定の見出しは、前から読める予定がある見出しを先に選ぶ。リンクだけの見出しは、その次', () => {
  const link = body => (/\[\[a\]\]/.test(body) ? { path: 'a.md', done: false } : null), pick = t => c.pickHeading(t, ['Today', '今日の予定'], D, link);
  assert.equal(pick('## 今日の予定\n- [ ] 9:00 会議\n## Today\n- [[a]]\n'), '今日の予定'); assert.equal(pick('## 今日の予定\n- [ ] \n## Today\n- [[a]]\n'), 'Today'); assert.equal(pick('## Today\n- [ ] \n## 今日の予定\n- [[a]]\n'), '今日の予定');
});
test('シートの囲みは、記号を出さず、題と中身を出す。重要度チェックなど、ほかの項目も同じ', () => {
  const s = c.parseSheet('## ターゲット\n\n> [!NOTE] 2027年の数字目標\n> - 年間収益：100万円\n> \t- 細かいメモ\n\n### 仕事\n> [!tip]- 折りたたみ\n> - [x] 終えた\n>- 続けて書いた\n\n## 重要度チェック\n> [!question]+ なぜ\n> 家族のため\n## 具象イメージング\n> [!NOTE]\n> ![[a.png]]\n> 朝の机\n## リバースプランニング\n> - [[2027-Q1]]\n> \t- 短期目標\n');
  assert.deepEqual(s.groups.map(g => [g.name, g.items.map(x => [x.text, x.done])]), [['', [['2027年の数字目標', false], ['年間収益：100万円', false]]], ['仕事', [['折りたたみ', false], ['終えた', true], ['続けて書いた', false]]]]);
  assert.deepEqual(s.names, ['仕事']); // 題は見出しにしない
  assert.deepEqual([s.重要度チェック.text, s.具象イメージング.text, s.具象イメージング.image], ['なぜ 家族のため', '朝の机', 'a.png']); assert.deepEqual(s.steps, [{ link: '2027-Q1', items: ['短期目標'] }]);
  assert.equal(c.parseSheet('## ターゲット\n- 5 > 3 にする\n- [!] 急ぎ\n').groups[0].items[0].text, '5 > 3 にする'); // 引用でない行の記号は、そのまま
  assert.equal(c.parseSheet('## ターゲット\n[!NOTE] 引用でない\n').groups[0].items[0].text, '[!NOTE] 引用でない');
});
test('ホームの画面でも、リンクの行は名前だけを出し、くわしい中身はいちばん上の枠の下に出す。完了のボタンは出さない', async () => {
  class El { constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', type: o.type, kids: [] }); } add(t, o) { const e = new El(t, o); this.kids.push(e); return e; } createDiv(o) { return this.add('div', o); } createSpan(o) { return this.add('span', o); } createEl(t, o) { return this.add(t, o); } addClass() {} setText(t) { this.text = t; } all() { return [this, ...this.kids.flatMap(k => k.all())]; } }
  const files = { 'Tasks/a.md': TNOTE('Not started'), 'Tasks/b.md': TNOTE('Not started') }, { v, x } = await HOME_FIX('- 注文する：Seagate 4TB [→Task](../../../Tasks/a.md)\n- 比べてみる：表を貼る [→Task](../../../Tasks/b.md)\n', files), h = Object.create(PolarisPlanner.Home.prototype), root = new El('div');
  Object.assign(h, { plugin: v.p, app: v.p.app }); h.schedule(root, x, {}, null); const all = root.all(), texts = all.map(e => e.text).filter(Boolean);
  assert.deepEqual(texts, ['時間なし', '注文する', 'Seagate 4TB', 'このあとの予定\u30001件', '時間なし', '比べてみる']); assert.equal(all.filter(e => e.tag === 'button' || e.tag === 'input').length, 0);
});
test('リンク先のタスクのノートが変わると、ホームを読み直す', async () => {
  const on = {}, queued = [], no = () => {}, p = Object.assign(Object.create(PolarisPlanner.prototype), { savedSettings: async () => ({}), addSettingTab: no, addRibbonIcon: no, addCommand: no, weekNumbers: no, redrawCalendar: no, homeView: no, keepGone: no, watchLinks: no, registerEvent: no, registerInterval: no, registerMarkdownCodeBlockProcessor: no, queue: x => queued.push(x),
    app: { workspace: { onLayoutReady: f => f(), on: no, getLeavesOfType: () => [] }, metadataCache: { on: (n, f) => { on[n] = f; } }, vault: { on: (n, f) => { on[n] = f; }, getFileByPath: () => null } } }), old = globalThis.window;
  globalThis.window = { setInterval: no }; try { await p.onload(); } finally { globalThis.window = old; }
  queued.length = 0; p.links = new Set(['Tasks/a.md']); on.changed({ path: 'Tasks/b.md', basename: 'b' }); assert.equal(queued.length, 0); on.changed({ path: 'Tasks/a.md', basename: 'a' }); assert.equal(queued.length, 1); on.delete({ path: 'Tasks/a.md', basename: 'a' }); assert.equal(queued.length, 2);
});
test('ノート全体を読む設定でも、「デイリータスクの選択」の行は2件にならない。見出しが空なら、次の見出しのリンクの行を読む', async () => {
  const files = { 'Tasks/a.md': TNOTE('Not started') }, all = await HOME_FIX('- [ ] 9:00 会議\n## 実践設定シート\n### デイリータスクの選択\n- 出す [[a]]\n', files, { heading: '*' });
  assert.equal(all.x.items.length, 2); assert.equal(all.x.items.filter(i => i.bare).length, 0);
  const next = await HOME_FIX('- 出す [[a]]\n## Today\n- [ ] \n', files, { heading: 'Today' }); assert.deepEqual(next.open, ['出す a']);
});
test('見直し：同じタスクにふれる行がほかにあれば、リンクの行は足さない。同じタスクへのリンクの行が2つあっても1件', async () => {
  const at = d => ({ '03_タスク/見積もり.md': `---\n状態: これから\n予定日: ${d}\n---\n` }), extra = '- 見積もりを送る [[見積もり]]\n';
  for (const l of ['- [ ] [[見積もり]]\n', '- **14:00** [[見積もり]]\n', '1. [ ] 14:00 [[見積もり]]\n', '- [ ] 14:00 - 15:00 [[見積もり]]\n', '- [ ] 見積もりを作る [[見積もり]]\n', '- [ ] 朝の仕事\n\t- [ ] [[見積もり]]\n']) for (const d of [D, '2027-01-20']) {
    const one = await HOME_FIX(l, at(d)), two = await HOME_FIX(l + extra, at(d)); assert.deepEqual(two.open, one.open, l + d); }
  const far = await HOME_FIX(extra + extra, at('2027-01-20')); assert.equal(far.x.items.length, 1);
  const out = await HOME_FIX('- [ ] 11:00 出す [→](../../../Tasks/a.md)\n- 出す：くわしく [→](../../../Tasks/a.md)\n', { 'Tasks/a.md': TNOTE('Not started') }); assert.equal(out.x.items.length, 1);
  const next = await HOME_FIX('- 出す [[a]]\n### 明日\n- [ ] 続き [[a]]\n', { 'Tasks/a.md': TNOTE('Not started') }); assert.deepEqual([next.open, next.later], [['出す a'], ['続き a']]); // 明日の行は、今日の行を消さない
});
test('見直し：今日の分を終えた繰り返しのタスクは、まだの予定に出さない', async () => {
  const fm = d => `---\n状態: これから\n予定日: ${D}\nrecurrence: DAILY\ncomplete_instances: ${d}\n---\n`, r = await HOME_FIX('- 薬を飲む [[薬]]\n', { '03_タスク/薬.md': fm(D) }); assert.deepEqual([r.own, r.open, r.gone], [false, [], []]);
  const o = await HOME_FIX('- 薬を飲む [[薬]]\n', { 'Tasks/薬.md': fm(D) }); assert.deepEqual([o.open, o.gone], [[], ['薬を飲む 薬']]); assert.deepEqual((await HOME_FIX('- 薬を飲む [[薬]]\n', { 'Tasks/薬.md': fm('2027-01-14') })).open, ['薬を飲む 薬']);
});
test('見直し：字下げした引用は細かいメモのまま。短期目標も落とさない', () => {
  const s = c.parseSheet('## ターゲット\n- 年間収益\n  > 去年は50万\n  > [!NOTE] メモ\n## リバースプランニング\n- [[2027-Q1]]\n\t- 目標1\n\t> メモ\n\t- 目標2\n');
  assert.deepEqual(s.groups[0].items.map(x => x.text), ['年間収益']); assert.deepEqual(s.steps, [{ link: '2027-Q1', items: ['目標1', 'メモ', '目標2'] }]);
  assert.deepEqual(c.parseSheet('## ターゲット\n > [!NOTE] 題\n > > [!tip] 中\n').groups[0].items.map(x => x.text), ['題', '[!tip] 中'].map(x => x.replace('[!tip] ', '')));
});
test('見直し：午前、午後、かっこの付いた時刻も、時刻で始まる行として読む', () => {
  for (const x of ['- 午前9:00 会議', '- 午後2:00 会議', '- (9:00) 会議', '- （9:00）会議', '- [9:00] 会議', '- *9:00* 会議']) assert.equal(T(`## Today\n${x}\n`).length, 1, x);
});
// ホームを1枚描いて、画面の並びを返す。年の計画の中身は、ここでは見ない
const DRAW_FIX = async (note, files, sheet) => {
  class El { constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', kids: [] }); } add(t, o) { const e = new El(t, o); this.kids.push(e); return e; } createDiv(o) { return this.add('div', o); } createSpan(o) { return this.add('span', o); } createEl(t, o) { return this.add(t, o); } addClass() {} setText(t) { this.text = t; } empty() { this.kids = []; } all() { return [this, ...this.kids.flatMap(k => k.all())]; } }
  const { v } = await HOME_FIX(`${note}## 実践設定シート\n### 障害コントラスト\n${sheet}\n`, files), h = Object.create(PolarisPlanner.Home.prototype), root = new El('div'), read = v.p.read();
  Object.assign(v.p, { read: () => ({ ...read, plan: { 年: { 期間: '2027' } } }), converts: () => false, memos: () => [], offer: [], lostTasks: () => [] });
  Object.assign(h, { plugin: v.p, app: v.p.app, containerEl: root, problems() {}, late() {}, year: r => r.createDiv({ text: '年の計画' }), relay() {}, leads() {}, week: r => r.createDiv({ text: '今週' }), finished() {}, projects() {} });
  h.render(); return root.all().map(e => e.text).filter(t => /^(いま|つぎ|今日のデイリータスク.*|年の計画|今日の実践設定シート|ノートに書く|障害コントラスト|帰りが遅い|今週)$/.test(t));
};
test('今日の実践設定シートは、予定が上に出る日も、年の計画の下に出す。書いていない日は出さない', async () => {
  const sheet = ['今日の実践設定シート', 'ノートに書く', '障害コントラスト', '帰りが遅い'], full = '- 帰りが遅い', A = { '03_タスク/A.md': `---\n状態: これから\n予定日: ${D}\n---\n` };
  for (const l of ['- [ ] 11:00 - 12:00 夕食\n', '- [ ] [[A]]\n']) { // 予定が上に出る日
    assert.deepEqual(await DRAW_FIX(l, A, full), ['つぎ', '年の計画', ...sheet, '今週'].filter(t => t !== 'つぎ' || /夕食/.test(l)), l);
    assert.deepEqual((await DRAW_FIX(l, A, '- ')).filter(t => sheet.includes(t)), [], l); }
  for (const l of ['- [ ] \n', '- [ ] 11:00 - 12:00 [[A]]\n']) { // 予定のない日と、どの予定にも時刻と仕事のリンクがある日は、0.1.1 と同じ並び。シートは1つだけ
    assert.deepEqual(await DRAW_FIX(l, A, full), ['年の計画', '今日のデイリータスク\u30001件', ...sheet, '今週'], l);
    assert.deepEqual(await DRAW_FIX(l, A, '- '), ['年の計画', '今日のデイリータスク\u30001件', '今週'], l); }
});

/* ---- 0.2.0 仕事1：自分の形のノートから目標を読む。型は、前から書いている人の4枚の写し ---- */
const Q1 = 'Q. どうしても集中力が続かない作業の中から、自分にとって最も重要なものを選んで書き込んでください。', Q2 = 'Q. 上記の目標を達成しなければならない理由のうち、最も大事なものを一つだけ選んで書き込んでください。';
const Q3 = 'Q. 1で選んだ目標を、より具体的に、頭の中で映像を浮かべやすい内容に変えてください。', Q4 = 'Q. 1で選んだ目標を「達成した未来」から現在に遡る形で、いくつかの短期目標を決めてください。';
const REFS = '#### References\n[[40_Content/Contents-workflow]]\n[[general-prompt-template]]\n[[edgeshift-user-gaps]]\n[[40_Content/Contents-workflow]]\n[[Online-Course-Kanban]]';
const OWN = {
  年: `- #### ターゲット\n\t- ${Q1}\n\t- \n- #### 重要度チェック\n\t- ${Q2}\n\t- \n- #### 具像イメージング\n\t- ${Q3}\n\t- \n- #### リバースプランニング\n    -   ${Q4}\n    - `,
  四半期: `## ターゲット\n${Q1}\n- \n\n## 重要度チェック\n${Q2}\n- \n\n## 具像イメージング\n${Q3}\n- \n\n## リバースプランニング\n${Q4}\n- `,
  月: `## ターゲット\n${Q1}\n- \n\n## 重要度チェック\n${Q2}\n- \n\n## 具像イメージング\n${Q3}\n- \n\n## リバースプランニング\n${Q4}\n\n${REFS}`,
  週: `## ターゲット\n- \n\n## 重要度チェック\n${Q2}\n- \n\n## 具像イメージング\n${Q3}\n- \n\n## リバースプランニング\n${Q4}\n\n\n${REFS}`,
};
const goalsOf = x => x.groups.map(g => [g.name, g.items.map(i => i.text)]);
test('自分の型：箇条書きの中の見出しでも、目標が1つだけ読める', () => {
  const x = c.parseSheet(OWN.年.replace('\t- \n', '\t- 登録1万人\n')); assert.deepEqual(goalsOf(x), [['', ['登録1万人']]]); assert.deepEqual(x.missing, []);
  assert.deepEqual([x.重要度チェック.text, x.具象イメージング.text, x.steps, x.names], ['', '', [], []]);
  const steps = c.parseSheet(OWN.年.replace(/ {4}- $/, '    - [[2027-Q2]]\n        - 5千人\n    - [[2027-Q1]]：3千人\n- #### メモ\n    - 関係ない')); assert.deepEqual(steps.steps, [{ link: '2027-Q2', items: ['5千人'] }, { link: '2027-Q1', items: ['3千人'] }]);
  assert.deepEqual(goalsOf(c.parseSheet('- #### ターゲット\n\t- a\n- ##### 仕事\n\t- b\n- #### メモ\n\t- c\n')), [['', ['a']], ['仕事', ['b']]]);
  assert.deepEqual(goalsOf(c.parseSheet('## ターゲット\n- ### 飾りの行\n- a\n')), [['', ['### 飾りの行', 'a']]]); // ふつうの見出しの下の行は、これまでどおり
});
test('自分の型：「Q.」の問いの文は、目標にも短期目標にも数えない。「Q&A を書く」は目標', () => {
  for (const k of ['四半期', '月', '週']) { const x = c.parseSheet(OWN[k]); assert.deepEqual([goalsOf(x), x.steps, x.missing, x.重要度チェック.text, x.ターゲット.lines], [[], [], [], '', []], k); }
  const x = c.parseSheet(OWN.月.replace('\n- \n', '\n- Q&A を書く\n- Q．どれにする？\n- 動画4本\n')); assert.deepEqual(goalsOf(x), [['', ['Q&A を書く', '動画4本']]]); assert.deepEqual(x.ターゲット.lines, ['Q&A を書く', '動画4本']);
  assert.deepEqual(goalsOf(c.parseSheet('## ターゲット\n- Q. 何をする？\n\t- a\n\t- b\n')), [['', ['a', 'b']]]);
});
test('自分の型：参考の小見出しと、その下のリンクは短期目標にしない。期間のリンクは、見出しに書いたものも読む', () => {
  const steps = body => c.parseSheet(`## リバースプランニング\n${body}`).steps;
  for (const k of ['月', '週']) assert.deepEqual(c.parseSheet(OWN[k]).steps, [], k);
  assert.deepEqual(steps(`### [[2027-W01]]\n- a\n- [[2027-W02]]\n\t- b\n${REFS}\n- [[資料]]\n\t- 中身\n`), [{ link: '2027-W01', items: ['a'] }, { link: '2027-W02', items: ['b'] }]);
  assert.deepEqual(steps('### 前半\n- [[2027-02]]\n\t- a\n### 後半\n- [[2027-03]]\n\t- b\n- 1月15日：構成を書く\n'), [{ link: '2027-02', items: ['a'] }, { link: '2027-03', items: ['b'] }, { link: '', items: ['1月15日：構成を書く'] }]);
  assert.deepEqual(steps('- [[2027-01-15|1月15日]]：書く\n'), [{ link: '2027-01-15', items: ['書く'] }]);
});
test('自分の型：「ターゲット」の代わりに、選んだ見出しから目標を読む', () => {
  const t = '## 振り返り\n- x\n## 🎯 Goals\n- a\n### 仕事\n- b\n## Notes\n- c\n', x = c.parseSheet(t, { heading: '🎯 Goals' });
  assert.deepEqual(goalsOf(x), [['', ['a']], ['仕事', ['b']]]); assert.equal(x.ターゲット.text, 'a b'); assert.ok(!x.missing.includes('ターゲット')); assert.ok(c.parseSheet(t).missing.includes('ターゲット'));
  assert.deepEqual(goalsOf(c.parseSheet('- #### Goals\n\t- a\n- #### Notes\n\t- b\n', { heading: 'Goals' })), [['', ['a']]]);
  assert.deepEqual(goalsOf(c.parseSheet('## ターゲット\n- 前の\n## Goals\n- a\n', { heading: 'Goals' })), [['', ['a']]]); // 代わりに読むので、両方は読まない
});
test('年のシートがなくても、あるシートを返す。1枚もなければ null。見出しのない昔のノートだけなら null', () => {
  const m = S('2027-01', '2027-01', 'a'), w = S('2027-W02', '2027-W02', 'b'), old = n => ({ 期間: n, name: n, data: c.parseSheet('日記') });
  const p = c.plan([m, w], D); assert.deepEqual([p.年, p.四半期, p.月, p.週], [null, null, m, w]); assert.deepEqual(c.plan([old('2027'), m], D).年, null); assert.equal(c.plan([old('2027'), m], D).月, m);
  assert.equal(c.plan([], D), null); assert.equal(c.plan([old('2027'), old('2027-01'), old('2027-W02')], D), null); assert.equal(c.plan([S('2026-12', 'x', 'a')], D), null);
  assert.deepEqual(c.chain(p, '').length, 0);
});
test('自分の型に写す：見出しを増やさず、問いの文の下に、その深さで1行だけ足す', () => {
  const add = (t, goals, o = {}) => c.addGoals(t, goals, { heads: false, ...o }), g = (text, group = '') => ({ group, text });
  for (const k of ['年', '四半期', '月', '週']) { const t = add(OWN[k], [g('a', '仕事')]); assert.equal(t.split('\n').length, OWN[k].split('\n').length, k); assert.deepEqual(goalsOf(c.parseSheet(t)), [['', ['a']]], k); }
  assert.equal(add(OWN.年, [g('a')]), OWN.年.replace('\t- \n', '\t- [ ] a\n')); assert.equal(add(OWN.月, [g('a')]), OWN.月.replace('\n- \n', '\n- [ ] a\n'));
  assert.equal(add('- #### ターゲット\n\t- Q. 何？\n\t- 前から\n\t\t- 細かい\n- #### 重要度チェック\n\t- x\n', [g('a'), g('b')]), '- #### ターゲット\n\t- Q. 何？\n\t- 前から\n\t\t- 細かい\n\t- [ ] a\n\t- [ ] b\n- #### 重要度チェック\n\t- x\n');
  assert.equal(c.addGoals('- #### ターゲット\n\t- 前から\n', [g('a', '仕事')]), '- #### ターゲット\n\t- 前から\n\t- [ ] a\n'); // 箇条書きの見出しなら、heads を渡さなくても見出しを足さない
  assert.equal(add('- ## ターゲット\n\t- 前から\n- ### 重要度チェック\n\t- x\n', [g('a')]), '- ## ターゲット\n\t- 前から\n\t- [ ] a\n- ### 重要度チェック\n\t- x\n');
  assert.equal(add('## ターゲット\n- 前から\n- #### 重要度チェック\n\t- x\n', [g('a')]), '## ターゲット\n- 前から\n- [ ] a\n- #### 重要度チェック\n\t- x\n');
  assert.equal(add('- #### ターゲット\n- #### 重要度チェック\n', [g('a')]), '- #### ターゲット\n\t- [ ] a\n- #### 重要度チェック\n');
  assert.equal(add('## Goals\nQ. 何？\n- 前から\n\n## Notes\n', [g('a', '仕事')], { heading: 'Goals' }), '## Goals\nQ. 何？\n- 前から\n- [ ] a\n\n## Notes\n');
  assert.equal(add('## ターゲット\n- 前から\n\n### 仕事\n- b\n', [g('a', '仕事'), g('c', '勉強')]), '## ターゲット\n- 前から\n- [ ] c\n\n### 仕事\n- b\n- [ ] a\n');
  assert.equal(add('## メモ\n- x\n', [g('a')]), '## メモ\n- x\n'); assert.equal(add(OWN.年.replace(/\n/g, '\r\n'), [g('a')]), add(OWN.年, [g('a')]).replace(/\n/g, '\r\n'));
});
test('自動で書く処理は、箇条書きの見出しのノートに、見出しもリンクも足さない', () => {
  assert.equal(c.fillSteps(OWN.年, '2027'), OWN.年); assert.equal(c.inherit(OWN.年, ['仕事']), OWN.年); assert.equal(c.addHeads(OWN.年, ['仕事']), OWN.年); assert.equal(c.noTargets(OWN.年), false);
  const empty = '- #### ターゲット\n\t- \n- #### リバースプランニング\n\t- \n'; assert.equal(c.fillSteps(empty, '2027'), empty); assert.equal(c.noTargets(empty), false);
});
test('年のシートがなくても、ホームは落ちずに、あるシートの目標を出す', () => {
  const v = OLD({ '02_プロジェクト/p.md': 'x' }), m = S('2027-01', '2027-01', 'a'); v.p.rows = []; v.p.app.metadataCache.getFileCache = () => ({ frontmatter: { 状態: '進行中', カテゴリー: '仕事' } });
  v.p.sheetList = () => [m]; const r = v.p.read(); assert.equal(r.plan.月, m); assert.equal(Object.values(r.projects)[0].lost, false);
  const out = [], h = Object.create(PolarisPlanner.Home.prototype), root = { empty() {}, createEl() {}, createDiv: () => root };
  Object.assign(h, { plugin: Object.assign(v.p, { converts: () => false, offer: [], read: () => r }), app: v.p.app, containerEl: root, go() {}, problems() {}, late() {}, slots: () => ({ own: false, items: [] }), practice() {}, week() {}, finished() {}, projects() {}, memos() {}, today() {} });
  for (const k of ['year', 'relay', 'none', 'nextYear']) h[k] = () => out.push(k); h.render(); assert.deepEqual(out, ['none', 'relay']);
});

/* ---- 0.2.0 仕事2：形ごとの場所、型、作り方 ---- */
const MY = { all: { daily: { folder: '日記', format: 'YYYY/MM/YYYY-MM-DD', template: '型/日', enabled: true }, weekly: { folder: '日記/週', format: '', template: '型/週', enabled: true }, monthly: { folder: '日記/月', format: 'YYYY年M月', template: '', enabled: true }, quarterly: { folder: '日記', format: '', template: '型/期', enabled: true }, yearly: { folder: '', format: '', template: '', enabled: true } } };
const FORM = (files, { pn, core, set = {} } = {}) => { const v = OLD(files, { core }); if (pn) v.p.app.plugins.plugins['periodic-notes'] = { settings: pn }; Object.assign(v.p.settings, set); return v; };
const ALL = form => Object.fromEntries(c.KINDS.map(k => [k, form])), OFFS = { autoMake: false, autoCopy: false }, BLOCK = '```polaris-planner\nシート\n```\n', madeIn = v => v.log.filter(x => x.startsWith('作る')).map(x => x.slice(3));
test('期間の種類を、名前から見分ける', () => {
  assert.deepEqual(['2027', '2027-Q1', '2027-01', '2027-W02', '2027-01-15', '2027-13', '2027年', '', 'メモ', '2027-02-30'].map(c.kindOf), ['年', '四半期', '月', '週', '日', '', '', '', '', '']); assert.deepEqual(c.KINDS, ['年', '四半期', '月', '週', '日']);
});
test('このプラグインの形の目印を見分ける', () => {
  for (const x of ['```polaris-planner\n今日\n```', '```polaris-planner\r\n今日\r\n```', '# a\n### デイリータスクの選択\n- [ ] ', '## **デイリータスク選択**']) assert.equal(c.isPlannerNote(x, '日'), true, x);
  for (const x of ['', '今日', '## 今日の予定\n- ', '```\n### デイリータスクの選択\n```', BLOCK, '- デイリータスクの選択']) assert.equal(c.isPlannerNote(x, '日'), false, x);
  for (const k of ['年', '四半期', '月', '週']) { assert.equal(c.isPlannerNote(BLOCK, k), true); assert.equal(c.isPlannerNote(OWN[k], k), false); assert.equal(c.isPlannerNote('```polaris-planner\n今日\n```', k), false); }
});
test('初めの形：目印があればこのプラグインの形、ノートか型があれば自分の形、どちらもなければこのプラグインの形', () => {
  const f = (o, k = '月') => c.firstForm(o, k);
  assert.equal(f({ template: BLOCK, latest: '本文', count: 3, hasTemplate: true }), 'planner'); assert.equal(f({ template: '## a', latest: BLOCK, count: 1, hasTemplate: true }), 'planner');
  assert.equal(f({ template: '## a', latest: null, count: 0, hasTemplate: true }), 'own'); assert.equal(f({ template: null, latest: '', count: 1, hasTemplate: false }), 'own'); assert.equal(f({ template: null, latest: null, count: 0, hasTemplate: true }), 'own'); // 型のファイルが読めないとき
  assert.equal(f({ template: null, latest: null, count: 0, hasTemplate: false }), 'planner'); assert.equal(f(undefined), 'planner');
});
test('初めて入れた人かを見分ける。印があれば、印のとおり', () => {
  const n = c.isNewcomer; assert.equal(n(null, {}), true); assert.equal(n(null, { homeBlock: true }), false); assert.equal(n(null, { sheetBlock: true }), false); assert.equal(n({ count: 3 }, {}), false); assert.equal(n({}, {}), false);
  assert.equal(n({ setup: 'new' }, { homeBlock: true, sheetBlock: true }), true); for (const setup of ['chosen', 'closed', 'kept']) assert.equal(n({ setup }, {}), false, setup); assert.equal(n({ setup: '' }, {}), false);
});
test('初めの設定：初めての人は枠だけオン。前からの人は、今の動きを引き継ぎ、枠はオフ', () => {
  const found = { 年: { count: 1, latest: BLOCK }, 四半期: {}, 月: { count: 2, latest: 'x' }, 週: { hasTemplate: true, template: 'x' }, 日: { count: 1, latest: '' } }, forms = { 年: 'planner', 四半期: 'planner', 月: 'own', 週: 'own', 日: 'own' };
  assert.deepEqual(c.firstSettings({ saved: null, newcomer: true, found, practiceUsed: true }), { forms, autoMake: false, autoCopy: false, frame: true, practiceSheet: false, showProjects: false, showMemos: false });
  assert.deepEqual(c.firstSettings({ saved: null, newcomer: false, found, practiceUsed: true }), { forms, autoMake: true, autoCopy: true, frame: false, practiceSheet: true, showProjects: true, showMemos: true });
  const s = c.firstSettings({ saved: { autoMake: false, autoCopy: true }, newcomer: false, found, practiceUsed: false }); assert.deepEqual([s.autoMake, s.autoCopy, s.practiceSheet], [false, true, false]);
  assert.deepEqual([c.DEFAULTS.autoMake, c.DEFAULTS.autoCopy, c.DEFAULTS.setup, c.DEFAULTS.forms, c.DEFAULTS.frame, c.DEFAULTS.practiceSheet, c.DEFAULTS.showProjects, c.DEFAULTS.showMemos, c.DEFAULTS.told], [true, true, '', null, true, false, false, false, false]);
});
test('自分の場所：Periodic Notesのその期間が有効ならそれ。日だけは標準のデイリーノートも見て、型が空なら標準の型', () => {
  const core = { folder: 'Daily', format: 'YYYY-MM-DD', template: '型/標準' }, at = (pn, k = '日') => FORM({}, { pn, core }).p.ownPlace(k);
  assert.deepEqual(at(MY.all), { folder: '日記', format: 'YYYY/MM/YYYY-MM-DD', template: '型/日' }); assert.deepEqual(at({ daily: { ...MY.all.daily, template: ' ' } }).template, '型/標準'); assert.deepEqual(at({ daily: { ...MY.all.daily, enabled: false } }), core); assert.deepEqual(at(undefined), core);
  assert.deepEqual(at(MY.all, '週'), { folder: '日記/週', format: 'gggg-[W]ww', template: '型/週' }); assert.equal(at({ weekly: { ...MY.all.weekly, enabled: false } }, '週'), null); assert.equal(at(undefined, '月'), null); assert.equal(FORM({}).p.ownPlace('日'), null);
});
test('場所から期間を引く表：日付の入ったフォルダーと、週の初めの書式 gggg-[W]ww で、期間を取り違えない', () => {
  const { p } = FORM({}, { pn: MY.all, set: { forms: ALL('own') } }), day = p.periodPaths('日'), week = p.periodPaths('週');
  assert.equal(day.get('日記/2027/01/2027-01-05.md'), '2027-01-05'); assert.equal(day.size, 365 * 2 + 366); assert.equal(p.periodPaths('月').get('日記/月/2027年1月.md'), '2027-01'); assert.equal(p.periodPaths('年').get('2027.md'), '2027');
  // 2027年の1月11日〜16日は、日曜始まりの数え方では第3週
  assert.equal(week.get('日記/週/2027-W03.md'), '2027-W02'); assert.equal(week.get('日記/週/2027-W01.md'), '2026-W53'); for (const [path, name] of week) assert.equal(path, `日記/週/${localWeek(c.monday(name)).join('-W')}.md`);
  // 週の書式に月や日が入っていれば、その人の週の始まりの日で作る。GGGG-[W]WW は月曜のまま
  const w = format => { const x = FORM({}, { pn: { weekly: { folder: '', format, enabled: true } }, set: { forms: ALL('own') } }).p; return new Map([...x.periodPaths('週')].map(([a, b]) => [b, a])); };
  assert.equal(w('YYYY/MM/gggg-[W]ww').get('2027-W05'), '2027/01/2027-W06.md'); assert.equal(w('YYYY-MM-DD').get('2027-W02'), '2027-01-10.md'); assert.equal(w('GGGG/MM/GGGG-[W]WW').get('2027-W05'), '2027/02/2027-W05.md');
});
test('違う期間が同じ場所になる書式は、読めないものとする。作ろうとしたら止め、読まない', async () => {
  const pn = { monthly: { folder: 'M', format: 'MM', enabled: true }, daily: { folder: 'D', format: 'YYYY-MM', enabled: true } }, v = FORM({ 'M/01.md': '## ターゲット\n- a\n' }, { pn, set: { forms: ALL('own') } });
  assert.equal(v.p.periodPaths('月').size, 0); assert.equal(v.p.periodPaths('日').size, 0); await v.p.loadSheets(); assert.deepEqual(v.p.sheetList(), []); assert.equal(await v.p.makeSheet('2027-02'), false); assert.match(said.at(-1), /月のノートの書式「MM」からは、期間が読めません/);
  await v.p.openDaily(); assert.match(said.at(-1), /期間が読めません/); assert.deepEqual(v.log, []);
});
test('保存した形を使う。なければ、その場で決めた値を使い、保存はしない。設定の場所が変わったら決め直す', async () => {
  const v = FORM({ '日記/月/2026年12月.md': '本文', '日記/2027-Q1.md': BLOCK, '型/週.md': '## 週' }, { pn: MY.all }), forms = () => c.KINDS.map(k => v.p.formOf(k)).join();
  assert.equal(forms(), 'planner,planner,planner,planner,planner'); await v.p.loadSheets(); assert.equal(forms(), 'planner,planner,own,own,own'); assert.equal(v.p.settings.forms, null); // 日は、型が決めてある
  v.p.settings.forms = { 週: 'off' }; assert.equal(forms(), 'planner,planner,own,off,own');
  v.p.app.plugins.plugins = {}; await v.p.loadSheets(); assert.equal(v.p.formOf('月'), 'planner');
  // ノートの一覧を読み終えるまでは決めない。読めないノートがあれば、次のときに決める
  const w = FORM({ '日記/月/2026年12月.md': '本文' }, { pn: MY.all }); w.workspace.layoutReady = false; await w.p.decide(); assert.equal(w.p.decided, undefined); w.workspace.layoutReady = true;
  const read = w.vault.cachedRead, error = console.error; console.error = () => {}; try { w.vault.cachedRead = async () => { throw Error('x'); }; await w.p.decide(); assert.equal(w.p.formOf('月'), 'planner'); w.vault.cachedRead = read; await w.p.decide(); assert.equal(w.p.formOf('月'), 'own'); } finally { console.error = error; }
});
test('自分の形の期間は、その場所にあるノートだけを、期間の名前にして読む。使わない期間は読まない', async () => {
  const files = { '日記/週/2027-W03.md': '## 目標\n- 動画1本\n', '日記/月/2027年1月.md': '## ターゲット\n- a\n', '日記/2027-Q1.md': '## ターゲット\n- q\n', '2027.md': '## ターゲット\n- y\n', '01_計画/2027-W02.md': '## ターゲット\n- 場所の外\n', '日記/月/メモ.md': 'x' };
  const v = FORM(files, { pn: MY.all, set: { forms: { ...ALL('own'), 四半期: 'off' }, goalHeadings: { 週: '目標' } } }); v.p.rows = []; await v.p.loadSheets();
  assert.deepEqual(v.p.sheetList().map(x => [x.file.path, x.期間, x.own]).sort(), [['2027.md', '2027', true], ['日記/月/2027年1月.md', '2027-01', true], ['日記/週/2027-W03.md', '2027-W02', true]]);
  const plan = v.p.read().plan; assert.deepEqual([plan.年.name, plan.四半期, plan.月.name, plan.週.data.groups[0].items[0].text], ['2027', null, '2027年1月', '動画1本']);
  v.p.settings.goalHeadings = {}; await v.p.loadSheets(); assert.equal(v.p.read().plan.週.data.groups.length, 0); // 見出しを変えたら、読み直す
  assert.deepEqual(c.problems(v.p.sheetList(), D), []); // 見出しを足すようには言わない
});
test('どのノートがどの期間かを、場所と名前で見分ける', async () => {
  const v = FORM({ '日記/2027/01/2027-01-05.md': '', '日記/週/2027-W03.md': '' }, { pn: MY.all, set: { forms: { ...ALL('own'), 年: 'off' } } }), at = p => { const x = v.p.periodAt(p); return x && `${x.kind} ${x.name}`; };
  assert.deepEqual(['日記/2027/01/2027-01-05.md', '日記/2027/01/2027-01-06.md', '日記/週/2027-W03.md', '日記/月/2027年1月.md', '2027.md', 'ほか/2027-01-05.md', 'ホーム.md', '日記/2027-Q1.md'].map(at), ['日 2027-01-05', '日 2027-01-06', '週 2027-W02', '月 2027-01', null, null, null, '四半期 2027-Q1']);
  assert.equal(v.p.cares('日記/週/2027-W03.md'), true); assert.equal(v.p.cares('日記/週/x.md'), false);
  const o = FORM({ [DAY_OF(D)]: '' }); assert.deepEqual([o.p.periodAt(DAY_OF(D)).kind, o.p.periodAt('01_計画/2027/2027-W02.md').name, o.p.periodAt('01_計画/メモ.md')], ['日', '2027-W02', null]); o.p.settings.forms = { 日: 'off' }; assert.equal(o.p.periodAt(DAY_OF(D)), null);
});
test('自分の型の人：自分の場所に自分の型で作り、何も足さない。週の曜日と名前も、その人の数え方', async () => {
  const v = FORM({ ...TPLS, '型/週.md': '# {{title}} {{date}}\n{{sunday:MM/DD}} {{monday:MM/DD}} {{saturday:MM/DD}} {{date+1w:gggg-[W]ww}}\n## リバースプランニング\n- \n', '型/日.md': '{{date:YYYY-MM-DD}} {{title}}\n[[{{yesterday}}]] [[{{tomorrow}}]]\n## ターゲット\n- \n', '型/期.md': '## ターゲット\n- [ ] \n\n## リバースプランニング\n- \n' }, { pn: MY.all, set: { forms: ALL('own') } });
  await v.p.openDaily(); assert.equal(await v.p.makeSheet('2027-W02'), true); assert.equal(await v.p.makeSheet('2027-Q1'), true); assert.equal(await v.p.makeSheet('2027-01'), true);
  assert.deepEqual(madeIn(v), ['日記/2027/01/2027-01-15.md', '日記/週/2027-W03.md', '日記/2027-Q1.md', '日記/月/2027年1月.md']);
  assert.equal(v.data.get('日記/2027/01/2027-01-15.md'), '2027-01-15 2027-01-15\n[[2027-01-14]] [[2027-01-16]]\n## ターゲット\n- \n'); assert.equal(v.data.get('日記/週/2027-W03.md'), '# 2027-W03 2027-W03\n01/10 01/11 01/16 2027-W04\n## リバースプランニング\n- \n');
  assert.equal(v.data.get('日記/2027-Q1.md'), '## ターゲット\n- [ ] \n\n## リバースプランニング\n- \n'); assert.equal(v.data.get('日記/月/2027年1月.md'), ''); // 型が空なら白紙
  const n = madeIn(v).length; await v.p.makeSheet('2027-W02'); await v.p.openDaily(); assert.equal(madeIn(v).length, n); assert.equal(v.log.at(-1), '開く 日記/2027/01/2027-01-15.md'); // もうあれば、それを開く
});
test('白紙の人：日のノートは、これからも白紙。Obsidianの設定の場所に作る', async () => {
  const v = FORM({ ...TPLS, 'Daily/2027-01-14.md': '書いた' }, { core: { folder: 'Daily' } }); await v.p.openDaily(); assert.deepEqual(madeIn(v), ['Daily/2027-01-15.md']); assert.equal(v.data.get('Daily/2027-01-15.md'), '');
  // Obsidianの「今日のデイリーノート」で同じものができるなら、そちらに任せる。Periodic Notesの型だけが空なら任せず、標準の型で作る
  const run = async pn => { const x = FORM({ '型/標準.md': '## 自分' }, { pn, core: { folder: 'Daily', template: '型/標準' } }), ran = []; x.p.app.commands = { commands: { 'daily-notes': {}, 'periodic-notes:open-daily-note': {} }, executeCommandById: id => ran.push(id) }; await x.p.openDaily(); return [ran, madeIn(x).map(p => [p, x.data.get(p)])]; };
  assert.deepEqual(await run(), [['daily-notes'], []]); assert.deepEqual(await run({ daily: { folder: 'Daily', format: '', template: '', enabled: true } }), [[], [['Daily/2027-01-15.md', '## 自分']]]);
});
test('このプラグインの形を選んでも、Obsidianの設定に自分の型があれば、その型で作る。なければ配った型', async () => {
  const pn = { monthly: { folder: '01_計画', format: 'YYYY/[02_月]/YYYY-MM', template: '型/月', enabled: true } }, core = { folder: '01_計画', format: 'YYYY/[04_日]/YYYY-MM-DD', template: '型/日' };
  const v = FORM({ '型/月.md': '## 自分の月\n', '型/日.md': '## 自分の日\n' }, { pn, core, set: { ...OFFS, forms: ALL('planner') } }); await v.p.makeSheet('2027-01'); await v.p.makeSheet('2027-W02'); await v.p.openDaily();
  assert.equal(v.data.get('01_計画/2027/02_月/2027-01.md'), '## 自分の月\n'); assert.match(v.data.get('01_計画/2027/03_週/2027-W02.md'), /シート/); assert.equal(v.data.get(DAY_OF(D)), '## 自分の日\n');
  const mine = FORM({ '型/日.md': '## 自分の日\n', [DAY_OF('2027-01-14')]: '' }, { set: { dailyTemplate: '型/日' } }); await mine.p.openDaily(); assert.equal(mine.p.formOf('日'), 'own'); assert.equal(mine.data.get(DAY_OF(D)), '## 自分の日\n'); // このプラグインの設定で決めてあった型
});
test('このプラグインの形の期間のノートには、「ノートを先に作る」がオフでも、下の期間へのリンクが入る', async () => {
  const v = FORM(TPLS, { set: { ...OFFS, forms: ALL('planner') } }); await v.p.makeSheet('2027'); await v.p.makeSheet('2027-01'); assert.deepEqual(madeIn(v), [YEAR, '01_計画/2027/02_月/2027-01.md']); assert.match(v.data.get('01_計画/2027/02_月/2027-01.md'), /- \[\[2027-W04\]\]（1\/25〜1\/31）\n\t- 仕事：/);
  // 下の期間が自分の書式なら、リンクもその名前にする。2027-W02 の週は、その人の 2027-W03
  const w = FORM(TPLS, { pn: { weekly: MY.all.weekly, quarterly: { folder: 'Q', format: 'YYYY年[第]Q[期]', enabled: true } }, set: { ...OFFS, forms: { ...ALL('planner'), 週: 'own', 四半期: 'own' } } }); await w.p.makeSheet('2027-01');
  const t = w.data.get('01_計画/2027/02_月/2027-01.md'); assert.match(t, /^\[\[2027年第1期\]\] \[\[2027\]\]\n/); assert.match(t, /- \[\[2027-W03\]\]（1\/11〜1\/17）/);
  w.data.set('01_計画/2027/02_月/2027-01.md', t.replace('- [[2027-W03]]（1/11〜1/17）\n\t- 仕事：', '- [[2027-W03]]（1/11〜1/17）\n\t- 仕事：動画1本')); w.data.set('日記/週/2027-W03.md', '## ターゲット\n- \n'); await w.p.loadSheets();
  const list = w.p.sheetList(); assert.deepEqual(c.above(list.find(x => x.期間 === '2027-W02'), list).lacks, ['動画1本']);
});
test('上のシートのリンクが期間の名前でも、自分の書式の名前でも、同じ期間につながる。似た名前の別の週には、つながない', () => {
  const up = sheetOf('2027-01', EMPTY('- [[2027-W03]]\n\t- 目標3\n')), w = (name, 期間) => ({ ...sheetOf(name, ''), 期間 });
  assert.deepEqual(c.above(w('第3週', '2027-W03'), [up]).lacks, ['目標3']); const list = [up, w('2027-W03', '2027-W02'), w('2027-W04', '2027-W03')]; assert.deepEqual(c.above(list[1], list).lacks, ['目標3']); assert.equal(c.above(list[2], list), null);
  assert.equal(c.dayLine(sheetOf('w', EMPTY('- [[1月15日のノート]]：書く\n')), D, '1月15日のノート'), '書く');
});
test('ノートを先に作る処理は、自分の形と使わない期間のノートを作らず、書き込まない', async () => {
  const Q = '01_計画/2027/01_四半期/2027-Q1.md', M = '01_計画/2027/02_月/2027-01.md', own = '```\n```\n' + EMPTY('- \n');
  const v = FORM({ ...TPLS, [YEAR]: PLANNED, [Q]: BLOCK + EMPTY('- [[2027-01]]\n\t- 仕事：b\n'), [M]: BLOCK + own }, { set: { forms: { 年: 'planner', 四半期: 'planner', 月: 'own', 週: 'off', 日: 'planner' } } }); for (const x of ['', '2027-01', '2027']) await v.p.grow(x);
  assert.equal(v.data.get(M), BLOCK + own); assert.equal(madeIn(v).some(x => /02_月|03_週/.test(x)), false); assert.equal(madeIn(v).filter(x => /Q[2-4]/.test(x)).length, 3); assert.equal(madeIn(v).filter(x => /04_日/.test(x)).length, 7);
  // 年が自分の形なら、自動では何もしない。年を使わない人は、残りの期間を作る
  const y = FORM({ ...TPLS, [YEAR]: PLANNED }, { set: { forms: { ...ALL('planner'), 年: 'own' } } }); await y.p.grow(); assert.deepEqual(y.log, []);
  const off = FORM(TPLS, { set: { forms: { ...ALL('planner'), 年: 'off' } } }); await off.p.grow(); assert.ok(off.data.has(M)); assert.equal(off.data.has(YEAR), false); assert.equal(madeIn(off).some(x => /2028/.test(x)), false);
});
test('まだない期間のリンク：「ノートを先に作る」がオフでも、選んだ形と場所で1枚作る。使わない期間と、場所の外の日記には手を出さない', async () => {
  const day = '日記/2027/01/2027-01-15.md', v = FORM({ ...TPLS, [day]: '日記', '型/週.md': '## 自分の週\n', '型/日.md': '## 日', 'ほか/2027-01-15.md': 'x', '日記/月/2027年1月.md': 'x' }, { pn: MY.all, set: { ...OFFS, forms: { ...ALL('own'), 四半期: 'off' } } }), open = async (link, from) => { v.log.length = 0; await v.workspace.openLinkText(link, from); return v.log.join('|'); };
  assert.equal(await open('2027-W03', day), '作る 日記/週/2027-W03.md|Obsidianへ 2027-W03'); assert.equal(v.data.get('日記/週/2027-W03.md'), '## 自分の週\n');
  assert.equal(await open('2027年2月', '日記/月/2027年1月.md'), '作る 日記/月/2027年2月.md|Obsidianへ 2027年2月'); assert.equal(await open('2027-03', day), '作る 日記/月/2027年3月.md|開く 日記/月/2027年3月.md'); // 名前がちがうときは、作ったノートを開く
  assert.equal(await open('2027-03', day), '開く 日記/月/2027年3月.md'); assert.equal(await open('日記/週/2027-W05', day), '作る 日記/週/2027-W05.md|Obsidianへ 日記/週/2027-W05'); assert.equal(await open('2027-01-16', day), '作る 日記/2027/01/2027-01-16.md|Obsidianへ 2027-01-16');
  assert.equal(await open('2027-Q1', day), 'Obsidianへ 2027-Q1'); assert.equal(await open('2027-W06', 'ほか/2027-01-15.md'), 'Obsidianへ 2027-W06'); assert.equal(await open('2027-W06', 'メモ.md'), 'Obsidianへ 2027-W06');
});
test('自分の形のノートに写す：見出しを増やさない。選んだ見出しの下にも入る', async () => {
  const W = '日記/週/2027-W03.md', M = '日記/月/2027年1月.md', v = FORM({ [W]: '## 目標\nQ. 何？\n- \n\n## ほか\n', [M]: OWN.月 }, { pn: MY.all, set: { forms: ALL('own'), goalHeadings: { 週: '目標' } } }), goals = [{ group: '仕事', text: 'a' }];
  await v.p.loadSheets(); await v.p.copyGoals(v.vault.getFileByPath(W), goals); await v.p.copyGoals(v.vault.getFileByPath(W), goals); assert.equal(v.data.get(W), '## 目標\nQ. 何？\n- [ ] a\n\n## ほか\n');
  await v.p.copyGoals(v.vault.getFileByPath(M), goals); assert.equal(v.data.get(M), OWN.月.replace('\n- \n', '\n- [ ] a\n'));
});
test('使わない期間は、ホームの案内にも出さない。自分の形の年のノートに、欄を足すようには言わない', async () => {
  const none = async (files, forms, date = D) => { const v = FORM(files, { set: { forms, date } }), out = []; await v.p.loadSheets(); const h = Object.create(PolarisPlanner.Home.prototype); h.plugin = v.p; h.goal = (r, names) => out.push(names.join()); h.none(null, date); return out; };
  assert.deepEqual(await none({}, ALL('planner')), ['2027']); assert.deepEqual(await none({}, { ...ALL('planner'), 年: 'off' }), []); assert.deepEqual(await none({}, ALL('own')), ['2027']); assert.deepEqual(await none({ [YEAR]: '家計' }, ALL('own')), []);
  const y = { ...S('2027-W02', '2027-W02', 'x') }; y.data.block = true; assert.equal(c.problems([y], D).length, 1); assert.equal(c.problems([y], D, { year: false }).length, 0);
  const h = Object.create(PolarisPlanner.Home.prototype), v = FORM({}, { set: { forms: { ...ALL('planner'), 月: 'off' } } }), seen = [], el = () => ({ createDiv: el, createSpan: el, createEl: el, querySelector: () => null }); Object.assign(h, { plugin: v.p, missing: (r, key) => seen.push(key) }); h.relay(el(), { 四半期: null, 月: null, 週: null }, D); assert.deepEqual(seen, ['週', '四半期']);
});
test('0.1.2 のままの設定の人：ノートに目印があれば、形も、先に作るノートも、リンクも変わらない', async () => {
  const day = DAY_OF('2027-01-14'), v = FORM({ ...TPLS, [YEAR]: PLANNED, [day]: '```polaris-planner\n今日\n```\n' }); await v.p.grow(); await v.p.grow('2027');
  assert.equal(c.KINDS.map(k => v.p.formOf(k)).join(), 'planner,planner,planner,planner,planner'); assert.deepEqual([/01_四半期/, /02_月/, /03_週/, /04_日/].map(r => madeIn(v).filter(x => r.test(x)).length), [4, 3, 4, 6]);
  v.p.saved = { count: 3 }; const x = await v.p.firstChoices(await v.p.newcomer()); assert.deepEqual([x.autoMake, x.showProjects, x.practiceSheet, x.forms.年], [true, true, false, 'planner']);
});
test('初めの値の材料：枚数、型の場所、初めての人か、実践設定シートを使っているか', async () => {
  const v = FORM({ '日記/2027/01/2027-01-05.md': 'a', '日記/2027/01/2027-01-14.md': '### 障害フィックス\n- x', '型/日.md': '## 日' }, { pn: MY.all }), f = await v.p.found(); assert.deepEqual([f.日.count, f.日.latest, f.日.template, f.日.templatePath, f.日.latestFile.path], [2, '### 障害フィックス\n- x', '## 日', '型/日', '日記/2027/01/2027-01-14.md']); assert.deepEqual([f.月.count, f.月.hasTemplate, f.週.hasTemplate, f.週.template], [0, false, true, null]);
  await v.p.decide(); assert.equal(await v.p.practiceUsed(), true); v.data.set('日記/2027/01/2027-01-14.md', ''); assert.equal(await v.p.practiceUsed(), false); v.data.set('日記/2027/01/2027-01-05.md', '### 障害フィックス'); assert.equal(await v.p.practiceUsed(), false); // 8日より前は見ない
  v.p.saved = null; assert.equal(await v.p.newcomer(), true); v.data.set('家.md', '```polaris-planner\n```\n'); assert.equal(await v.p.newcomer(), false); v.data.set('家.md', '```polaris-planner\nプロジェクト\n```\n'); assert.equal(await v.p.newcomer(), true); v.data.set('家.md', BLOCK); assert.equal(await v.p.newcomer(), false); v.p.settings.setup = 'new'; assert.equal(await v.p.newcomer(), true); v.p.settings.setup = 'closed'; assert.equal(await v.p.newcomer(), false);
  assert.deepEqual(v.log, []);
});
test('新しく配る日の型に、実践設定シートの欄とコードブロックがない。3か所とも同じ', () => {
  const t = TPL('デイリーノート'); assert.doesNotMatch(t, /```|実践|デイリータスク|障害/); assert.match(t, /## 今日の予定\n\n- \[ \] \n/); assert.equal(c.TEMPLATES['08_テンプレート/デイリーノート.md'], t);
  const vault = path.join(__dirname, '../../vault/Vault/08_テンプレート/デイリーノート.md'); if (fs.existsSync(vault)) assert.equal(fs.readFileSync(vault, 'utf8'), t); // 配るときは、プラグインとVaultが別の置き場になる
  for (const k of ['年間', '四半期', '月間', '週間']) assert.match(TPL(k), /```polaris-planner\nシート\n```/);
});
test('同じ名前が2つある書式、自分で決めた日の場所、期間の名前とまぎらわしい別のノートで、取り違えない', async () => {
  const d = FORM({}, { pn: { daily: { folder: '日記', format: 'YYYY/MM/DD', enabled: true } }, set: { forms: ALL('own') } }).p; assert.equal(d.periodAt('日記/2027/01/05.md').name, '2027-01-05'); assert.equal(d.periodOf('05'), ''); assert.equal(d.periodOf('日記/2027/01/05'), '2027-01-05'); assert.equal(d.linkName('2027-01-05'), '日記/2027/01/05');
  const mine = FORM({}, { core: { folder: 'Daily' }, set: { dailyFolder: '別', forms: ALL('own') } }).p; assert.equal(mine.periodPaths('日').get('別/2027/04_日/2027-01-05.md'), '2027-01-05'); assert.equal(mine.dailyPath('2027-01-05'), '別/2027/04_日/2027-01-05.md');
  const w = FORM({ '01_計画/2027-W02.md': '別の週' }, { pn: { weekly: { ...MY.all.weekly, template: '' } }, set: { forms: ALL('own') } }); await w.p.makeSheet('2027-W02'); assert.deepEqual(w.log, ['作る 日記/週/2027-W03.md', '開く 日記/週/2027-W03.md']);
  const off = FORM({ [YEAR]: PLANNED, '01_計画/2027/02_月/2027-01.md': PLANNED }, { set: { forms: { ...ALL('planner'), 月: 'off' } } }); await off.p.loadSheets(); assert.deepEqual(off.p.sheetList().map(x => x.期間), ['2027']);
  const y = FORM({ [YEAR]: '家計' }, { set: { forms: ALL('own') } }); await y.p.loadSheets(); assert.equal(y.p.usedYear('2027'), ''); y.p.settings.forms = ALL('planner'); assert.equal(y.p.usedYear('2027'), 'here');
});
// 期間のノートの頭に出す、上と下の案内を描く
const SHEET_FIX = async (v, at) => {
  class El { constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', cls: o.cls || '', kids: [] }); } add(t, o) { const e = new El(t, o); this.kids.push(e); return e; } createDiv(o) { return this.add('div', o); } createSpan(o) { return this.add('span', o); } createEl(t, o) { return this.add(t, o); } addClass() {} empty() { this.kids = []; } all() { return [this, ...this.kids.flatMap(k => k.all())]; } }
  await v.p.loadSheets(); const block = v.p.app, Sheet = PolarisPlanner.Sheet, h = Object.create(Sheet.prototype), root = new El('div'), list = v.p.sheetList(); v.p.sheetList = () => list; // 同じノートは、同じものとして比べる
  Object.assign(h, { plugin: v.p, app: block, containerEl: root, file: list.find(x => x.file.path === at).file }); h.render(); return root.all().map(e => e.text).filter(Boolean);
};
test('期間のノートの案内：使わない期間を出さず、自分の形のノートからも下の期間を作れる。本文に自分の書式のリンクがあれば、上の期間を出さない', async () => {
  const M = '日記/月/2027年1月.md', files = { [M]: '[[2027]]\n## ターゲット\n- a\n' }, own = { ...ALL('own'), 四半期: 'off' }, v = FORM(files, { pn: MY.all, set: { forms: own } });
  assert.deepEqual(await SHEET_FIX(v, M), ['1月', '上の期間', '2027年', '下の期間', ...['2027-W01', '2027-W02', '2027-W03', '2027-W04'].map(x => `${c.nick(x)}を作る`)]);
  const w = '日記/週/2027-W03.md', x = FORM({ [w]: 'x' }, { pn: MY.all, set: { forms: { ...own, 年: 'off', 日: 'off' } } }); x.p.app.metadataCache.getFileCache = () => ({ links: [{ link: '2027年1月' }] }); assert.deepEqual(await SHEET_FIX(x, w), ['W02（1/11〜1/17）']);
});
test('自分の形のノートに写す先の見出しがなければ、「写す」を出さない', async () => {
  const up = '- [[2027-W02]]\n\t- 目標\n', M = '01_計画/2027/02_月/2027-01.md', W = '01_計画/2027/03_週/2027-W02.md', run = async text => (await SHEET_FIX(FORM({ [M]: BLOCK + EMPTY(up), [W]: text }, { set: { forms: { ...ALL('planner'), 週: 'own' } } }), W)).includes('写す');
  assert.equal(await run('## ターゲット\n- \n'), true); assert.equal(await run('## 別の見出し\n- \n'), false);
});
test('ホーム：日を使わない人には「今日のノート」を出さない。自分の場所の日のノートができたら描き直す', () => {
  const see = forms => { const v = FORM({}, { set: { forms } }), out = [], h = Object.create(PolarisPlanner.Home.prototype), root = { empty() {}, createEl() {}, createDiv: () => root }, no = () => {}; v.p.rows = [];
    Object.assign(h, { plugin: Object.assign(v.p, { converts: () => false, offer: [] }), app: v.p.app, containerEl: root, go: (r, text) => out.push(text), problems: no, late: no, slots: () => ({ own: false, items: [] }), none: no, practice: no, week: no, finished: no, projects: no, memos: no, today: no }); h.render(); return out; };
  assert.deepEqual(see(ALL('planner')), ['今日のノート']); assert.deepEqual(see({ ...ALL('planner'), 日: 'off' }), []);
  const v = FORM({}, { pn: MY.all, set: { forms: ALL('own') } }), on = {}, h = Object.create(PolarisPlanner.Home.prototype), no = () => {}, old = globalThis.window; let drawn = 0; v.p.app.metadataCache.on = no; v.vault.on = (n, f) => { on[n] = f; }; v.workspace.on = no;
  globalThis.window = { clearTimeout: no, setTimeout: () => { drawn++; }, setInterval: no }; try { Object.assign(h, { plugin: v.p, app: v.p.app, containerEl: { addClass: no }, registerDomEvent: no, registerEvent: no, registerInterval: no, draw: no }); h.onload(); on.create({ path: '日記/2027/01/2027-01-12.md' }); on.create({ path: 'ほか/2027-01-12.md' }); } finally { globalThis.window = old; } assert.equal(drawn, 1);
});
test('このプラグインの形の目印：配る日の型の見出しが3つともあれば、このプラグインの形。2つだけなら自分の形', () => {
  const t = TPL('デイリーノート'); assert.equal(c.isPlannerNote(t, '日'), true); assert.equal(c.isPlannerNote(t.replace(/\n/g, '\r\n'), '日'), true);
  for (const h of ['頭の中を書き出す', '今日の記録', '夜のひとこと']) assert.equal(c.isPlannerNote(t.replace(`## ${h}`, '## 別の見出し'), '日'), false, h);
  assert.equal(c.isPlannerNote('頭の中を書き出す\n今日の記録\n夜のひとこと', '日'), false); assert.equal(c.isPlannerNote(t, '週'), false);
});
test('配る Vault の設定なら、初めての人の全部の期間が、このプラグインの形になる', async () => {
  const at = path.join(__dirname, '../../vault/Vault'); if (!fs.existsSync(at)) return; // 配るときは、プラグインとVaultが別の置き場になる
  const json = f => JSON.parse(fs.readFileSync(path.join(at, '.obsidian', f), 'utf8')), tpls = Object.fromEntries(Object.keys(TPLS).map(f => [f, fs.readFileSync(path.join(at, f), 'utf8')])), v = FORM(tpls, { pn: json('plugins/periodic-notes/data.json'), core: json('daily-notes.json') });
  assert.ok(json('plugins/periodic-notes/data.json').daily.enabled); await v.p.decide(); assert.deepEqual(c.KINDS.map(k => v.p.formOf(k)), Array(5).fill('planner'));
  const only = FORM(tpls, { core: json('daily-notes.json') }); await only.p.decide(); assert.equal(only.p.formOf('日'), 'planner');
});
test('自分の形の期間でも、前の版が期間のフォルダーから読んでいたノートは読み続ける。同じ期間のノートが自分の場所にもあれば、そちらを使う', async () => {
  const W = '01_計画/2027/03_週/2027-W02.md', files = { [W]: '## ターゲット\n- 前からの目標\n', '01_計画/2027/03_週/2027-W04.md': '会議のメモ' }, opt = { pn: { weekly: MY.all.weekly }, set: { forms: ALL('own') } }, seen = v => v.p.sheetList().map(x => [x.file.path, x.期間, x.own, x.data.ターゲット.text]);
  const v = FORM(files, opt); v.p.rows = []; await v.p.loadSheets(); assert.deepEqual(seen(v), [[W, '2027-W02', true, '前からの目標']]); assert.equal(v.p.read().plan.週.data.ターゲット.text, '前からの目標');
  assert.deepEqual(v.p.periodAt(W), { kind: '週', name: '2027-W02' }); assert.equal(v.p.periodAt('01_計画/2027/03_週/2027-W04.md'), null); await v.p.grow('2027-W02'); assert.deepEqual(v.log, []);
  const both = FORM({ ...files, '日記/週/2027-W03.md': '## ターゲット\n- 今の目標\n' }, opt); await both.p.loadSheets(); assert.deepEqual(seen(both), [['日記/週/2027-W03.md', '2027-W02', true, '今の目標']]); assert.equal(both.p.periodAt(W), null); // 自分の書式 gggg-[W]ww では、同じ週の名前が W03 になる
  const off = FORM(files, { ...opt, set: { forms: { ...ALL('own'), 週: 'off' } } }); await off.p.loadSheets(); assert.deepEqual(seen(off), []);
});
test('目標の枠：どのノートに何を出すか', () => {
  const year = S('2027', '2027', '- 売上'), week = S('2027-W02', '2027-W02', '- ', '- [[2027-01-15]]：構成を書く'), at = (kind, name) => ({ kind, name }), w = (a, text, list = [year]) => c.frameWord(a, text, list);
  assert.equal(w(at('日', D), '# 日記'), '今日'); assert.equal(w(at('月', '2027-01'), '# 月'), 'シート'); assert.equal(w(null, ''), '');
  for (const x of ['```polaris-planner\n今日\n```', '文\n\n~~~ polaris-planner\n今日\n~~~', '> [!NOTE] 題\n> ```polaris-planner\n> 今日\n> ```', '```polaris-planner\r\n今日\r\n```']) { assert.equal(w(at('日', D), x), '', x); assert.equal(w(at('週', '2027-W02'), x), 'シート'); }
  assert.equal(w(at('週', '2027-W02'), BLOCK), ''); assert.equal(w(at('日', D), BLOCK), '今日'); assert.equal(w(at('日', D), '```polaris-planner\n実践設定\n```'), '今日');
  const none = [S('2027', '2027', '- '), S('2027-W02', '2027-W02', '- ')]; assert.equal(w(at('日', D), '', none), ''); assert.equal(w(at('週', '2027-W02'), '', none), ''); assert.equal(w(at('日', D), '', []), '');
  assert.equal(w(at('日', D), '', [week]), '今日'); assert.equal(w(at('日', '2027-01-14'), '', [week]), ''); // その日の短期目標だけでも出す。ほかの日には出さない
  assert.equal(w(at('日', '2025-06-10'), ''), ''); assert.equal(w(at('週', '2025-W10'), ''), ''); assert.equal(w(at('月', '2027-05'), '', [week]), 'シート'); // 目標のない年の、昔のノートには出さない
});
test('「今日」の画面は、ほかの書式の日のノートでも、その日の目標を出す', () => {
  const v = FORM({}, { pn: { daily: { folder: '日記', format: 'YYYY年M月D日', enabled: true } }, set: { forms: ALL('own') } }), own = path => { const x = Object.create(PolarisPlanner.Compass.prototype); Object.assign(x, { plugin: v.p, path }); return x.own; };
  assert.equal(own('日記/2027年1月14日.md'), '2027-01-14'); assert.equal(own('ほか/2027-01-13.md'), '2027-01-13'); assert.equal(own('メモ.md'), ''); assert.equal(own('日記/2027年1月.md'), '');
});

/* ---- 0.2.0 仕事4：案内、設定、オン・オフ、実践設定シート、上げた人 ---- */
// 保存と、開いた案内を記録する。saved が null なら、設定をまだ保存していない人
const FIRST = (files, { saved = null, ...o } = {}) => { const v = FORM(files, o); v.p.saved = saved; if (saved) Object.assign(v.p.settings, saved); v.saves = []; v.tours = 0; v.p.queue = () => {}; v.p.saveData = async x => { v.saves.push(structuredClone(x)); }; v.p.tour = async () => { v.tours++; }; return v; };
const HOME_BLOCK = '```polaris-planner\n```\n', NEW_FEATURES = { autoMake: false, autoCopy: false, frame: true, practiceSheet: false, showProjects: false, showMemos: false }, OLD_FEATURES = { autoMake: true, autoCopy: true, frame: false, practiceSheet: false, showProjects: true, showMemos: true };
const values = p => Object.fromEntries(Object.keys(NEW_FEATURES).map(k => [k, p.value(k)]));
test('初めての人：決めるまで、どの入口からも期間のノートを作らず、書かない。ボタンなら案内を出す', async () => {
  const v = FIRST({ ...TPLS, 'Daily/2027-01-14.md': 'x' }, { core: { folder: 'Daily' } }), was = JSON.stringify([...v.data]);
  for (const x of ['', '2027', '2027-W02']) await v.p.grow(x); assert.equal(v.tours, 0);
  await v.p.openDaily(); assert.equal(v.tours, 1); assert.equal(await v.p.makeSheet('2027'), false); assert.equal(v.tours, 2); assert.equal(await v.p.addPlan('2027'), false); assert.equal(v.tours, 3); await v.p.openPractice(); assert.equal(v.tours, 4);
  await v.workspace.openLinkText('2027-W02', 'Daily/2027-01-14.md'); assert.deepEqual(v.log, ['Obsidianへ 2027-W02']); assert.equal(v.tours, 4); // リンクはObsidianに任せる
  assert.equal(JSON.stringify([...v.data]), was); assert.deepEqual(v.saves, []);
  await v.p.decide(); assert.deepEqual(values(v.p), NEW_FEATURES);
});
test('配る Vault の印がある人は、初めての人として扱う。機能の初めの値は、保存してある設定に書いてなければオフ', async () => {
  const v = FIRST({ 'ホーム.md': HOME_BLOCK, [YEAR]: PLANNED }, { saved: { setup: 'new', count: 3 } }); v.p.settings = v.p.filledIn(v.p.saved); assert.equal(await v.p.undecided(), true); assert.deepEqual(values(v.p), NEW_FEATURES);
  v.p.settings.autoMake = true; for (const x of ['', '2027']) await v.p.grow(x); assert.deepEqual(v.log, []); assert.equal(v.p.filledIn({ setup: 'new', autoMake: true }).autoMake, true); assert.equal(v.p.filledIn({ count: 3 }).autoMake, true);
});
test('人がホームを開いたとき：初めての人には案内、前からの人は今の値を1回だけ保存する。日のノートを開いたときは、案内は出さない', async () => {
  const a = FIRST({}); await a.p.greet(false); assert.equal(a.tours, 0); await a.p.greet(true); assert.equal(a.tours, 1); assert.deepEqual(a.saves, []);
  for (const home of [true, false]) { const b = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); await b.p.greet(home); await b.p.greet(home); assert.equal(b.tours, 0); assert.equal(b.saves.length, 1); const s = b.saves[0]; assert.equal(s.setup, 'kept'); assert.equal(s.count, 3); assert.equal(s.forms.年, 'planner'); assert.deepEqual(values(b.p), { ...OLD_FEATURES, practiceSheet: true }); }
  for (const setup of ['chosen', 'closed', 'kept']) { const x = FIRST({}, { saved: { setup } }); await x.p.greet(true); assert.equal(x.tours, 0); assert.deepEqual(x.saves, []); }
  // 設定のファイルがなくても、ホームか「シート」のブロックがあれば前からの人。先に作る設定は、前の版の初めの値のまま。保存は、設定を変えるかノートを作るまでしない
  const c1 = FIRST({ 'ホーム.md': HOME_BLOCK }); await c1.p.greet(true); assert.deepEqual(c1.saves, []); await c1.p.saveSettings(); assert.deepEqual([c1.tours, c1.saves[0].setup, c1.saves[0].autoMake], [0, 'kept', true]);
  const c2 = FIRST({ [YEAR]: PLANNED }, { saved: { autoMake: false } }); await c2.p.greet(true); assert.deepEqual([c2.saves[0].autoMake, c2.saves[0].autoCopy], [false, true]);
});
test('保存する前から、前からの人にはプロジェクトとメモを出し、実践設定シートを使っていればオンにする', async () => {
  const v = FIRST({ [YEAR]: PLANNED, [DAY_OF('2027-01-14')]: '### 障害フィックス\n- x' }, { saved: { count: 3 } }); await v.p.loadSheets(); assert.deepEqual(values(v.p), { ...OLD_FEATURES, practiceSheet: true }); assert.deepEqual(v.saves, []);
  const early = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); early.workspace.layoutReady = false; await early.p.loadSheets(); await early.p.saveSettings(); assert.equal(early.p.settings.setup, ''); // ノートの一覧を読み終える前には決めない
});
test('案内の前に設定を変えた人：初めての人は印を付けて保存し、案内は出たまま。前からの人は、今の値と一緒に保存する', async () => {
  const v = FIRST({}); await v.p.change('myName', '僕'); assert.deepEqual([v.saves.length, v.saves[0].setup, v.saves[0].myName, v.saves[0].forms, v.saves[0].autoMake], [1, 'new', '僕', null, false]); assert.equal(await v.p.undecided(), true);
  await v.p.change('autoMake', true); assert.equal(v.saves.at(-1).autoMake, true); await v.p.setForm('週', 'off'); assert.deepEqual(v.saves.at(-1).forms, { 週: 'off' }); assert.equal((await v.p.choices()).forms.週, 'off'); assert.equal((await v.p.choices()).forms.日, 'planner'); await v.p.greet(true); assert.equal(v.tours, 1);
  const o = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); await o.p.change('showMemos', false); assert.deepEqual([o.saves[0].setup, o.saves[0].showMemos, o.saves[0].showProjects], ['kept', false, true]);
  const h = FIRST({}); await h.p.useHeading('Today'); assert.deepEqual([h.saves[0].setup, h.saves[0].heading], ['new', 'Today']);
  assert.deepEqual(c.DEFAULTS.goalHeadings, {}); await o.p.setGoalHeading('週', 'Goals'); assert.deepEqual(o.saves.at(-1).goalHeadings, { 週: 'Goals' }); assert.deepEqual(c.DEFAULTS.goalHeadings, {});
  await o.p.change('sheetFolder', '  '); assert.equal(o.saves.at(-1).sheetFolder, '01_計画'); // 空にしたら、初めの値に戻す
});
const TOUR = async (v, manual = false) => { const t = Object.create(PolarisPlanner.Tour.prototype), start = await v.p.choices(); Object.assign(t, { plugin: v.p, manual, contentEl: { empty() {} }, close() { return this.onClose(); } }); t.begin(start); return t; };
test('案内：始めるを押すと答えを1回で保存する。閉じると、途中で選んだものを捨てて初めの値を保存し、1回知らせる', async () => {
  const run = async (manual, act, saved = null) => { const v = FIRST({ [`日記/2027/01/2027-01-14.md`]: 'x' }, { pn: MY.all, saved }), was = JSON.stringify([...v.data]), t = await TOUR(v, manual); await act(t, v); assert.equal(JSON.stringify([...v.data]), was); assert.deepEqual(v.log, []); return v; };
  const pick = t => { t.v.forms.日 = 'planner'; t.v.showMemos = true; };
  const a = await run(false, async t => { pick(t); await t.finish(); }); assert.equal(a.saves.length, 1); assert.deepEqual([a.saves[0].setup, a.saves[0].forms.日, a.saves[0].showMemos], ['chosen', 'planner', true]); assert.equal(said.length, 0); assert.equal(await a.p.undecided(), false);
  const b = await run(false, async t => { pick(t); await t.close(); }); assert.equal(b.saves.length, 1); assert.deepEqual([b.saves[0].setup, b.saves[0].forms.日, b.saves[0].forms.年, b.saves[0].showMemos, b.saves[0].autoMake], ['closed', 'own', 'planner', false, false]); assert.deepEqual(said, ['設定の Polaris Planner でいつでも選べます']);
  const s = await run(false, async t => t.finish()); assert.equal(s.saves[0].setup, 'chosen'); assert.deepEqual(s.saves[0].forms, b.saves[0].forms); assert.equal(said.length, 1); // 何も変えずに進んだ人にも知らせる
  // 設定から開いた人が途中で閉じたら、何も変えない。外から設定が届いて閉じるときも、保存しない
  const kept = { setup: 'chosen', forms: ALL('own') }, m = await run(true, async t => { pick(t); await t.close(); }, kept); assert.deepEqual(m.saves, []); assert.equal(m.p.settings.forms.日, 'own'); assert.equal(said.length, 0);
  const l = await run(false, async t => { pick(t); t.leave(); await 0; }); assert.deepEqual(l.saves, []); assert.equal(said.length, 0);
  const f = await run(true, async t => { pick(t); await t.finish(); }, kept); assert.equal(f.saves[0].forms.日, 'planner'); assert.equal(f.saves[0].setup, 'chosen');
});
test('設定が外から届いたら取り込み、決まっていれば案内を閉じる。読めないものと、まだ決まっていないものでは閉じない', async () => {
  const run = async data => { const v = FIRST({}, { saved: { setup: 'new' } }); let left = 0; v.p.weekNumbers = () => {}; v.p.touring = { leave: () => { left++; } }; v.p.loadData = async () => data; await v.p.onExternalSettingsChange(); return [left, v.p.settings.setup, v.p.settings.showMemos, v.saves.length]; };
  assert.deepEqual(await run({ setup: 'chosen', forms: ALL('own'), showMemos: true }), [1, 'chosen', true, 0]); assert.deepEqual(await run({ setup: 'new', showMemos: true }), [0, 'new', true, 0]); assert.deepEqual(await run(null), [0, 'new', false, 0]);
});
test('形の行の説明：枚数、場所、型。替える設定の名前と、入れる型の場所', async () => {
  const tpl = { '型/日.md': '## 自分の日\n### 小\n', '型/週.md': '## 自分\n' }, v = FIRST({ ...tpl, '日記/2027/01/2027-01-14.md': 'x', '日記/2019/05/2019-05-01.md': 'x', '日記/週/2027-W02.md': 'x' }, { pn: MY.all, core: { folder: '', template: '型/標準' } }), row = async (kind, form, w = v) => { const x = await w.p.formInfo(kind, form); return [x.text, ...x.notes]; };
  assert.deepEqual(await row('日', 'own'), ['「日記」に2枚あります。型は「型/日」']); assert.deepEqual(await row('週', 'own'), ['「日記/週」に1枚あります。型は「型/週」']); assert.deepEqual(await row('月', 'own'), ['まだノートがありません', '型を決めていないので、新しいノートは白紙です']); assert.deepEqual(await row('四半期', 'own'), ['まだノートがありません。型は「型/期」', '型「型/期」が見つかりません']);
  const d = await row('日', 'planner'); assert.equal(d.length, 2); assert.match(d[1], /Periodic Notes/); assert.match(d[1], /「型\/日」/); assert.match(d[1], /「08_テンプレート\/デイリーノート」/); assert.deepEqual((await row('日', 'off')).length, 1);
  const s = FIRST({ ...tpl, ...TPLS }, { core: { folder: 'D', template: '型/日' } }), n = await row('日', 'planner', s); assert.match(n[1], /標準の「デイリーノート」/); assert.doesNotMatch(n[1], /下のボタンで/); assert.match(d[1], /下のボタンで型のファイルを作ってから/);
  const plug = FIRST(tpl, { saved: { dailyTemplate: '型/日' } }); assert.match((await row('日', 'planner', plug))[1], /この設定の「デイリーノートのテンプレート」/);
  const same = FIRST(TPLS, { core: { folder: '01_計画', format: c.DEFAULTS.dailyFormat, template: '08_テンプレート/デイリーノート' } }); assert.equal((await row('日', 'planner', same)).length, 1); // もうこのプラグインの型
});
test('形の行の知らせ：期間が読めない書式、Periodic Notes の日の型だけが空、このプラグインの形では作れない場所', async () => {
  const bad = { daily: { folder: '日記', format: 'MM-DD', template: '', enabled: true } }, v = FIRST({ '日記/01-14.md': 'x' }, { pn: bad }), i = await v.p.formInfo('日', 'own'); assert.match(i.notes.join(), /この書式からは期間が読めないので、目標を出せません/); assert.match(i.text, /1枚/);
  await v.p.decide(); assert.equal(v.p.formOf('日'), 'own'); // 読めない書式でも、ノートがあれば自分の形のまま
  const e = FIRST({ '型/標準.md': '## 自分' }, { pn: { daily: { folder: 'D', format: '', template: '', enabled: true } }, core: { folder: 'D', template: '型/標準' } }); for (const f of ['own', 'planner']) assert.match((await e.p.formInfo('日', f)).notes[0], /Periodic Notes の日の型が空/); assert.equal((await e.p.formInfo('日', 'own')).notes.length, 1);
  const u = FIRST({}, { pn: { weekly: { folder: '週', format: '[週]', enabled: true } }, saved: { setup: 'chosen', forms: ALL('planner') } }); assert.match((await u.p.formInfo('週')).notes[0], /作れません.*期間が読めません/); assert.deepEqual((await FIRST({}).p.formInfo('週', 'planner')).notes, []);
});
test('見出しを抜き出す：箇条書きの中の見出しと、リンクの名前。コードと、ノートの情報は読まない', () => {
  assert.deepEqual(c.headsOf('---\n# x: 1\n---\n# 題\n## ☀️ **朝**\n- #### 目標\n```\n# code\n```\n### [[a|b]]\n#タグ\n##  \n').map(x => [x.text, x.deep]), [['題', 1], ['☀️ 朝', 2], ['目標', 4], ['b', 3]]);
});
test('設定の画面：0.1.2 の項目が全部残り、案内と同じ言葉と値で出る', async () => {
  const v = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3, myName: '僕' } }), s = Object.create(PolarisPlanner.Settings.prototype); s.plugin = v.p; v.p.tab = s; s.update = () => {}; await v.p.decide();
  const all = s.getSettingDefinitions(), flat = all.flatMap(x => x.items || [x]), keys = flat.map(x => x.control?.key || x.id).filter(Boolean);
  for (const key of ['myName', 'sheetFolder', 'taskFolder', 'projectFolder', 'projectTemplate', 'memoFolder', 'autoMake', 'autoCopy', 'style', 'dailyFolder', 'dailyFormat', 'dailyTemplate', 'homePath', 'usualPath', 'isoWeek', 'heading', 'date']) assert.equal(keys.filter(k => k === key).length, 1, key);
  assert.equal(all[0].name, '案内をもう一度見る'); assert.deepEqual(all.map(x => x.heading).filter(Boolean).slice(0, 2), ['これから作るノートの形', '使う機能']); assert.deepEqual(all[1].items.map(x => x.name), ['日', '週', '月', '四半期', '年']); assert.deepEqual(all[2].items.map(x => x.id), ['frame', 'practiceSheet', 'autoMake', 'autoCopy', 'showProjects', 'showMemos']);
  assert.deepEqual([s.getControlValue('showMemos'), s.getControlValue('autoMake'), s.getControlValue('myName')], [true, true, '僕']); await s.setControlValue('showMemos', false); assert.equal(v.saves.at(-1).showMemos, false); assert.equal(s.getControlValue('showMemos'), false);
  let weeks = 0; v.p.weekNumbers = () => { weeks++; }; await s.setControlValue('isoWeek', true); assert.equal(weeks, 1); assert.equal(v.saves.at(-1).isoWeek, true);
});
test('実践設定シート：決まった場所に5つの欄で作り、2回目は同じノートを開く。期間のノートと取り違えない', async () => {
  const at = `01_計画/実践設定シート/${D} 実践設定シート.md`, v = FIRST({ [YEAR]: PLANNED }, { saved: { setup: 'chosen', forms: ALL('planner'), practiceSheet: true, ...OFFS } }); await v.p.openPractice(); await v.p.openPractice(); assert.deepEqual(v.log, [`作る ${at}`, `開く ${at}`, `開く ${at}`]);
  assert.deepEqual(c.headsOf(v.data.get(at)).map(x => x.text), ['障害コントラスト', '障害フィックス', '質問型アクション', '現実イメージング', '固定式ビジュアルリマインダー']); assert.doesNotMatch(v.data.get(at), /デイリータスク/);
  await v.p.loadSheets(); assert.equal(v.p.periodAt(at), null); assert.equal(v.p.dailyPath(), DAY_OF(D)); assert.equal(v.p.sheetList().filter(x => c.KINDS.includes(x.kind)).length, 1); assert.ok(!c.problems(v.p.sheetList(), D).some(x => x.sheet.file.path === at));
});
const PRACTICE_FIX = async (day, sheet, on = true, tpl) => { const at = `01_計画/実践設定シート/${D} 実践設定シート.md`, v = SYNC({ ...(day !== null && { [DAY_OF(D)]: day }), ...(sheet !== null && { [at]: sheet }), ...(tpl && { '型/日.md': tpl }) }); Object.assign(v.p.settings, { setup: 'chosen', forms: ALL('planner'), practiceSheet: on, ...(tpl && { dailyTemplate: '型/日' }) }); await v.p.sync(DAY_OF(D)); return { v, at, in: v.p.practiceIn, fix: v.p.practice.障害フィックス, ask: v.p.practice.質問型アクション }; };
test('実践設定シートの中身：日のノートに見出しがある日はそちら、なければ別のノート。オフなら読まない。ノートは書き換えない', async () => {
  const S1 = '## 障害フィックス\n- 別\n## 質問型アクション\n- 私は、8時に走るか？\n', got = async (...a) => { const x = await PRACTICE_FIX(...a); assert.ok(!x.v.log.some(l => /書く|作る/.test(l))); return [x.in, x.fix, x.ask]; };
  assert.deepEqual(await got('# 日記', S1), ['note', ['別'], ['私は、8時に走るか？']]); assert.deepEqual(await got('### 障害フィックス\n- 日\n', S1), ['day', ['日'], []]); assert.deepEqual(await got('### 障害コントラスト\n- \n', S1), ['day', [], []]);
  assert.deepEqual(await got('## デイリータスクの選択\n- [ ] a\n', S1), ['note', ['別'], ['私は、8時に走るか？']]); assert.deepEqual(await got(null, S1), ['note', ['別'], ['私は、8時に走るか？']]); assert.deepEqual(await got('# 日記', null), ['note', [], []]);
  assert.deepEqual(await got(null, null, true, '### 障害コントラスト\n- \n'), ['day', [], []]); // まだない日のノートの型に見出しがあれば、日のノートに書く人
  assert.deepEqual(await got('### 障害フィックス\n- 日\n', S1, false), ['', [], []]);
});
// 画面をまねた木に描いて、文を返す
class El2 { constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', cls: o.cls || '', kids: [] }); } add(t, o) { const e = new El2(t, o); this.kids.push(e); return e; } createDiv(o) { return this.add('div', o); } createSpan(o) { return this.add('span', o); } createEl(t, o) { return this.add(t, o); } addClass() {} setText(t) { this.text = t; } empty() { this.kids = []; } all() { return [this, ...this.kids.flatMap(k => k.all())]; } get texts() { return this.all().map(e => e.text).filter(Boolean); } press(t) { return this.all().find(e => e.tag === 'button' && e.text === t).onclick(); } }
const SCREEN = (v, Class = 'Home', more = {}) => { const h = Object.create(PolarisPlanner[Class].prototype), root = new El2('div'); v.p.rows ||= []; v.p.agenda ||= []; v.p.offer ||= []; v.p.practice ||= c.readPractice('').parts; v.p.minute = () => 600; v.p.app.vault.getConfig = () => ''; v.p.madeOn = () => D; Object.assign(v.p, { converts: () => false }); Object.assign(h, { plugin: v.p, app: v.p.app, containerEl: root, picture() {}, ...more }); return { h, root }; };
test('オンとオフ：プロジェクトの一覧、最近のメモ、実践設定シートは、オンのときだけホームに出る', async () => {
  const see = async (...on) => { const v = SYNC({ [DAY_OF(D)]: '# 日記', '04_メモ/a.md': 'メモの文', '02_プロジェクト/b.md': 'x' }); v.p.madeOn = () => D; Object.assign(v.p.settings, { setup: 'chosen', forms: ALL('planner'), ...NEW_FEATURES, ...Object.fromEntries(on.map(k => [k, true])) }); await v.p.sync(DAY_OF(D)); await v.p.loadSheets(); const { h, root } = SCREEN(v); h.render(); const t = root.texts; return [t.some(x => /プロジェクト/.test(x)), t.includes('最近のメモ'), t.includes('実践設定シートを書く')]; };
  assert.deepEqual(await see(), [false, false, false]); assert.deepEqual(await see('showProjects'), [true, false, false]); assert.deepEqual(await see('showMemos'), [false, true, false]); assert.deepEqual(await see('practiceSheet'), [false, false, true]);
});
test('実践設定シートをオフにすると、日のノートの「実践設定」のブロックも何も出さない', async () => {
  const see = async on => { const x = await PRACTICE_FIX('### デイリータスクの選択\n- [ ] a\n### 質問型アクション\n- \n', null, on); await x.v.p.loadSheets(); const { h, root } = SCREEN(x.v, 'Draft', { path: DAY_OF(D) }); h.render(); return root.texts; };
  assert.deepEqual(await see(true), ['質問の下書きを入れる（1件）']); assert.deepEqual(await see(false), []);
});
test('別のノートに書いた実践設定シートは、5つの欄ともホームに出る', async () => {
  const x = await PRACTICE_FIX('# 日記', '## 障害コントラスト\n- い\n## 障害フィックス\n- ろ\n## 質問型アクション\n- は\n## 現実イメージング\n- に\n## 固定式ビジュアルリマインダー\n- ほ\n'); await x.v.p.loadSheets(); const { h, root } = SCREEN(x.v); h.render(); for (const t of ['い', 'ろ', 'は', 'に', 'ほ', '実践設定シートを書く']) assert.equal(root.texts.filter(y => y === t).length, 1, t);
});
test('上げた人のホーム：選べるようになったことを1回出す。閉じると、もう出ない。選ぶと案内が開く', async () => {
  const TEXT = 'ノートの形と使う機能を選べるようになりました。デイリーノートの上に、今の目標の枠を出すこともできます。今の使い方のまま動いています', make = async setup => { const v = FIRST({ [YEAR]: PLANNED }, { saved: { setup, forms: ALL('planner') } }); await v.p.loadSheets(); const { h, root } = SCREEN(v); h.render(); return { v, h, root }; };
  const a = await make('kept'); assert.ok(a.root.texts.includes(TEXT)); await a.root.press('閉じる'); assert.equal(a.v.saves.at(-1).told, true); assert.equal(a.v.tours, 0); a.h.render(); assert.ok(!a.root.texts.includes(TEXT));
  const b = await make('kept'); await b.root.press('選ぶ'); assert.equal(b.v.tours, 1); assert.equal(b.v.saves.at(-1).told, true); for (const s of ['chosen', 'closed', 'new']) assert.ok(!(await make(s)).root.texts.includes(TEXT), s);
});
test('「ターゲット」のない自分の形のノート：目標の見出しを聞き、選ぶと期間ごとに覚えて、その下を目標として読む', async () => {
  const W = '日記/週/2027-W03.md', files = { [W]: '# 週\n## Goals\n- 走る\n## Memo\n- x\n' }, v = FIRST(files, { pn: MY.all, saved: { setup: 'chosen', forms: ALL('own') } }); await v.p.loadSheets(); const { h, root } = SCREEN(v); h.render();
  assert.ok(root.texts.some(t => /目標をどの見出しに書いていますか？/.test(t))); assert.deepEqual(root.all().filter(e => e.tag === 'button' && /^「/.test(e.text) && !/作る/.test(e.text)).map(e => e.text), ['「週」', '「Goals」', '「Memo」']);
  await root.press('「Goals」'); assert.deepEqual(v.p.settings.goalHeadings, { 週: 'Goals' }); await v.p.loadSheets(); assert.equal(v.p.read().plan.週.data.ターゲット.text, '走る'); h.render(); assert.ok(!root.texts.some(t => /どの見出し/.test(t))); assert.equal(v.data.get(W), files[W]);
  // このプラグインの形のノートと、見出しのないノートには聞かない
  for (const [text, form] of [['## Goals\n- a', 'planner'], ['白紙に書いた文', 'own'], ['## ターゲット\n- a', 'own']]) { const x = FIRST({ [W]: text, '01_計画/2027/03_週/2027-W02.md': text }, { pn: form === 'own' ? MY.all : undefined, saved: { setup: 'chosen', forms: ALL(form) } }); await x.p.loadSheets(); const s = SCREEN(x); s.h.render(); assert.ok(!s.root.texts.some(t => /どの見出し/.test(t)), text); }
});
const THEIR = { weekly: MY.all.weekly, monthly: MY.all.monthly }, READ = v => v.p.sheetList().map(x => [x.file.path, x.期間, x.own]), W3 = '日記/週/2027-W03.md'; // 自分の書式 gggg-[W]ww では、ISOの 2027-W02 の週が 2027-W03 になる
test('このプラグインの形の期間も、Periodic Notes が有効なら、その場所と名前で作り、読み、つなぐ。自分の形としては扱わない', async () => {
  const v = FIRST({ [YEAR]: PLANNED }, { pn: { weekly: { ...MY.all.weekly, template: '' }, monthly: MY.all.monthly }, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } });
  assert.equal(await v.p.makeSheet('2027-W02'), true); assert.equal(await v.p.makeSheet('2027-01'), true); assert.deepEqual(madeIn(v), [W3, '日記/月/2027年1月.md']);
  assert.match(v.data.get(W3), /^\[\[2027年1月\]\] \[\[2027-Q1\]\] \[\[2027\]\]\n[\s\S]*polaris-planner\nシート[\s\S]*\[\[2027-01-11\|1月11日（月）\]\]/); assert.match(v.data.get('日記/月/2027年1月.md'), /- \[\[2027-W03\]\]（1\/11〜1\/17）/);
  await v.p.loadSheets(); assert.deepEqual(READ(v), [[YEAR, '2027', false], ['日記/月/2027年1月.md', '2027-01', false], [W3, '2027-W02', false]].sort((a, b) => a[0].localeCompare(b[0], 'ja')));
  assert.deepEqual(v.p.periodAt(W3), { kind: '週', name: '2027-W02' }); assert.equal(v.p.cares(W3), true); assert.equal(v.p.linkName('2027-W02'), '2027-W03'); assert.equal(v.p.periodOf('2027-W03'), '2027-W02');
  const n = madeIn(v).length; await v.p.makeSheet('2027-W02'); assert.equal(madeIn(v).length, n); assert.equal(v.log.at(-1), `開く ${W3}`); // もうあれば、それを開く
  await v.workspace.openLinkText('2027-W04', '日記/月/2027年1月.md'); assert.ok(v.data.has('日記/週/2027-W04.md')); assert.match(v.data.get('日記/週/2027-W04.md'), /1月18日/);
  assert.deepEqual((await v.p.formInfo('週')).notes, []);
});
test('Periodic Notes の場所に自分の型があれば、このプラグインの形を選んでも、替えるまではその型で作る', async () => {
  const v = FIRST({ '型/週.md': '## 自分 {{title}}\n' }, { pn: THEIR, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } }); await v.p.makeSheet('2027-W02'); assert.equal(v.data.get(W3), '## 自分 2027-W03\n'); assert.match((await v.p.formInfo('週')).notes[0], /替えるまでは、その型で作ります/);
});
test('Periodic Notes の場所が無効か、期間のフォルダーと同じなら、作る場所は変わらない', async () => {
  const make = async weekly => { const v = FIRST({}, { pn: { weekly }, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } }); await v.p.makeSheet('2027-W02'); return [...madeIn(v), ...said]; }, usual = '01_計画/2027/03_週/2027-W02.md';
  assert.deepEqual(await make({ ...MY.all.weekly, enabled: false }), [usual]); assert.deepEqual(await make({ folder: '01_計画', format: 'GGGG/[03_週]/GGGG-[W]WW', enabled: true }), [usual]); assert.deepEqual(await make({ folder: '', format: '', enabled: true }), ['2027-W03.md']);
});
test('読む順番：期間のフォルダーの中が先。同じ期間のノートがないときだけ、Periodic Notes の場所を読む。上げた人が読めていたノートは、選び直しても読める', async () => {
  const A = '01_計画/2027/03_週/2027-W02.md', B = '日記/週/2027-W04.md', v = FIRST({ [A]: PLANNED, [W3]: PLANNED, [B]: PLANNED }, { pn: { weekly: { ...MY.all.weekly, template: '' } }, saved: { count: 3 } }), want = [[A, '2027-W02', false], [B, '2027-W03', false]];
  await v.p.greet(true); await v.p.loadSheets(); assert.equal(v.p.settings.forms.週, 'planner'); assert.deepEqual(READ(v), want); assert.equal(v.p.periodAt(W3), null);
  await v.p.setForm('日', 'off'); await v.p.loadSheets(); assert.deepEqual(READ(v), want); await v.p.choose(await v.p.choices(), 'chosen'); await v.p.loadSheets(); assert.deepEqual(READ(v), want); await v.p.setForm('週', 'planner'); await v.p.loadSheets(); assert.deepEqual(READ(v), want);
});
test('上げた人の作る場所：前の版で作れていた場所はそのまま。作れなかった場所なら Periodic Notes の場所', async () => {
  const run = async (weekly, W = '01_計画/2027/03_週/2027-W01.md') => { const v = FIRST({ [W]: PLANNED, [YEAR]: PLANNED }, { pn: { weekly }, saved: { count: 3, ...OFFS } }); await v.p.greet(true); const ok = await v.p.makeSheet('2027-W02'); return [ok, ...madeIn(v)]; };
  assert.deepEqual(await run({ folder: '', format: '', enabled: true }), [true, '01_計画/2027/03_週/2027-W02.md']); assert.deepEqual(await run({ ...MY.all.weekly, template: '' }), [true, W3]);
  assert.deepEqual(await run({ folder: '01_計画/週', format: 'gggg-[W]ww', enabled: true }, '01_計画/週/2027-W01.md'), [false]); // 前の版が名前のとおり（ISOの週）に読んでいたフォルダーに、ずれた名前を足すと取り違える
});
test('上げた人のリンク：前の版が書いた ISO の名前のままつながり、新しく書くリンクは場所まで書いて取り違えない', async () => {
  const M = '01_計画/2027/02_月/2027-01.md', v = FIRST({ [YEAR]: PLANNED, [M]: BLOCK + EMPTY('- [[2027-W02]]\n\t- 仕事：a\n'), '01_計画/2027/03_週/2027-W01.md': PLANNED }, { pn: { weekly: { ...MY.all.weekly, template: '' } }, saved: { count: 3, ...OFFS } }); await v.p.greet(true); await v.p.loadSheets();
  await v.workspace.openLinkText('2027-W02', M); assert.deepEqual(madeIn(v), [W3]); assert.equal(v.log.at(-1), `開く ${W3}`); assert.equal(v.p.linkName('2027-W02'), '日記/週/2027-W03'); assert.equal(v.p.periodOf('日記/週/2027-W03'), '2027-W02'); assert.equal(v.p.linkName('2027-W01'), '2027-W01');
});
test('ノートを先に作る：Periodic Notes の場所にもう1枚作らず、消したノートを作り直さない', async () => {
  const v = FIRST({ ...TPLS, [YEAR]: PLANNED }, { pn: { weekly: { ...MY.all.weekly, template: '' } }, saved: { setup: 'chosen', forms: { ...ALL('planner'), 日: 'off' }, autoMake: true, autoCopy: false } }), weeks = () => madeIn(v).filter(x => /日記\/週/.test(x));
  await v.p.grow(''); const n = weeks(); assert.deepEqual(n, ['2027-W02', '2027-W03', '2027-W04', '2027-W05'].map(x => `日記/週/${x}.md`)); said.length = 0; await v.p.grow(''); assert.deepEqual(weeks(), n); assert.deepEqual(said, []); v.vault.remove(W3); await v.p.grow(''); assert.deepEqual(weeks(), n); assert.equal(v.data.has(W3), false);
});
test('年のノートを Periodic Notes の場所に置く人：目標を作るボタンと、欄を足すボタンが、その場所のノートに効く', async () => {
  const pn = { yearly: { folder: '年', format: 'YYYY[年]', enabled: true } }, v = FIRST({ '年/2027年.md': '家計' }, { pn, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } }); await v.p.loadSheets(); assert.equal(v.p.usedYear('2027'), 'here'); assert.equal(await v.p.addPlan('2027'), true); assert.match(v.data.get('年/2027年.md'), /^家計\n\n```polaris-planner\nシート/);
  const w = FIRST({ 'ほか/2027.md': 'x' }, { pn, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } }); await w.p.loadSheets(); assert.equal(w.p.usedYear('2027'), ''); assert.equal(await w.p.makeSheet('2027'), true); assert.deepEqual(madeIn(w), ['年/2027年.md']);
});
test('上げた人の日の型：ファイルがなければ、前の版の内蔵の型で作り続ける。日の形を選び直したら新しい型。ほかの期間を変えただけなら前のまま', async () => {
  const mark = { [DAY_OF('2027-01-14')]: '```polaris-planner\n今日\n```\n', [YEAR]: PLANNED }, make = async (act = () => {}, files = mark) => { const v = FIRST(files, { saved: { count: 3, ...OFFS } }); await v.p.greet(true); await act(v); await v.p.openDaily(); return [v.data.get(DAY_OF(D)), v]; }, old = x => /polaris-planner\n今日/.test(x) && c.headsOf(x).some(h => h.text === '障害コントラスト');
  const [kept, v] = await make(); assert.ok(old(kept)); assert.equal(v.p.value('practiceSheet'), true); assert.ok(old((await make(x => x.p.setForm('週', 'off')))[0])); assert.ok(old((await make(async x => x.p.choose(await x.p.choices(), 'chosen')))[0]));
  assert.equal((await make(async x => { await x.p.setForm('日', 'own'); await x.p.setForm('日', 'planner'); }))[0], c.TEMPLATES[c.DEFAULTS.dailyTemplate].replace('{{date:GGGG-[W]WW}}', '2027-W02')); assert.ok(!old((await make(async x => x.p.choose(await x.p.choices(), 'chosen', ['日'])))[0]));
  assert.ok(!old((await make(undefined, { ...mark, ...TPLS }))[0])); // 型のファイルがあれば、それを使う
  const n = FIRST({}, { saved: { setup: 'closed', forms: ALL('planner') } }); await n.p.openDaily(); assert.ok(!old(n.data.get(DAY_OF(D)))); // 新しく入れた人
  const cards = await FIRST({}).p.dayCards(); assert.deepEqual(cards.planner.heads.map(x => x.text), ['頭の中を書き出す', '今日の予定', '今日の記録', '夜のひとこと']);
  assert.deepEqual([c.oldWay({ setup: '' }, '日'), c.oldWay({ setup: 'kept', asBefore: ['日'] }, '日'), c.oldWay({ setup: 'kept', asBefore: ['日'] }, '週'), c.oldWay({ setup: 'chosen', asBefore: [] }, '日'), c.oldWay({ setup: 'new' }, '日')], [true, true, false, false, false]); assert.equal(c.builtIn('ない.md', { setup: '' }), null);
});
test('案内で日のカードを押し直した人は、新しい型を選んだ人。押さずに終えれば前のまま', async () => {
  for (const [click, want] of [[false, true], [true, false]]) { const v = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); await v.p.greet(true); const t = await TOUR(v, true); if (click) t.pickDay('planner'); await t.finish(); assert.equal(c.oldWay(v.p.settings, '日'), want); assert.equal(c.oldWay(v.p.settings, '週'), true); }
});
test('目標の見出しの選び直し：選んだ期間だけ、行に名前が出る。選び直すと忘れて、ホームでもう一度聞く', async () => {
  const v = FIRST({ [W3]: '## **Goals**\n- 走る\n' }, { pn: MY.all, saved: { setup: 'chosen', forms: ALL('own'), goalHeadings: { 週: '**Goals**', 月: 'M' } } }); assert.equal((await v.p.formInfo('週')).goal, '目標は「Goals」から読んでいます'); assert.equal((await v.p.formInfo('年')).goal, ''); assert.equal((await v.p.formInfo('週', 'planner')).goal, '');
  await v.p.forgetGoalHeading('週'); assert.deepEqual(v.saves.at(-1).goalHeadings, { 週: null, 月: 'M' }); await v.p.loadSheets(); const { h, root } = SCREEN(v); h.render(); assert.ok(root.texts.some(x => /目標をどの見出しに/.test(x))); assert.equal((await v.p.formInfo('週')).goal, '次にホームを開いたとき、もう一度聞きます');
});
test('期間のフォルダーの中の、週の始まりが日曜の名前：上げた人は前の版と同じに名前のとおり、選び直した人は Periodic Notes の週として読む', async () => {
  const A = '01_計画/週/2027-W03.md', v = FIRST({ [A]: PLANNED }, { pn: { weekly: { folder: '01_計画/週', format: 'gggg-[W]ww', enabled: true } }, saved: { count: 3, ...OFFS } }); await v.p.greet(true); await v.p.loadSheets(); assert.deepEqual(READ(v), [[A, '2027-W03', false]]);
  await v.p.setForm('週', 'planner'); await v.p.loadSheets(); assert.deepEqual(READ(v), [[A, '2027-W02', false]]); assert.deepEqual(v.p.settings.asBefore, ['年', '四半期', '月', '日']);
});
test('案内で形を変えた期間は、前の版のままをやめる。変えなかった期間は続ける', async () => {
  const v = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); await v.p.greet(true); const x = await v.p.choices(); x.forms.月 = 'off'; await v.p.choose(x, 'chosen'); assert.deepEqual(v.saves.at(-1).asBefore, ['年', '四半期', '週', '日']); assert.deepEqual(c.DEFAULTS.asBefore, []);
});
test('上げた人の Periodic Notes の場所には、自動では作らず、書かない。押したときだけ作る。自分の型のノートに、見出しがないとは言わない', async () => {
  const W = '日記/週/2027-W04.md', own = '## ターゲット\n- 走る\n', files = { ...TPLS, [YEAR]: PLANNED, '01_計画/2027/03_週/2027-W08.md': PLANNED, [W3]: BLOCK + EMPTY('- \n'), [W]: own, '型/週.md': own }, v = FIRST(files, { pn: { weekly: MY.all.weekly }, saved: { count: 3 } });
  await v.p.greet(true); assert.equal(v.p.settings.forms.週, 'planner'); for (const x of ['', '2027-W02', '2027-01']) await v.p.grow(x); assert.equal(v.data.get(W3), files[W3]); assert.equal(madeIn(v).some(x => /日記/.test(x)), false); assert.ok(madeIn(v).some(x => /01_四半期/.test(x)));
  await v.p.loadSheets(); assert.ok(!c.problems(v.p.sheetList(), D).some(x => x.sheet.file.path === W)); assert.equal(await v.p.makeSheet('2027-W05'), true); assert.ok(v.data.has('日記/週/2027-W06.md'));
  // 新しく入れて、「ノートを先に作る」を自分でオンにした人には、作って、つなぐ
  const n = FIRST(files, { pn: { weekly: { ...MY.all.weekly, template: '' } }, saved: { setup: 'chosen', forms: ALL('planner'), autoMake: true } }); await n.p.grow('2027-W02'); assert.match(n.data.get(W3), /\[\[2027-01-11/); assert.ok(madeIn(n).some(x => /日記\/週/.test(x)));
});

/* ---- 0.2.0 の見直しで直したところ ---- */
const settled = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };
const OUT = (v, data) => { v.p.weekNumbers = () => {}; v.p.loadData = async () => structuredClone(data); return v.p.onExternalSettingsChange(); }; // ほかの端末の設定が届いた
test('日のノートを使わない人、まだ選んでいない人、書式から日付が読めない人：チェックもタスクも書き換えず、予定も画面に出さない', async () => {
  const TASK = '---\n状態: 完了\n完了日: 2027-01-15\n進んだ量: 3\n自動で入れた量: 3\n---\n本文', run = async (note, set, { at = DAY_OF(D), task = TASK, base, core, saved = {} } = {}) => { const v = SYNC({ [at]: note, [MEMO]: task }); if (core) v.p.app.internalPlugins.getEnabledPluginById = () => ({ options: core }); v.p.saved = saved; Object.assign(v.p.settings, set); if (base !== undefined) v.p.remember(D, MEMO, base, '予'); await v.p.loadSheets(); await v.p.sync(at); return [v.log, v.p.rows.length + v.p.agenda.length + v.p.offer.length, v]; };
  const both = async (set, opt) => { for (const [x, task, base] of [[' ', TASK], ['x', '---\n状態: これから\n---\n'], [' ', TASK, true]]) { const [log, shown] = await run(LINE(x), set, { ...opt, task, base }); assert.deepEqual([log, shown], [[], 0], JSON.stringify([set, x])); } };
  await both({ setup: 'new' }); await both({ setup: 'chosen', forms: { ...ALL('planner'), 日: 'off' } }); await both({ setup: '' }, { saved: null });
  for (const forms of [ALL('own'), ALL('planner')]) await both({ setup: 'chosen', forms }, { at: '日記/2027-01.md', core: { folder: '日記', format: 'YYYY-MM' } });
  // 自分の形のままの人と、このプラグインの形の人の連動は残す
  for (const set of [{ setup: 'chosen', forms: ALL('own') }, { setup: 'kept', forms: ALL('planner') }, {}]) { const [log, shown, v] = await run(LINE(' '), set); assert.deepEqual(log, [`書く ${DAY_OF(D)}`]); assert.ok(shown > 0); assert.equal(v.data.get(DAY_OF(D)), LINE('x')); }
  // 画面が古いまま押しても、日のノートには書かない
  const [, , v] = await run(LINE(' '), { setup: 'chosen', forms: ALL('own') }, { task: '---\n状態: これから\n---\n' }), row = v.p.agenda[0]; v.p.settings.forms = { ...ALL('own'), 日: 'off' }; v.log.length = 0; await v.p.finishRow({ ...row, key: '' }, true); v.data.set(DAY_OF(D), '### デイリータスクの選択\n- [ ] a\n'); const press = () => v.p.finish({ file: v.vault.getFileByPath(DAY_OF(D)), plain: '文字：a' }, true); await press(); assert.deepEqual(v.log, []); v.p.settings.forms = ALL('own'); await press(); assert.equal(v.log.length, 1);
});
test('質問の下書きを入れるボタンは、日のノートを使わない人には出さず、押すまでに変わっていれば書かない', async () => {
  const x = await PRACTICE_FIX('### デイリータスクの選択\n- [ ] a\n### 質問型アクション\n- \n', null); await x.v.p.loadSheets(); const { h, root } = SCREEN(x.v, 'Draft', { path: DAY_OF(D) }); h.render(); const b = root.all().find(e => e.tag === 'button'); x.v.p.settings.forms = { ...ALL('planner'), 日: 'off' }; x.v.log.length = 0; await b.onclick(); assert.deepEqual(x.v.log, []); h.render(); assert.deepEqual(root.texts, []);
});
test('設定のファイルがまだない前からの人：ホームを開いただけでは保存せず、ノートを先に作らない。あとから届いた設定を使う', async () => {
  const files = { ...TPLS, 'ホーム.md': HOME_BLOCK, [YEAR]: PLANNED }, v = FIRST(files); await v.p.greet(true); for (const x of ['', '2027', '2027-W02']) await v.p.grow(x); assert.deepEqual([v.log, v.saves, v.tours], [[], [], 0]);
  await OUT(v, { setup: 'chosen', forms: ALL('own'), ...OFFS }); await v.p.greet(true); await v.p.grow(); assert.deepEqual([v.log, v.saves, v.p.formOf('週')], [[], [], 'own']);
  // ノートを作るボタン、日のノート、リンク、設定、案内のどれかで、初めて保存する
  for (const [act, n] of [[p => p.makeSheet('2027-Q1'), 1], [p => p.openDaily(), 1], [p => p.change('showMemos', false), 1], [async p => p.choose(await p.choices(), 'chosen'), 1], [p => p.setForm('週', 'off'), 1]]) { const w = FIRST(files); await act(w.p); assert.equal(w.saves.length, n, String(act)); assert.ok(/kept|chosen/.test(w.saves[0].setup)); assert.ok(w.saves[0].asBefore.includes('年')); const m = w.log.length; await w.p.grow(); assert.ok(w.log.length > m); }
  const l = FIRST(files); await l.workspace.openLinkText('2027-Q1', YEAR); assert.equal(l.saves.length, 1); const h = FIRST(files); await h.workspace.openLinkText('メモ', YEAR); assert.equal(h.saves.length, 0);
  // もうある今日のノートを開くだけなら、保存しない
  const o = FIRST({ ...files, [DAY_OF(D)]: 'x' }); await o.p.openDaily(); assert.deepEqual([o.log, o.saves], [[`開く ${DAY_OF(D)}`], []]);
  // 設定が1つでも保存してあれば、前の版のまま先に作る
  const s = FIRST(files, { saved: { count: 3 } }); await s.p.greet(true); await s.p.grow(); assert.equal(s.saves.length, 1); assert.equal(madeIn(s).length, 18);
});
test('先に作る・写すの途中で設定が変わるかプラグインが止まったら、次の1枚の手前で止める', async () => {
  const files = { ...TPLS, [YEAR]: PLANNED }, set = { setup: 'chosen', forms: ALL('planner'), autoMake: true, autoCopy: true }, make = () => { const v = FIRST(files, { saved: set }); return v; };
  for (const [name, stop] of [['オフが届く', v => OUT(v, { ...set, autoMake: false })], ['自分で切る', v => v.p.change('autoMake', false)], ['止まる', v => { v.p._loaded = false; }]]) { const v = make(), create = v.vault.create; let n = 0; v.vault.create = async (...a) => { const f = await create(...a); if (++n === 1) await stop(v); return f; }; await v.p.grow(); assert.equal(madeIn(v).length, 1, name); assert.deepEqual(said.filter(x => /作れません/.test(x)), []); }
  // 型を読んでいるあいだに、使わないが届いた
  const r = make(), read = r.vault.read; let hit = false; r.vault.read = async f => { const t = await read(f); if (!hit && /08_/.test(f.path)) { hit = true; await OUT(r, { ...set, forms: ALL('off') }); } return t; }; await r.p.grow(); assert.deepEqual(madeIn(r), []); assert.ok(hit);
  // 写す先を読んでいるあいだと、書く直前に、自分の形が届いた
  const Q = '01_計画/2027/01_四半期/2027-Q1.md', up = { ...TPLS, [YEAR]: BLOCK + EMPTY('- [[2027-Q1]]\n\t- 仕事：売上\n', '### 仕事\n\n- [ ] a\n'), [Q]: BLOCK + EMPTY('- [[2027-01]]\n\t- 仕事：x\n') };
  for (const at of ['read', 'process']) { const w = FIRST(up, { saved: { ...set, autoMake: false } }), was = w.vault[at]; let done = false; w.vault[at] = async (f, ...a) => { const go = async () => { if (!done && f.path === Q) { done = true; await OUT(w, { ...set, autoMake: false, autoCopy: false, forms: ALL('own') }); } }; if (at === 'process') await go(); const t = await was(f, ...a); if (at === 'read') await go(); return t; }; await w.p.loadSheets(); done = false; await w.p.grow('2027-Q1'); assert.ok(done, at); assert.equal(w.data.get(Q), up[Q], at); }
});
test('設定の保存が重なっても、どちらの変更も残り、最後の保存と画面の値が同じ。保存が終わる順が逆でも変わらない', async () => {
  const slow = v => { let n = 0; v.p.saveData = async x => { const at = n++; for (let i = 0; i < (at ? 1 : 9); i++) await new Promise(r => setImmediate(r)); v.saves.push(structuredClone(x)); }; return v; };
  const v = slow(FIRST({}, { saved: { setup: 'chosen', forms: ALL('planner') } })); await Promise.all([v.p.setForm('週', 'off'), v.p.setForm('月', 'own'), v.p.setGoalHeading('月', 'G'), v.p.setGoalHeading('年', 'Y'), v.p.change('showMemos', true), v.p.useHeading('Today')]);
  const last = v.saves.at(-1); assert.deepEqual([last.forms.週, last.forms.月, last.goalHeadings, last.showMemos, last.heading], ['off', 'own', { 月: 'G', 年: 'Y' }, true, 'Today']); assert.deepEqual(v.p.settings, last);
  // 保存しているあいだに届いた設定は、保存のあとに読む。画面の値は、ファイルにある物と同じになる
  const w = slow(FIRST({}, { saved: { setup: 'chosen', forms: ALL('planner') } })); w.p.weekNumbers = () => {}; w.p.loadData = async () => structuredClone(w.disk || w.saves.at(-1)); const a = w.p.setForm('週', 'off'), b = w.p.onExternalSettingsChange(); await Promise.all([a, b]); assert.deepEqual(w.p.settings.forms, w.saves.at(-1).forms); assert.equal(w.p.settings.forms.週, 'off');
  // 届いた設定を読んでいるあいだに保存しても、画面の値とファイルが食い違わない
  let disk = { setup: 'chosen', forms: { ...ALL('planner'), 月: 'own' } }; const z = FIRST({}, { saved: { setup: 'chosen', forms: ALL('planner') } }); z.p.weekNumbers = () => {}; z.p.saveData = async x => { disk = structuredClone(x); }; z.p.loadData = async () => { const x = structuredClone(disk); await settled(); return x; }; await Promise.all([z.p.onExternalSettingsChange(), z.p.setForm('週', 'off')]); assert.deepEqual(z.p.settings.forms, disk.forms); assert.deepEqual([disk.forms.月, disk.forms.週], ['own', 'off']);
  z.p.saveData = async x => { await settled(2); disk = structuredClone(x); }; z.p.loadData = async () => { const x = structuredClone(disk); await settled(9); return x; }; await Promise.all([z.p.setForm('年', 'off'), z.p.onExternalSettingsChange()]); assert.deepEqual(z.p.settings.forms, disk.forms); assert.equal(disk.forms.年, 'off'); // 逆の順
});
test('案内：変えた物だけを保存する。開いているあいだに届いた設定は、触っていない欄に入る', async () => {
  const saved = { setup: 'kept', forms: ALL('planner'), frame: true, showMemos: false }, v = FIRST({}, { saved }), t = await TOUR(v, true); let drawn = 0; t.draw = () => { drawn++; }; v.p.touring = t; t.v.forms.月 = 'own';
  await OUT(v, { ...saved, forms: { ...ALL('planner'), 週: 'off' }, frame: false, count: 5 }); assert.deepEqual([t.v.forms.週, t.v.forms.月, t.v.frame, drawn > 0, v.p.touring === t], ['off', 'own', false, true, true]);
  await t.finish(); const s = v.saves.at(-1); assert.deepEqual([s.setup, s.forms, s.frame, s.count], ['chosen', { ...ALL('planner'), 週: 'off', 月: 'own' }, false, 5]);
  // 案内を開いているあいだに設定の画面で変えた物も、戻さない
  const o = FIRST({}, { saved }), q = await TOUR(o, true); await o.p.change('showMemos', true); await o.p.setForm('週', 'off'); q.v.forms.日 = 'own'; await q.finish(); assert.deepEqual([o.saves.at(-1).showMemos, o.saves.at(-1).forms], [true, { ...ALL('planner'), 週: 'off', 日: 'own' }]);
  // まだ決めていない人の案内を閉じる：届いていた値を戻さず、決まっていない期間の値だけを入れる
  const n = FIRST({}, { saved: { setup: 'new' } }); n.p.settings = n.p.filledIn(n.p.saved); const x = await TOUR(n); x.draw = () => {}; n.p.touring = x; x.v.forms.月 = 'own'; await OUT(n, { setup: 'new', forms: { 週: 'off' }, frame: false }); await x.close(); assert.deepEqual([n.saves.at(-1).setup, n.saves.at(-1).forms, n.saves.at(-1).frame], ['closed', { ...ALL('planner'), 週: 'off' }, false]);
});
test('設定を保存できなければ、画面の値を変えず、案内を閉じない。読めなかった設定では、自動で作らず、書かず、保存しない', async () => {
  const v = FIRST({ ...TPLS }, { saved: { setup: 'new' } }), t = await TOUR(v); let closed = 0; t.close = () => { closed++; }; t.v.autoMake = true; v.p.saveData = async () => { throw Error('いっぱい'); };
  await t.finish(); assert.deepEqual([closed, t.done, v.p.settings.setup, v.p.settings.forms], [0, false, 'new', null]); assert.ok(said.some(x => /保存できませんでした/.test(x))); v.p.saveData = async x => { v.saves.push(x); }; await t.finish(); assert.deepEqual([closed, v.saves.length, v.p.settings.setup], [1, 1, 'chosen']);
  const u = FIRST({ ...TPLS, 'ホーム.md': HOME_BLOCK, [YEAR]: PLANNED, [DAY_OF(D)]: LINE(' '), [MEMO]: '---\n状態: 完了\n---\n' }, { saved: {} }); u.p.unread = 'd/data.json'; u.p.manifest = { dir: 'd' }; u.p.app.vault.adapter = { copy: async () => {} }; u.p.rows = []; u.workspace.trigger = () => {};
  await u.p.greet(true); await u.p.grow(); await u.p.sync(DAY_OF(D)); assert.deepEqual([u.log, u.saves], [[], []]); await u.p.change('count', 4); assert.equal(u.saves.length, 1); await u.p.grow(); assert.ok(madeIn(u).length > 5);
});
test('上げた人が、ホームより先に設定から案内を開いて何も変えずに終えても、前の版の動きが残る', async () => {
  for (const saved of [{ count: 3 }, null]) { const pn = { weekly: MY.all.weekly }, v = FIRST({ ...TPLS, 'ホーム.md': HOME_BLOCK, [YEAR]: PLANNED, '01_計画/2027/03_週/2027-W08.md': PLANNED }, { pn, saved }), t = await TOUR(v, true); await t.finish(); const s = v.saves.at(-1); assert.equal(v.saves.length, 1); assert.deepEqual([s.setup, s.asBefore, s.practiceSheet, s.autoMake], ['chosen', c.KINDS, false, true]); await v.p.grow(); assert.ok(!madeIn(v).some(x => /日記/.test(x))); }
});
test('上げた人：期間のフォルダーの外の年のノートを見つけても、先に作らず、書かない。無効にした Periodic Notes の期間の場所は使わない', async () => {
  const W = '01_計画/2027/03_週/2027-W02.md', files = { ...TPLS, '年/2027.md': PLANNED, [W]: BLOCK + EMPTY('- \n') }, pn = { yearly: { folder: '年', format: 'YYYY', enabled: true } }, v = FIRST(files, { pn, saved: { count: 3 } }); await v.p.greet(true); for (const x of ['', '2027', '2027-W02']) await v.p.grow(x); assert.deepEqual(v.log, []);
  const y = FIRST({ ...files, '01_計画/2026/2026.md': PLANNED }, { pn, saved: { count: 3 } }); await y.p.greet(true); for (const x of ['', '2027-W02']) await y.p.grow(x); assert.equal(y.data.get(W), files[W]);
  await v.p.setForm('年', 'planner'); await v.p.grow(); assert.ok(madeIn(v).length > 5); // 選び直した人には作る
  const off = { weekly: { folder: '日記/週', format: 'YYYY-[週]WW', template: '型/週', enabled: false } }, u = FIRST({ ...TPLS, [YEAR]: PLANNED }, { pn: off, saved: { count: 3 } }); await u.p.greet(true); await u.p.grow(); assert.ok(!madeIn(u).some(x => /週/.test(x))); assert.ok(madeIn(u).some(x => /02_月/.test(x))); assert.equal(await u.p.makeSheet('2027-W02'), true); assert.ok(u.data.has(W));
  const n = FIRST({ ...TPLS, '型/週.md': '自分' }, { pn: { weekly: { folder: '01_計画/別', format: 'GGGG-[W]WW', template: '型/週', enabled: false } }, saved: { setup: 'chosen', forms: ALL('planner'), ...OFFS } }); await n.p.makeSheet('2027-W02'); assert.deepEqual(madeIn(n), [W]); assert.match(n.data.get(W), /シート/);
});
test('目標を写す相手は、フォルダーまで見て決める。前の年の同じ名前の週の目標を、今年に入れない', async () => {
  const pn = { weekly: { folder: '週別', format: 'GGGG/[W]WW', enabled: true } }, M = y => `01_計画/${y}/02_月/${y}-01.md`, W = '週別/2027/W02.md', m = (link, goal) => BLOCK + EMPTY(`- [[${link}]]：仕事：${goal}\n`, '### 仕事\n\n- [ ] a\n'), run = async (a, b, more = {}) => { const files = { '01_計画/2026/2026.md': PLANNED, [YEAR]: PLANNED, [M(2026)]: m(a, '古い'), ...(b && { [M(2027)]: m(b, '今年') }), [W]: BLOCK + EMPTY('- [[2027-01-11]]：x\n'), ...more }, v = FIRST(files, { pn, saved: { setup: 'chosen', forms: ALL('planner'), autoMake: false, autoCopy: true } }); await v.p.grow('2027-W02'); await v.p.loadSheets(); const list = v.p.sheetList(), up = c.above(list.find(x => x.file.path === W), list); return [/古い/.test(v.data.get(W)), /今年/.test(v.data.get(W)), up?.sheet.期間 || '']; };
  assert.deepEqual(await run('週別/2026/W02', '週別/2027/W02'), [false, true, '2027-01']); assert.deepEqual(await run('W02', null), [false, false, '']); assert.deepEqual(await run('W02', 'W02', { '週別/2026/W02.md': PLANNED }), [false, false, '']); assert.deepEqual(await run('2026/W02', '2027/W02'), [false, true, '2027-01']);
});
test('目標を足すのは、見出しの範囲の中だけ。箇条書きの見出しは字下げが戻ったら終わり、コードブロックの中には書かない', () => {
  const add = (t, heading = 'Goals', heads = false) => c.addGoals(t, [{ group: '', text: 'a' }], { heads, heading }), read = t => c.parseSheet(t, { heading: 'Goals' }).ターゲット.lines;
  const t1 = '- #### Goals\n  - 書く\n- 来週の予定\n  - [ ] \n- 買い物\n'; assert.equal(add(t1), '- #### Goals\n  - 書く\n  - [ ] a\n- 来週の予定\n  - [ ] \n- 買い物\n'); assert.deepEqual(read(t1), ['書く']); assert.equal(add('- #### Goals\n- 来週\n  - [ ] \n'), '- #### Goals\n\t- [ ] a\n- 来週\n  - [ ] \n');
  assert.equal(add('\t- #### Goals\n\t\t- \n\t- 次\n\t\t- \n'), '\t- #### Goals\n\t\t- [ ] a\n\t- 次\n\t\t- \n');
  const code = '## Goals\n\n```\n- [ ] \n### 例\n```\n\n## 次\n- \n'; for (const heads of [false, true]) { const x = add(code, 'Goals', heads); assert.match(x, /```\n- \[ \] \n### 例\n```\n\n?- \[ \] a\n/); assert.deepEqual(c.parseSheet(x, { heading: 'Goals' }).ターゲット.lines, ['a']); }
  const nest = '## Goals\n\n````md\n```\n- [ ] \n```\n- [ ] \n````\n'; assert.ok(add(nest).startsWith(nest.trimEnd())); const open = '## Goals\n\n- [ ] \n\n```\n- [ ] \n'; assert.equal(add(open), open.replace('- [ ] ', '- [ ] a')); assert.equal(add('## Goals\n\n```\n- [ ] \n'), '## Goals\n- [ ] a\n\n```\n- [ ] \n');
  assert.equal(c.addHeads('## ターゲット\n\n```\n### 仕事\n```\n\n## 次\n', ['仕事']).match(/### 仕事/g).length, 2); assert.equal(c.addGoals('## ターゲット\n\n### 仕事\n\n- [ ] \n\n### 重要度チェック\n\n- [ ] \n', [{ group: '', text: 'z' }, { group: '仕事', text: 'a' }]).split('### 重要度チェック')[1], '\n\n- [ ] \n'); // 読む側が終わりと見る見出しで、書く側も終わる
});
test('自分の型で作るときは、見出しを置き換えず、リンクも足さない。上げた人の期間のフォルダーの中は、前の版のまま', async () => {
  const T = '[[2027-W02]]\n## ターゲット\n\n### 旅行\n\n- [ ] \n\n## リバースプランニング\n\n- \n', files = { [YEAR]: PLANNED, '型/月.md': T, '01_計画/2026/02_月/2026-12.md': PLANNED }, ours = { folder: '01_計画', format: 'YYYY/[02_月]/YYYY-MM' }, run = async (place, saved) => { const v = FIRST(files, { pn: { monthly: { ...place, template: '型/月', enabled: true }, weekly: MY.all.weekly }, saved }); await v.p.greet(true); assert.equal(await v.p.makeSheet('2027-01'), true); return v.data.get(madeIn(v)[0]); }, on = { setup: 'chosen', forms: ALL('planner'), autoMake: true };
  assert.equal(await run({ folder: '日記/月', format: 'YYYY年M月' }, on), T); assert.equal(await run(ours, on), T); assert.match(await run(ours, { count: 3 }), /### 仕事/);
});
const PF = ['障害コントラスト', '障害フィックス', '質問型アクション', '現実イメージング', '固定式ビジュアルリマインダー'], hasPractice = t => PF.some(k => c.readPractice(t).at[k]), LEFT = '型「08_テンプレート/デイリーノート」に実践設定シートの欄が残っています。型から消すと、次のノートから入りません';
const UPDAY = { [DAY_OF('2027-01-14')]: '```polaris-planner\n今日\n```\n', [YEAR]: PLANNED }, OLD_FILE = { '08_テンプレート/デイリーノート.md': '```polaris-planner\n今日\n```\n\n### 障害コントラスト\n\n- \n' };
test('実践設定シートをオフにした上げた人：型のファイルがなければ、次の日のノートから欄が入らない。オンに戻せば前の型。画面の文も、作られるノートと同じ', async () => {
  const v = FIRST(UPDAY, { saved: { count: 3, ...OFFS } }); await v.p.greet(true); assert.equal(v.p.value('practiceSheet'), true); const make = async d => { v.p.settings.date = d; await v.p.openDaily(); return v.data.get(DAY_OF(d)); };
  assert.ok(hasPractice(await make('2027-01-15'))); assert.equal((await v.p.featureInfo('practiceSheet')).text, '障害コントラストや質問型アクションなどの欄を、デイリーノートに書きます');
  await v.p.change('practiceSheet', false); assert.ok(!hasPractice(await make('2027-01-16'))); assert.ok(!(await v.p.featureInfo('practiceSheet')).notes.some(x => /残っています/.test(x))); await v.p.change('practiceSheet', true); assert.ok(hasPractice(await make('2027-01-17')));
  // 案内：日のカードを押さず、オフにして終える。カードの見出しは、できるノートと同じ
  const w = FIRST(UPDAY, { saved: { count: 3, ...OFFS } }); await w.p.greet(true); const t = await TOUR(w, true), card = async () => (await w.p.dayCards(t.state())).planner; assert.ok((await card()).heads.some(x => x.text === '障害コントラスト')); assert.equal((await card()).foot, '');
  t.v.practiceSheet = false; const now = await card(); assert.deepEqual(now.heads.map(x => x.text), ['頭の中を書き出す', '今日の予定', '今日の記録', '夜のひとこと']); assert.equal(now.foot, '実践設定シートの欄は入りません'); await t.finish(); await w.p.openDaily(); assert.deepEqual(c.headsOf(w.data.get(DAY_OF(D))).map(x => x.text), now.heads.map(x => x.text));
  const u = await TOUR(FIRST(UPDAY, { saved: { count: 3 } }), true); u.pickDay('planner'); assert.ok(!(await u.plugin.dayCards(u.state())).planner.heads.some(x => x.text === '障害コントラスト')); // 押し直すと新しい型
});
test('型のファイルに実践設定シートの欄がある人：オフのあいだ、日の行と機能の行に知らせる。型は書き換えない', async () => {
  const pn = { daily: { folder: '01_計画', format: c.DEFAULTS.dailyFormat, template: '08_テンプレート/デイリーノート', enabled: true } };
  for (const opt of [{}, { pn }]) { const files = { ...UPDAY, ...OLD_FILE }, v = FIRST(files, { ...opt, saved: { count: 3, ...OFFS } }); await v.p.greet(true); const see = async () => [(await v.p.formInfo('日')).notes.includes(LEFT), (await v.p.featureInfo('practiceSheet')).notes.includes(LEFT)]; assert.deepEqual(await see(), [false, false]); await v.p.change('practiceSheet', false); assert.deepEqual(await see(), [true, true]); assert.deepEqual((await v.p.formInfo('日', 'off')).notes, []); assert.equal(v.data.get('08_テンプレート/デイリーノート.md'), OLD_FILE['08_テンプレート/デイリーノート.md']); assert.deepEqual(v.log, []); assert.deepEqual((await v.p.formInfo('日', 'planner', { practice: true })).notes, []); }
  const n = FIRST({}); await n.p.decide(); assert.match((await n.p.featureInfo('practiceSheet')).text, /デイリーノートには入りません$/);
});
test('上げた人の目標の枠は、オフから始める。知らせは、設定のファイルがまだない人にも出し、閉じても設定は保存しない', async () => {
  const TEXT = 'ノートの形と使う機能を選べるようになりました。デイリーノートの上に、今の目標の枠を出すこともできます。今の使い方のまま動いています', home = async v => { await v.p.loadSheets(); const x = SCREEN(v); x.h.render(); return x.root; };
  const a = FIRST({ [YEAR]: PLANNED }, { saved: { count: 3 } }); await a.p.greet(true); assert.equal(a.saves[0].frame, false); assert.ok((await home(a)).texts.includes(TEXT));
  const b = FIRST({ [YEAR]: PLANNED }), r = await home(b); assert.equal(b.p.value('frame'), false); assert.ok(r.texts.includes(TEXT)); said.length = 0; await r.press('閉じる'); assert.deepEqual(b.saves, []); assert.ok(!(await home(b)).texts.includes(TEXT)); assert.deepEqual(said, ['設定の Polaris Planner でいつでも選べます']);
  const n = FIRST({}); await n.p.decide(); assert.equal(n.p.value('frame'), true); assert.ok(!(await home(n)).texts.includes(TEXT));
});
test('上げた人が「選ぶ」から開いた案内を途中で閉じたら、設定で選べることを知らせる。設定から開いた人には知らせない', async () => {
  for (const [say, n] of [[true, 1], [false, 0]]) { const v = FIRST({}, { saved: { setup: 'kept', forms: ALL('own') } }), t = await TOUR(v, true); t.say = say; said.length = 0; t.v.forms.日 = 'planner'; await t.close(); assert.equal(said.length, n); assert.deepEqual(v.saves, []); }
});
test('型のファイルを作るボタン：要るファイルがないときだけ出す。押すと内蔵の型から1つ作り、もうあれば上書きしない', async () => {
  const core = { folder: 'D', template: '型/日' }, v = FIRST({ '型/日.md': '## 自分の日\n' }, { core, pn: { weekly: { folder: '週', template: '08_テンプレート/週間', enabled: true } }, saved: { setup: 'chosen', forms: ALL('planner') } }), info = (k, f) => v.p.formInfo(k, f), DP = '08_テンプレート/デイリーノート.md', WP = '08_テンプレート/週間.md';
  assert.equal((await info('日')).make, DP); assert.doesNotMatch((await info('日')).notes.join(), /写して/); assert.equal((await info('日', 'own')).make, ''); assert.equal((await info('月')).make, '');
  const w = await info('週'); assert.equal(w.make, WP); assert.ok(w.notes.includes('型「08_テンプレート/週間」が見つかりません')); // 設定だけを先に替えた人
  assert.equal(await v.p.makeTemplate('日'), true); await v.p.makeTemplate('週'); assert.deepEqual(madeIn(v), [DP, WP]); assert.equal(v.data.get(DP), c.TEMPLATES[DP]); assert.equal(v.data.get(WP), c.TEMPLATES[WP]); assert.deepEqual([(await info('日')).make, (await info('週')).make, (await info('週')).notes], ['', '', []]);
  v.data.set(DP, '人の文'); assert.equal(await v.p.makeTemplate('日'), true); assert.equal(v.data.get(DP), '人の文'); assert.deepEqual(v.saves, []);
  const o = FIRST(UPDAY, { core: { folder: '01_計画', format: c.DEFAULTS.dailyFormat, template: '08_テンプレート/デイリーノート' }, saved: { count: 3 } }); await o.p.greet(true); assert.equal((await o.p.formInfo('日')).make, DP); await o.p.makeTemplate('日'); assert.ok(hasPractice(o.data.get(DP))); // 上げた人には、今使っている内蔵の型
  assert.match((await FIRST({}, { core: { folder: 'D', template: '型/ない' }, saved: { setup: 'chosen', forms: ALL('own') } }).p.formInfo('日')).notes.join(), /型「型\/ない」が見つかりません/);
});
const ASK_HOME = async (files, saved, opt = {}) => { const v = FIRST(files, { ...opt, saved: { setup: 'chosen', forms: ALL('own'), ...saved } }); await v.p.loadSheets(); const x = SCREEN(v); x.h.render(); return { v, ...x }; };
test('白紙で書く人：新しいノートが白紙になることと、目標を出す書き方が、画面で分かる。「出さない」で消せて、選び直せる', async () => {
  const row = async (files, form) => (await FIRST(files, { saved: { setup: 'chosen', forms: ALL(form) } }).p.formInfo('年')).notes; assert.deepEqual(await row({}, 'own'), ['型を決めていないので、新しいノートは白紙です']); assert.deepEqual(await row({}, 'planner'), []);
  const HOW = '目標をここに出すには、「2027」に「## ターゲット」の見出しを書き、その下に目標を書いてください', a = await ASK_HOME({ [YEAR]: '' }, { forms: { ...ALL('off'), 年: 'own' } }); assert.ok(a.root.texts.includes(HOW)); await a.root.press('出さない'); assert.deepEqual(a.v.saves.at(-1).goalHeadings, { 年: '' }); a.h.render(); assert.ok(!a.root.texts.includes(HOW));
  assert.ok(!(await ASK_HOME({ [YEAR]: '## ターゲット\n- a' }, { forms: { ...ALL('off'), 年: 'own' } })).root.texts.includes(HOW));
});
test('見出しを聞くカードの「出さない」と「選び直す」：見出しがあれば、いつでも選び直せる。「ターゲット」の見出しがある人も選び直せる', async () => {
  const both = '## ターゲット\n- 古い\n## Goals\n- 走る\n', opt = { pn: MY.all }, a = await ASK_HOME({ [W3]: '## Goals\n- 走る\n' }, {}, opt); await a.root.press('出さない'); a.h.render(); assert.ok(!a.root.texts.some(x => /どの見出し/.test(x))); assert.equal((await a.v.p.formInfo('週')).goal, '目標の見出しは、ホームで聞きません'); await a.v.p.forgetGoalHeading('週'); a.h.render(); assert.ok(a.root.texts.some(x => /どの見出し/.test(x)));
  const b = await ASK_HOME({ [W3]: both }, {}, opt); assert.ok(!b.root.texts.some(x => /どの見出し/.test(x))); assert.equal((await b.v.p.formInfo('週')).goal, '目標は「ターゲット」から読んでいます'); assert.equal((await b.v.p.formInfo('月')).goal, ''); assert.equal((await b.v.p.formInfo('日')).goal, '');
  await b.v.p.forgetGoalHeading('週'); b.h.render(); assert.deepEqual(b.root.all().filter(e => e.tag === 'button' && /^(「.*」|出さない)$/.test(e.text)).map(e => e.text), ['「ターゲット」', '「Goals」', '出さない']); await b.root.press('「Goals」'); await b.v.p.loadSheets(); assert.equal(b.v.p.read().plan.週.data.ターゲット.text, '走る');
});
test('日のノートは、どの入口から作っても同じ場所と同じ形。同じ名前のほかの場所のノートを開かない', async () => {
  const pn = { daily: { folder: '日記', format: 'YYYY/MM/YYYY-MM-DD', enabled: true } }, at = '日記/2027/01/2027-01-15.md', W = '01_計画/2027/03_週/2027-W02.md', ways = { ホーム: v => v.p.openDaily(), ボタン: v => v.p.makeSheet(D), 計画からのリンク: v => v.workspace.openLinkText(D, W), 日記からのリンク: v => v.workspace.openLinkText(D, '日記/2027/01/2027-01-14.md') };
  for (const form of ['planner', 'own']) { const got = []; for (const go of Object.values(ways)) { const v = FIRST({ ...TPLS, '型/日.md': '自分 {{title}}', [YEAR]: PLANNED, [W]: PLANNED, '日記/2027/01/2027-01-14.md': 'x' }, { pn: { daily: { ...pn.daily, ...(form === 'own' && { template: '型/日' }) } }, saved: { setup: 'chosen', forms: { ...ALL('planner'), 日: form }, ...OFFS } }); await go(v); got.push([madeIn(v), v.data.get(at)]); } assert.deepEqual(got[0][0], [at], form); assert.ok(got[0][1]); for (const x of got) assert.deepEqual(x, got[0]); }
  for (const form of ['planner', 'own']) { const v = FIRST({ ...TPLS, '資料/2027-01-15.md': '資料' }, { pn, saved: { setup: 'chosen', forms: ALL(form), ...OFFS } }); await v.p.openDaily(); assert.deepEqual(v.log, [`作る ${at}`, `開く ${at}`]); }
  const u = FIRST({ ...TPLS, [YEAR]: PLANNED }, { pn, saved: { setup: 'chosen', forms: ALL('planner'), autoMake: true } }); await u.p.grow(); assert.ok(!madeIn(u).some(x => /日記/.test(x))); // 先に作る処理は、日のノートをほかの場所に作らない
  const m = FIRST(TPLS, { pn: { daily: { folder: '日記', format: 'YYYY-MM', enabled: true } }, saved: { setup: 'chosen', forms: ALL('planner') } }); assert.equal(await m.p.makeSheet(D), false); assert.deepEqual(m.log, []);
});
test('初めての人の案内は、開くたびに、そのときのノートで初めの形を決める。古い年の日記だけでも「自分の形」', async () => {
  const v = FIRST({}), tour = Object.getPrototypeOf(v.p).tour; let got; await v.p.decide(); assert.equal(v.p.formOf('日'), 'planner'); v.data.set(DAY_OF('2027-01-14'), '日記'); v.p.tour = tour; const open = PolarisPlanner.Tour.prototype.open; PolarisPlanner.Tour.prototype.open = function () { got = this.start; }; try { await v.p.greet(true); } finally { if (open) PolarisPlanner.Tour.prototype.open = open; else delete PolarisPlanner.Tour.prototype.open; } assert.equal(got.forms.日, 'own');
  const old = FIRST({ '日記/2019/05/2019-05-01.md': 'x' }, { pn: { daily: { ...MY.all.daily, template: '' } } }); await old.p.decide(); assert.equal(old.p.formOf('日'), 'own'); assert.match((await old.p.formInfo('日')).text, /1枚/);
});
test('画面の文：年が自分の形のあいだの機能の行、上げた人の先に作らない場所、選んだ見出しの名前、使わない期間のシート', async () => {
  const f = async (forms, more = {}, opt = {}) => { const v = FIRST({ [YEAR]: PLANNED }, { ...opt, saved: { setup: 'kept', forms, ...more } }); return [(await v.p.featureInfo('autoMake')).notes, (await v.p.featureInfo('autoCopy')).notes]; }, only = ['年のノートが Polaris Planner の形のときだけ働きます'];
  assert.deepEqual(await f({ ...ALL('planner'), 年: 'own' }), [only, only]); assert.deepEqual(await f(ALL('planner')), [[], []]); assert.match((await f(ALL('planner'), { asBefore: c.KINDS }, { pn: { weekly: MY.all.weekly } }))[0].join(), /^週のノートは Periodic Notes の場所に作る設定なので、先には作りません。/); assert.deepEqual(await f(ALL('planner'), {}, { pn: { weekly: MY.all.weekly } }), [[], []]);
  assert.equal(c.FEATURES[0][2], 'デイリーノートと計画のノートの上に、今年から今週までの目標を出します。ファイルには書きません');
  const M = '01_計画/2027/02_月/2027-01.md', x = await ASK_HOME({ [W3]: '## Goals\n- 走る\n', [M]: BLOCK + EMPTY('- [[2027-W02]]\n\t- 泳ぐ\n') }, { forms: { ...ALL('planner'), 週: 'own' }, goalHeadings: { 週: 'Goals' } }, { pn: { weekly: MY.all.weekly } }); assert.ok(x.root.texts.some(t => /「泳ぐ」が、「Goals」にありません/.test(t))); assert.ok(!x.root.texts.some(t => /「泳ぐ」が、ターゲットに/.test(t)));
  const W = '01_計画/2027/03_週/2027-W02.md', o = FIRST({ [W]: PLANNED }, { saved: { setup: 'chosen', forms: { ...ALL('planner'), 週: 'off' } } }); await o.p.loadSheets(); const s = SCREEN(o, 'Sheet', { file: o.vault.getFileByPath(W) }); s.h.render(); assert.deepEqual(s.root.texts, ['この期間は使わない設定です']);
});
test('年を使わず、週だけを使う人のホームに、週のノートを作るボタンが出る', async () => {
  const forms = { ...ALL('off'), 週: 'planner' }, a = await ASK_HOME({}, { forms, ...OFFS }); assert.ok(a.root.texts.includes('「2027-W02」を作る')); assert.ok(!a.root.texts.some(x => /Q1|2027-01」|2027年の目標/.test(x))); const b = await ASK_HOME({ [W3]: '白紙' }, { forms: { ...forms, 週: 'own' } }, { pn: MY.all }); assert.ok(!b.root.texts.some(x => /まだありません/.test(x))); assert.ok(!(await ASK_HOME({}, { forms: ALL('planner') })).root.texts.includes('「2027-W02」を作る'));
});
test('「実践設定」のブロック：仕事を選ぶ見出しがないノートでは予定に書く案内、質問の見出しがなければ実践設定シートのボタン', async () => {
  const see = async (day, on = true) => { const x = await PRACTICE_FIX(day, null, on); x.v.data.set(MEMO, 'x'); await x.v.p.loadSheets(); const { h, root } = SCREEN(x.v, 'Draft', { path: DAY_OF(D) }); h.render(); return root.texts; };
  assert.deepEqual(await see('### デイリータスクの選択\n- \n### 質問型アクション\n- \n'), ['上の「デイリータスクの選択」に仕事を書くと、ここに質問の下書きを入れられます。']); assert.deepEqual(await see('## 今日の予定\n- \n### 質問型アクション\n- \n'), ['「今日の予定」に、時刻と仕事のノートへのリンクを書くと、ここに質問の下書きを入れられます。']);
  assert.deepEqual(await see('### デイリータスクの選択\n- [ ] a\n'), ['質問の文は、実践設定シートに書きます', '実践設定シートを書く']); assert.deepEqual(await see('### デイリータスクの選択\n- [ ] a\n', false), []); assert.deepEqual(await see('### デイリータスクの選択\n- [ ] a\n### 障害フィックス\n- \n'), []);
});
test('日記から、まだない週・月・年のリンクを押したとき：年の計画がない、書式が読めない、作れないなら、断らずにObsidianに任せる', async () => {
  const at = '日記/2027-01-14.md', open = async (link, files = {}, { from = at, ...opt } = {}) => { const v = FIRST({ ...TPLS, [at]: 'x', ...files }, { core: { folder: '日記' }, ...opt, saved: { setup: 'closed', forms: { ...ALL('planner'), 日: 'own' }, ...OFFS } }); await v.workspace.openLinkText(link, from); return [v.log.join('|'), said.length]; };
  for (const x of ['2027-W02', '2027-01', '2027', '2027-Q1']) assert.deepEqual(await open(x), [`Obsidianへ ${x}`, 0]); assert.deepEqual(await open('2027-W02', { [YEAR]: PLANNED }), ['作る 01_計画/2027/03_週/2027-W02.md|Obsidianへ 2027-W02', 0]);
  const pn = { weekly: { folder: '週', format: '[週]', enabled: true }, daily: { folder: '日記', enabled: true } }; for (const from of [at, YEAR]) assert.deepEqual(await open('2027-W02', { [YEAR]: PLANNED }, { pn, from }), ['Obsidianへ 2027-W02', 0]); assert.deepEqual(await open('2027-Q2', { [YEAR]: PLANNED, 'ほか/2027-Q2.md': 'x' }), ['Obsidianへ 2027-Q2', 0]);
  const v = FIRST({ ...TPLS, [at]: 'x', [YEAR]: PLANNED }, { core: { folder: '日記' }, saved: { setup: 'closed', forms: { ...ALL('planner'), 日: 'own' }, ...OFFS } }); v.vault.create = async () => { throw Error('x'); }; await v.workspace.openLinkText('2027-Q2', at); assert.deepEqual([v.log, said], [['Obsidianへ 2027-Q2'], []]);
});
test('上げた人の日の型：Periodic Notes の型が空なら、標準のデイリーノートの型ではなく、前の版と同じ内蔵の型で作る', async () => {
  const place = { folder: '01_計画', format: c.DEFAULTS.dailyFormat }, run = async saved => { const v = FIRST({ ...UPDAY, '型/標準.md': '# MyOwn' }, { pn: { daily: { ...place, template: '', enabled: true } }, core: { ...place, template: '型/標準' }, saved }); await v.p.greet(true); await v.p.openDaily(); return v.data.get(DAY_OF(D)); };
  assert.ok(hasPractice(await run({ count: 3, ...OFFS }))); assert.equal(await run({ setup: 'chosen', forms: ALL('planner'), ...OFFS }), '# MyOwn');
});
test('プラグインを止めたあとは、待っていた枠を出さず、スクロールの受け口を外す', async () => {
  const p = { _loaded: true, loadSheets: async () => {}, value: () => true, undecided: async () => false, sheetList: () => [], settings: { homePath: 'h' }, periodAt: () => ({ kind: '日', name: D }), linkName: x => x, app: {} }, f = new PolarisPlanner.Frames(p), on = [], box = { scrollTop: 9, addEventListener: (n, fn) => on.push(fn), removeEventListener: (n, fn) => on.splice(on.indexOf(fn), 1) }, year = S('2027', '2027', '- 売上');
  p.sheetList = () => [year]; f.views = () => [{ file: { path: 'a.md' }, getMode: () => 'preview', getViewData: () => '', contentEl: { querySelector: s => (/mod-header/.test(s) ? null : box) } }]; let ran = 0; f.later = () => { ran++; }; globalThis.window ||= { clearTimeout() {} }; await f.look(); await f.look(); assert.equal(on.length, 1); on[0](); assert.deepEqual([ran, on.length], [1, 0]); await f.look(); assert.equal(on.length, 1); f.detachAll(); assert.equal(on.length, 0); let read = 0; p.loadSheets = async () => { read++; }; await f.look(); assert.equal(read, 0);
});
test('「写す」は、目標の下に字下げして残した空の行を使わない', () => {
  const add = t => c.addGoals(t, [{ group: '', text: 'a' }], { heads: false }); assert.equal(add('## ターゲット\n- 走る\n\t- \n'), '## ターゲット\n- 走る\n\t- \n- [ ] a\n'); assert.equal(add('## ターゲット\n- 走る\n\t- [ ] \n- \n'), '## ターゲット\n- 走る\n\t- [ ] \n- [ ] a\n'); assert.equal(add('## ターゲット\n  - [ ] \n'), '## ターゲット\n- [ ] a\n'); assert.equal(add('- #### ターゲット\n\t- 走る\n\t\t- \n'), '- #### ターゲット\n\t- 走る\n\t\t- \n\t- [ ] a\n');
  assert.equal(c.addGoals('## ターゲット\n- 走る\n\t- \n', [{ group: '', text: 'a' }]).split('\n')[2], '\t- ');
});
test('設定の値が null や違う型でも、動いて、変えられる', async () => {
  for (const bad of [null, 'x', 3, ['日'], { 日: 'へん', 週: null }]) { const v = FIRST({}, { saved: {} }), saved = { setup: 'kept', forms: bad, goalHeadings: bad, asBefore: Array.isArray(bad) ? null : bad }; v.p.saved = saved; v.p.settings = { ...v.p.filledIn(saved), date: D }; await v.p.decide(); assert.ok(c.oldWay(saved, '日') === false); assert.equal(v.p.formOf('日'), 'planner'); assert.equal(await v.p.setForm('週', 'own'), true); assert.equal(await v.p.setGoalHeading('週', 'G'), true); assert.equal(await v.p.forgetGoalHeading('週'), true); assert.equal(v.p.formOf('週'), 'own'); await v.p.formInfo('週'); }
});
test('前の版の内蔵の型の人が実践設定シートをオフにし、枠もオフのあいだだけ、目標が日のノートから消えることを知らせる', async () => {
  const GONE = '次のデイリーノートから、今日の目標の表示もなくなります。続けて見るには「目標の枠」をオンにしてください', make = async (files = UPDAY) => { const v = FIRST(files, { saved: { count: 3, ...OFFS } }); await v.p.greet(true); return v; }, see = async (v, state) => (await v.p.featureInfo('practiceSheet', state)).notes.includes(GONE);
  const v = await make(); assert.equal(await see(v), false); await v.p.change('practiceSheet', false); assert.equal(await see(v), true); await v.p.change('frame', true); assert.equal(await see(v), false); await v.p.change('frame', false); await v.p.setForm('日', 'off'); assert.equal(await see(v), false);
  // 案内の途中の選び方でも同じ。日のカードを押し直した人は、もう前の型ではない
  const w = await make(), t = await TOUR(w, true); assert.equal(await see(w, t.state()), false); t.v.practiceSheet = false; assert.equal(await see(w, t.state()), true); t.v.frame = true; assert.equal(await see(w, t.state()), false); t.v.frame = false; t.pickDay('planner'); assert.equal(await see(w, t.state()), false);
  // 型のファイルがある人（ブロックは型に残る）と、自分の形の人と、初めての人には出さない
  const f = await make({ ...UPDAY, ...OLD_FILE }); await f.p.change('practiceSheet', false); assert.equal(await see(f), false); await f.p.setForm('日', 'own'); assert.equal(await see(f), false); const n = FIRST({}, { saved: { setup: 'closed', forms: ALL('planner'), frame: false } }); assert.equal(await see(n), false);
});

// ホームの「今週、1月、1〜3月」だけを描く。again は、同じ画面の描き直し
const TERMS = (plan, { forms = {}, sheets = [] } = {}) => {
  class El {
    constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', cls: o.cls || '', kids: [] }); }
    createEl(t, o) { const e = new El(t, o); this.kids.push(e); return e; } createDiv(o) { return this.createEl('div', o); } createSpan(o) { return this.createEl('span', o); }
    addClass(x) { this.cls += ` ${x}`; } all() { return [this, ...this.kids.flatMap(k => k.all())]; }
    of(x) { return this.all().filter(e => e.tag === x || e.cls.split(' ').includes(x)); } get texts() { return this.all().map(e => e.text).filter(Boolean); }
    querySelector(list) { return list.split(',').map(x => this.of(x.trim().replace('.', ''))[0]).find(Boolean) || null; }
  }
  const v = FORM({}, { set: { forms: { ...ALL('planner'), ...forms } } }), h = Object.create(PolarisPlanner.Home.prototype);
  v.p.sheetList = () => sheets; Object.assign(h, { plugin: v.p, app: v.p.app });
  const again = next => { const root = new El('div'); h.relay(root, next, D); return root; };
  return { root: again(plan), again, h };
};
const TERM = (期間, target) => ({ ...S(期間, 期間, target), file: { path: `${期間}.md` } });
const PLAN3 = () => ({ 四半期: TERM('2027-Q1', '### 発信\n- [ ] 週3本にする\n### 販売\n- [ ] 3本公開する'), 月: TERM('2027-01', '### 発信\n- [ ] 9本公開する'), 週: TERM('2027-W02', '### 発信\n- [x] 1本目を出す\n- [ ] 2本目を予約する') });
test('ホームの今週、1月、1〜3月：今週だけ開き、あとの2つは畳む。目標は1つも消さない', () => {
  const { root } = TERMS(PLAN3()), box = root.kids[0], folds = root.of('details');
  assert.deepEqual(box.kids.map(x => [x.tag, x.of('plrs-term-name')[0].text]), [['div', '今週 W02'], ['details', '1月'], ['details', '1〜3月']]);
  assert.deepEqual(folds.map(x => x.open), [false, false]);
  assert.deepEqual(folds.map(x => x.kids[0].tag), ['summary', 'summary']); assert.deepEqual(folds.map(x => x.kids[0].of('plrs-term-days')[0].text), ['目標 1件', '目標 2件']);
  assert.deepEqual(root.of('li').map(x => x.text), ['1本目を出す', '2本目を予約する', '9本公開する', '週3本にする', '3本公開する']);
  assert.deepEqual(root.of('is-done').map(x => x.text), ['1本目を出す']); assert.equal(root.of('plrs-open').length, 3);
  assert.equal(box.kids[0].of('plrs-term-days')[0].text, '1/11〜1/17');
});
test('ホームの今週、1月、1〜3月：重要度チェックと具象イメージングは、書いてあるときだけ出す', () => {
  const plan = PLAN3(); assert.ok(!TERMS(plan).root.texts.some(x => /重要度チェック|具象イメージング|まだ書いていません/.test(x)));
  plan.月.data = c.parseSheet('## ターゲット\n- x\n## 重要度チェック\n家族のため\n## 具象イメージング\n'); const t = TERMS(plan).root.texts;
  assert.equal(t[t.indexOf('重要度チェック') + 1], '家族のため'); assert.ok(!t.includes('具象イメージング'));
});
test('ホームの今週、1月、1〜3月：押して開いたら、描き直しても開いたまま。画面を開き直すと畳む', () => {
  const { root, again } = TERMS(PLAN3()), first = root.of('details')[0]; first.open = true; first.ontoggle();
  assert.deepEqual(again(PLAN3()).of('details').map(x => x.open), [true, false]);
  const next = again(PLAN3()).of('details')[0]; next.open = false; next.ontoggle(); assert.deepEqual(again(PLAN3()).of('details').map(x => x.open), [false, false]);
  assert.deepEqual(TERMS(PLAN3()).root.of('details').map(x => x.open), [false, false]);
});
test('ホームの今週、1月、1〜3月：ノートや目標がない期間と、注意書きのある期間は、開いておく。済んだら畳む', () => {
  const none = { ...PLAN3(), 四半期: null }, a = TERMS(none); assert.deepEqual(a.root.of('details').map(x => x.open), [false, true]); assert.ok(a.root.of('details')[1].of('button')[0]);
  a.root.of('details')[1].ontoggle(); assert.deepEqual(a.again(PLAN3()).of('details').map(x => x.open), [false, false]); // 自動で開いた分は、覚えない
  const empty = TERMS({ ...PLAN3(), 月: TERM('2027-01', '') }).root; assert.deepEqual(empty.of('details').map(x => x.open), [true, false]); assert.equal(empty.of('plrs-empty')[0].text, 'ターゲットをまだ書いていません');
  const plan = PLAN3(); plan.四半期 = { ...S('2027-Q1', '2027-Q1', '- a', '- [[2027-01]]\n\t- 別の目標'), file: { path: 'q.md' } };
  const warn = TERMS(plan, { sheets: Object.values(plan) }).root; assert.match(warn.of('plrs-danger')[0].text, /「別の目標」/); assert.deepEqual(warn.of('details').map(x => x.open), [true, false]);
});
test('ホームの今週、1月、1〜3月：閉じた期間にも、あとから注意書きが出たら開く。そこで閉じたら、閉じたまま', () => {
  const warned = () => { const plan = PLAN3(); plan.四半期 = { ...S('2027-Q1', '2027-Q1', '- a', '- [[2027-01]]\n\t- 別の目標'), file: { path: 'q.md' } }; return plan; };
  const sheets = [], { root, again } = TERMS(PLAN3(), { sheets }), opens = plan => { sheets.splice(0, 9, ...Object.values(plan)); return again(plan).of('details'); };
  const d = root.of('details')[0]; d.open = true; d.ontoggle(); d.open = false; d.ontoggle();
  const w = opens(warned())[0]; assert.equal(w.open, true); w.open = false; w.ontoggle(); assert.equal(opens(warned())[0].open, false);
  assert.equal(opens(PLAN3())[0].open, false);
});
test('ホームの今週、1月、1〜3月：週を使わない人には、次に短い期間を開いて出す。どれも使わなければ、何も出さない', () => {
  const { root } = TERMS(PLAN3(), { forms: { 週: 'off' } }); assert.deepEqual(root.kids[0].kids.map(x => [x.tag, x.of('plrs-term-name')[0].text]), [['div', '1月'], ['details', '1〜3月']]);
  assert.deepEqual(TERMS(PLAN3(), { forms: { 週: 'off', 月: 'off', 四半期: 'off' } }).root.kids.flatMap(x => x.kids), []);
});

// デイリーノートの上の目標。期間を切り替えて、1つの期間ずつ出す。again は同じ画面の描き直し、key は矢印などのキー
const GOALS = (plan, { forms = {}, date = D } = {}) => {
  let doc = {};
  class El {
    constructor(tag, o) { o = typeof o === 'string' ? { cls: o } : o || {}; Object.assign(this, { tag, text: o.text || '', attr: { ...o.attr }, kids: [], names: new Set((o.cls || '').split(' ').filter(Boolean)) }); const n = this.names; this.classList = { toggle: (x, on) => on ? n.add(x) : n.delete(x), remove: x => n.delete(x) }; }
    createEl(t, o) { const e = new El(t, o); this.kids.push(e); return e; } createDiv(o) { return this.createEl('div', o); } createSpan(o) { return this.createEl('span', o); }
    addClass(x) { this.names.add(x); } empty() { this.kids = []; } setAttribute(k, v) { this.attr[k] = v; } get id() { return this.attr.id; } focus() { doc.at = this; } closest() { return null; }
    all() { return [this, ...this.kids.flatMap(k => k.all())]; } of(x) { return this.all().filter(e => e.tag === x || e.names.has(x)); } get texts() { return this.all().map(e => e.text).filter(Boolean); }
  }
  const v = FORM({}, { set: { forms: { ...ALL('planner'), ...forms } } }), went = [], make = () => Object.assign(Object.create(PolarisPlanner.Compass.prototype), { plugin: v.p, app: v.p.app, open: (e, file) => went.push(file.path) });
  const view = h => next => {
    const root = new El('div'); h.tabs(root, next, date);
    const tabs = root.of('plrs-tab'), key = (k, o = {}) => { let stopped = 0; root.of('plrs-tabbar')[0].onkeydown({ key: k, target: doc.at, preventDefault: () => stopped++, stopPropagation: () => stopped++, ...o }); return stopped; };
    return { root, tabs, key, h, get on() { return tabs.filter(t => t.names.has('is-on')).map(t => t.texts.join(' ')).join(); }, get goals() { return root.of('li').map(x => x.text); }, get at() { return tabs.indexOf(doc.at); } };
  };
  const draw = view(make()); return { first: draw(plan), again: draw, fresh: () => view(make())(plan), went };
};
const PLAN4 = () => ({ ...PLAN3(), 年: TERM('2027', '### 発信\n- [ ] 登録者を増やす') });
test('デイリーノートの目標：今週だけを出し、押した期間に入れ替わる。4つ押せば、目標は1つ残らず出る', () => {
  const { first: x } = GOALS(PLAN4());
  assert.deepEqual(x.tabs.map(t => t.texts), [['今週 W02', '2'], ['1月', '1'], ['1〜3月', '2'], ['2027年', '1']]); assert.equal(x.on, '今週 W02 2');
  const seen = x.tabs.map((t, i) => { t.onclick(); assert.equal(x.on, t.texts.join(' ')); return x.goals; });
  assert.deepEqual(seen, [['1本目を出す', '2本目を予約する'], ['9本公開する'], ['週3本にする', '3本公開する'], ['登録者を増やす']]);
  x.tabs[0].onclick(); assert.deepEqual(x.root.of('is-done').map(e => e.text), ['1本目を出す']);
});
test('デイリーノートの目標：「ノートを開く」と目標の文は、いま出ている期間のノートを開く', () => {
  const { first: x, went } = GOALS(PLAN4()), e = { target: { closest: () => null } };
  for (const i of [0, 2]) { x.tabs[i].onclick(); x.root.of('plrs-open')[0].onclick(e); x.root.of('plrs-tabpanel')[0].onclick(e); }
  assert.deepEqual(went, ['2027-W02.md', '2027-W02.md', '2027-Q1.md', '2027-Q1.md']); assert.equal(x.root.of('plrs-open').length, 1);
});
test('デイリーノートの目標：描き直しても選んだ期間のまま。ノートを開き直すと、初めの期間に戻る', () => {
  const g = GOALS(PLAN4()); g.first.tabs[1].onclick(); assert.equal(g.again(PLAN4()).on, '1月 1'); assert.equal(g.fresh().on, '今週 W02 2');
});
test('デイリーノートの目標：初めは、目標が書いてあるいちばん短い期間。ノートか目標がない期間は、名前だけ残す', () => {
  const none = GOALS({ ...PLAN4(), 週: null }), x = none.first; assert.equal(x.on, '1月 1'); assert.deepEqual(x.tabs[0].texts, ['今週 W02']);
  x.tabs[0].onclick(); assert.deepEqual(x.root.of('plrs-empty').map(e => e.text), ['「2027-W02」のノートがまだありません']); assert.equal(x.root.of('plrs-open').length, 0);
  const panel = x.root.of('plrs-tabpanel')[0]; assert.ok(!panel.onclick && !panel.onauxclick && !panel.names.has('plrs-press')); // 前に出していた期間のノートを開かない
  const blank = GOALS({ ...PLAN4(), 週: TERM('2027-W02', '') }).first; blank.tabs[0].onclick(); assert.equal(blank.root.of('plrs-empty')[0].text, 'ターゲットをまだ書いていません'); assert.equal(blank.root.of('plrs-open').length, 1);
});
test('デイリーノートの目標：どの期間にも目標がなければ、何も出さない。使わない期間は、名前も出さない', () => {
  assert.deepEqual(GOALS({ 年: TERM('2027', ''), 四半期: null, 月: null, 週: null }).first.root.kids, []);
  assert.deepEqual(GOALS(PLAN4(), { forms: { 週: 'off', 年: 'off' } }).first.tabs.map(t => t.texts[0]), ['1月', '1〜3月']);
});
test('デイリーノートの目標：見出しを分けていない人には、見出しの列を出さない。来年の計画だけのときは年を付ける', () => {
  const x = GOALS({ ...PLAN4(), 週: TERM('2027-W02', '- [ ] 土曜に泳ぐ') }).first; assert.equal(x.root.of('plrs-aim-name').length, 0); assert.equal(x.root.of('plrs-aim')[0].names.has('is-plain'), true);
  assert.deepEqual(GOALS(PLAN4(), { date: '2026-12-31' }).first.tabs.map(t => t.texts[0]), ['2027年 W02', '2027年1月', '2027年1〜3月', '2027年']);
});
test('デイリーノートの目標：左右の矢印、Home、End で切り替える。Tab で止まるのは選んだ期間だけ。読み上げの印も付く', () => {
  const { first: x } = GOALS(PLAN4()), panel = x.root.of('plrs-tabpanel')[0]; x.tabs[0].focus();
  const moved = ['ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'End', 'Home'].map(k => { assert.equal(x.key(k), 2); assert.ok(x.tabs[x.at].names.has('is-on')); return x.at; }); assert.deepEqual(moved, [1, 0, 3, 0, 3, 0]);
  assert.equal(x.key('Enter'), 0); assert.equal(x.key('ArrowRight', { metaKey: true }), 0); assert.equal(x.at, 0);
  x.tabs[2].onclick(); assert.deepEqual(x.tabs.map(t => [t.attr.role, t.attr['aria-selected'], t.tabIndex]), [['tab', 'false', -1], ['tab', 'false', -1], ['tab', 'true', 0], ['tab', 'false', -1]]);
  assert.equal(x.root.of('plrs-tabbar')[0].attr.role, 'tablist'); assert.equal(panel.attr.role, 'tabpanel'); assert.equal(panel.attr['aria-labelledby'], x.tabs[2].id); assert.ok(x.tabs.every(t => t.attr['aria-controls'] === panel.id));
  assert.notEqual(GOALS(PLAN4()).first.root.of('plrs-tabpanel')[0].id, panel.id); // 同じ画面に2つ出ても、番号が重ならない
});
test('デイリーノートの目標：枠の中では、中身の入れ替えをエディターに伝える受け口を通す', () => {
  const { first: x } = GOALS(PLAN4()); let n = 0; x.h.shift = run => { n++; run(); }; x.tabs[1].onclick(); assert.equal(n, 1); assert.equal(x.on, '1月 1');
});
