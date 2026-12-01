// 中档题题库验算：node src/hard/verify.js
// 逐题执行 chk（从题目条件独立算答案），和 a、挖空答案比对；检查字段、id 唯一、答案格式（键盘能输入）。
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = __dirname;
const ctx = { HARD: [], Math, console };
vm.createContext(ctx);
const files = fs.readdirSync(dir).filter(f => /^ch\d+\.js$/.test(f)).sort();
for (const f of files) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const H = ctx.HARD;

// 和 app 的 parseVal 同口径：整数 / 小数 / 分数 / 带分数，转成最简分数比较
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
function frac(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; }
function parseVal(s) {
  s = ('' + s).trim().replace(/−/g, '-').replace(/\s+/g, ' ');
  let m = s.match(/^(-?\d+)\/(-?\d+)$/); if (m) return +m[2] ? frac(+m[1], +m[2]) : null;
  m = s.match(/^-?(\d+\.?\d*|\.\d+)$/); if (m) { const dec = (s.split('.')[1] || '').length, p = 10 ** dec; return frac(Math.round(parseFloat(s) * p), p); }
  return null;
}
const key = v => { const x = typeof v === 'number' ? parseVal(String(+v.toFixed(10))) : parseVal(v); return x ? x.join('/') : null; };
const ansSet = a => String(a).split('或').map(key);

let bad = 0, n = 0;
const err = (id, where, msg) => { bad++; console.log(`✗ ${id} ${where}: ${msg}`); };
const ids = new Set();
for (const t of H) {
  for (const k of ['id', 'ch', 'w', 'name', 'cue', 'ex', 'fill', 'solo']) if (t[k] === undefined) err(t.id, 'field', '缺 ' + k);
  if (ids.has(t.id)) err(t.id, 'id', '重复'); ids.add(t.id);
  if ((t.cue || '').length > 40) err(t.id, 'cue', '超过 40 字');
  if (!Array.isArray(t.solo) || t.solo.length < 2) err(t.id, 'solo', '少于 2 道');
  const probs = [['ex', t.ex], ['fill', t.fill]].concat((t.solo || []).map((s, i) => ['solo' + i, s]));
  for (const [where, p] of probs) {
    if (!p) continue; n++;
    if (!p.q || p.a === undefined || !p.chk) { err(t.id, where, '缺 q/a/chk'); continue; }
    if (/^\s*\(?\s*\)?\s*=>\s*-?[\d.]+\s*\)?\s*\(\)\s*$/.test(p.chk) || /^\s*['"]?-?[\d./]+['"]?\s*$/.test(p.chk)) err(t.id, where, 'chk 直接写死了答案');
    let v;
    try { v = vm.runInContext(p.chk, ctx); } catch (e) { err(t.id, where, 'chk 运行出错 ' + e.message); continue; }
    if (p.type === 'choice') {
      if (!p.opts || !p.opts.includes(p.a)) err(t.id, where, '选择题 a 不在 opts 里');
      if (v !== p.a) err(t.id, where, `chk=${JSON.stringify(v)} ≠ a=${p.a}`);
    } else {
      const A = ansSet(p.a);
      if (A.some(x => !x)) { err(t.id, where, `答案键盘输不了：${p.a}`); continue; }
      const V = (Array.isArray(v) ? v : [v]).map(key);
      if (V.some(x => !x)) { err(t.id, where, `chk 结果不是数：${JSON.stringify(v)}`); continue; }
      const sa = [...new Set(A)].sort().join(','), sv = [...new Set(V)].sort().join(',');
      if (sa !== sv) err(t.id, where, `chk=${sv} ≠ a=${sa}`);
    }
    if (where.startsWith('solo') && (!p.hints || p.hints.length !== 3)) err(t.id, where, '提示不是 3 条');
    if (where === 'fill') {
      const blanks = (p.steps || []).filter(s => s.length >= 3);
      if (!blanks.length) err(t.id, where, '没有挖空');
      for (const s of blanks) if (!key(s[2])) err(t.id, where, '挖空答案不是数：' + s[2]);
      for (const s of blanks) if (!s[0].includes('___')) err(t.id, where, '挖空步骤没写 ___');
    }
    if (/[0-9]-[0-9]|[=(（ ]-[0-9]/.test(p.q)) err(t.id, where, '题干里负号要写 −（U+2212）');
  }
}
console.log(`\n${H.length} 个题型，${n} 道题，${bad ? bad + ' 处问题' : '全部通过'}`);
process.exit(bad ? 1 : 0);
