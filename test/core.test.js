const test = require('node:test'), assert = require('node:assert'), Module = require('node:module');
const load = Module._load, said = [];
// 日付を書式にするところだけをまねる
const fakeMoment = d => ({ format: f => { const x = String(d || '2027-01-15').slice(0, 10), q = PolarisPlanner.core.periods(x); return f.replace(/\[([^\]]*)\]|GGGG|YYYY|WW|MM|DD|Q|M|D|HH|mm/g, (m, raw) => raw ?? ({ GGGG: q.週.slice(0, 4), YYYY: q.年, WW: q.週.slice(-2), MM: x.slice(5, 7), DD: x.slice(8), Q: q.四半期.slice(-1), M: +x.slice(5, 7), D: +x.slice(8), HH: '00', mm: '00' })[m]); } });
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
  assert.deepEqual(x.steps, [{ link: '2027-02 店', items: ['予約は累計20件'] }, { link: '2027-01 店', items: ['予約6件'] }, { link: '', items: ['1月15日：構成を書く'] }]);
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
  const p = Object.assign(Object.create(PolarisPlanner.prototype), { _loaded: true, settings: { ...c.DEFAULTS, date: D }, sheets: new Map(), notes: new Map(), registerEvent: () => {}, register: fn => { p.undo = fn; },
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
    if (!n) { await v.p.openDaily(); assert.equal(days(v), 0); }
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
  v.p.settings.autoMake = false; await open('2027-06', YEAR); assert.equal(v.data.has(M.replace('05', '06')), false);
  v.p.settings.autoMake = true; v.p.app.internalPlugins.getEnabledPluginById = () => ({ options: { folder: 'Daily' } }); const n = v.log.length; await open('2027-01-20', YEAR); assert.equal(v.log.length, n); assert.match(said.at(-1), /2027-01-20/); // 作れないときは、空のノートも作らせない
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
test('日のノートの頭の週へのリンク：1年のノートがなければ空のノートを作らず知らせ、あればひな形から作る。人の日記には手を出さない', async () => {
  const open = async (year, link, body = '[[2026-W52]]\n\n```polaris-planner\n今日\n```\n', from = '01_計画/2026/04_日/2026-12-26.md') => {
    const v = OLD({ ...TPLS, ...(year ? { [`01_計画/${year}/${year}.md`]: PLANNED } : {}), [from]: body }); await v.workspace.openLinkText(link, from); return v;
  };
  for (const [year, link] of [['2027', '2026-W52'], ['2027', '2026-W53'], ['', '2026-W52'], ['2027', '2026-12'], ['2027', '2026']]) {
    const v = await open(year, link); assert.deepEqual(v.log, [], link); assert.equal(said.length, 1); assert.match(said[0], new RegExp(`「2026」がないので、「${link}」は作りませんでした`));
  }
  const made = await open('2026', '2026-W52'); assert.deepEqual(made.log, ['作る 01_計画/2026/03_週/2026-W52.md', 'Obsidianへ 2026-W52']); assert.deepEqual(said, []);
  // CRLFのノートでも同じ
  assert.deepEqual((await open('2027', '2026-W52', '[[2026-W52]]\r\n\r\n```polaris-planner\r\n今日\r\n```\r\n')).log, []);
  // 日のノートが読めなければ、空のノートを作らせない
  const bad = OLD({ ...TPLS, [`01_計画/2027/2027.md`]: PLANNED, '01_計画/2026/04_日/2026-12-26.md': 'x' }), read = bad.vault.cachedRead; bad.vault.cachedRead = async f => { if (/2026/.test(f.path)) throw Error('読めない'); return read(f); }; await bad.workspace.openLinkText('2026-W52', '01_計画/2026/04_日/2026-12-26.md'); assert.deepEqual(bad.log, []);
  // このプラグインの日のノートではないもの、日付へのリンク、ほかの場所の日記は、これまでどおりObsidianに任せる
  for (const [link, ...rest] of [['2026-W52', '[[2026-W52]]\n'], ['2026-W52', '```polaris-planner\n実践設定\n```\n'], ['2026-12-27'], ['2026-W52', undefined, 'Daily/2026-12-26.md'], ['2026-W52', undefined, '01_計画/メモ.md'], ['2026-W52', undefined, '01_計画/自分の日記/2026-12-26.md'], ['買い物']]) assert.deepEqual((await open('2027', link, ...rest)).log, [`Obsidianへ ${link}`], String([link, ...rest]));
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
