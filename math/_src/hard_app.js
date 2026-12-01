/* ============================================================
   每日一道中档题（2026-12-01 她通过）
   孩子「基础题会做、稍难一点就不会」：卡在不知道从哪下手。依据：
   - 新手先看带思路的完整例题，比直接硬做学得快（worked example effect，Sweller；Renkl 渐隐例题）
   - 例题 → 补全题（挖关键一两步）→ 独立题，逐步放手（faded worked examples）
   - 做完说出「这一步为什么」（self-explanation），所以家长那 10 分钟改成让他讲中档题
   - 做过的题型过几天混着回来考（interleaving，Rohrer 2020 课堂 RCT），逼他先判断「这是哪一类」
   流程：每天一个新题型（① 例题逐步看 ② 补全题 ③ 读题四问 ④ 独立题，可点提示一次露一步）
        + 若有到期的旧题型，再来一道它的另一道独立题（只做 ③④）。
   题库 src/hard/ch*.js（node src/hard/verify.js 逐题验算），记录在 DB.hard[题型id]。
   ============================================================ */
const HARD_IV = [3, 7, 14, 30];
function hardAvail() {
  if (typeof HARD === 'undefined') return [];
  const wi = weekInfo(); if (wi.phase !== 'term') return [];
  return HARD.filter(t => t.w <= wi.w).sort((a, b) => a.w - b.w || HARD.indexOf(a) - HARD.indexOf(b));
}
function hardRec(id) { return DB.hard[id] || null; }
/* 今天的安排：存进当天 log，一天之内不变 */
function hardPlan() {
  const t = today(), log = DB.logs[t];
  if (!log) return null;
  if (log.hard) return log.hard;
  const A = hardAvail(); if (!A.length) return null;
  const nw = A.find(x => !hardRec(x.id));
  const due = A.filter(x => { const r = hardRec(x.id); return r && r.due && r.due <= t && (!nw || x.id !== nw.id); })
               .sort((a, b) => hardRec(a.id).due < hardRec(b.id).due ? -1 : 1);
  const rv = due[0] || (!nw ? A.filter(x => hardRec(x.id)).sort((a, b) => (hardRec(a.id).last || '') < (hardRec(b.id).last || '') ? -1 : 1)[0] : null);
  log.hard = { nw: nw ? nw.id : null, rv: rv ? rv.id : null, done: {} };
  save();
  return log.hard;
}
const hardById = id => HARD.find(x => x.id === id);
/* 多答案「2或-8」按集合比对；选择题比字符串 */
function hardJudge(p, input) {
  if (p.type === 'choice') return input === p.a;
  const A = String(p.a).split('或'), B = String(input).split('或').filter(s => s.trim());
  if (A.length !== B.length) return false;
  const used = new Array(A.length).fill(false);
  return B.every(b => { const k = A.findIndex((a, i) => !used[i] && eqVal(a, b)); if (k < 0) return false; used[k] = true; return true; });
}
/* 独立题记录 + 排下次：没看提示就对 → 间隔拉长；看了提示才对 → 2 天；错 → 明天 */
function hardRecord(id, which, ok, hints) {
  const t = today(), r = DB.hard[id] || (DB.hard[id] = { first: t, iv: 0, h: [] });
  r.h.push({ d: t, s: which, ok: ok, hints: hints }); if (r.h.length > 20) r.h.shift();
  r.last = t;
  if (ok && !hints) { r.iv = Math.min((r.iv || 0) + 1, HARD_IV.length); r.due = addDays(t, HARD_IV[r.iv - 1]); }
  else if (ok) { r.iv = 0; r.due = addDays(t, 2); }
  else { r.iv = 0; r.due = addDays(t, 1); }
  save();
}
/* 一个题型「能独立做」= 最近一次独立题没看提示就做对 */
function hardState(id) {
  const r = hardRec(id); if (!r || !r.h.length) return r ? ['学过', 'w'] : ['没学', ''];
  const x = r.h[r.h.length - 1];
  return x.ok && !x.hints ? ['能独立做', 'g'] : x.ok ? ['看提示才会', 'w'] : ['还不会', 'b'];
}

/* ---------- 今天页的卡片 ---------- */
function hardCard(m, log) {
  if (log.mini) return;
  const hp = hardPlan(); if (!hp || (!hp.nw && !hp.rv)) return;
  const d = hp.done, t = hp.nw ? hardById(hp.nw) : null, rt = hp.rv ? hardById(hp.rv) : null;
  const c = el('div', 'card hardcard');
  let h = '<div class="eyebrow">每日一道中档题</div>';
  if (t) h += '<h2 style="margin:4px 0">' + esc(t.name) + '</h2><div class="sub">先看例题，再补全一道，最后自己做一道。约 10 分钟。</div>';
  if (rt) h += '<div class="sub" style="margin-top:6px">' + (t ? '另外' : '今天') + '复习一道：' + esc(rt.name) + '（几天前学过，换个数字自己做）</div>';
  const allDone = (!t || d.solo) && (!rt || d.rv);
  if (allDone) h += '<div class="sub" style="margin-top:8px"><b>今天的中档题做完了。</b>晚上把它讲给爸妈听：第一步为什么这样做。</div>';
  c.innerHTML = h;
  if (!allDone) {
    const b = el('button', 'go', (d.ex || d.rvStarted) ? '接着做' : '开始');
    b.onclick = () => hardRun(hp);
    c.appendChild(b);
  }
  m.appendChild(c);
}

/* ---------- 做题流程 ---------- */
function hardRun(hp) {
  VIEW = 'doing'; renderTabs();
  const main = $('#main'); main.innerHTML = ''; main.className = 'full';
  document.body.classList.remove('parent');
  const bk = el('button', 'pbtn', '× 退出'); bk.onclick = () => go('today');
  $('#top').innerHTML = '<div><span class="d">每日一道中档题</span></div>'; $('#top').appendChild(bk);
  const wrap = el('div', 'qwrap hard'); main.appendChild(wrap);
  const t = hp.nw ? hardById(hp.nw) : null, rt = hp.rv ? hardById(hp.rv) : null;
  const stages = [];
  if (t) {
    if (!hp.done.ex) stages.push(() => stageEx(t));
    if (!hp.done.fill) stages.push(() => stageFill(t));
    if (!hp.done.solo) stages.push(() => stageAsk(t, 0, 'solo'));
  }
  if (rt && !hp.done.rv) stages.push(() => stageAsk(rt, rvIndex(rt), 'rv'));
  let si = 0;
  const next = () => { window.scrollTo(0, 0); wrap.innerHTML = ''; if (si < stages.length) stages[si++](); else stageEnd(); };

  function head(tp, label) {
    wrap.appendChild(el('div', 'tag', esc(label + ' · ' + tp.name)));
  }
  function qbox(p) { const d = el('div', 'q long', sup(esc(p.q))); if (p.figs) d.insertAdjacentHTML('beforeend', hardFigHTML(p.figs)); return d; }
  function cueBox(tp) { return el('div', 'pask', '<div class="k">记住这句</div>' + esc(tp.cue)); }

  /* ① 例题：一步一步点开，每步带「为什么」 */
  function stageEx(tp) {
    head(tp, '① 看例题');
    wrap.appendChild(cueBox(tp));
    wrap.appendChild(qbox(tp.ex));
    const ol = el('ol', 'sol hsteps'); wrap.appendChild(ol);
    let k = 0;
    const btn = el('button', 'go', '看第一步');
    btn.onclick = () => {
      if (k < tp.ex.steps.length) {
        const s = tp.ex.steps[k++];
        ol.appendChild(el('li', 'fadein', sup(esc(s[0])) + '<div class="why">为什么：' + sup(esc(s[1])) + '</div>'));
        btn.textContent = k < tp.ex.steps.length ? '下一步' : '看答案';
      } else if (k === tp.ex.steps.length) {
        k++; ol.appendChild(el('li', 'fadein ansline', '答案：<b class="mono">' + ans(tp.ex.a) + '</b>'));
        btn.textContent = '看懂了，下一关 →';
      } else { hp.done.ex = 1; save(); next(); return; }
      btn.scrollIntoView({ block: 'nearest' });
    };
    wrap.appendChild(btn);
  }

  /* ② 补全题：不挖空的步骤直接给，挖空的用键盘填 */
  function stageFill(tp) {
    head(tp, '② 补全这道');
    wrap.appendChild(el('div', 'sub', '和例题同一类，换了数字。关键的一两步空着，你来填。'));
    wrap.appendChild(qbox(tp.fill));
    const ol = el('ol', 'sol hsteps'); wrap.appendChild(ol);
    const padSlot = el('div'); wrap.appendChild(padSlot);
    let k = 0, right = 0, blanks = 0;
    const step = () => {
      padSlot.innerHTML = '';
      while (k < tp.fill.steps.length && tp.fill.steps[k].length < 3) {
        const s = tp.fill.steps[k++];
        ol.appendChild(el('li', 'fadein', sup(esc(s[0])) + '<div class="why">为什么：' + sup(esc(s[1])) + '</div>'));
      }
      if (k >= tp.fill.steps.length) {
        ol.appendChild(el('li', 'fadein ansline', '答案：<b class="mono">' + ans(tp.fill.a) + '</b>'));
        hp.done.fill = 1; hp.fillRes = [right, blanks]; save();
        const b = el('button', 'go', '下一关：自己做一道 →'); b.onclick = next; padSlot.appendChild(b); return;
      }
      const s = tp.fill.steps[k]; blanks++;
      const li = el('li', 'fadein cur', sup(esc(s[0])).replace('___', '<span class="slot inl"><span class="caret"></span></span>'));
      ol.appendChild(li);
      const slot = li.querySelector('.slot');
      padSlot.appendChild(hardPad(v => { slot.innerHTML = v ? esc(v.replace(/-/g, '−')) : '<span class="caret"></span>'; slot.classList.toggle('has', !!v); }, v => {
        const ok = eqVal(v, s[2]); if (ok) right++;
        li.classList.remove('cur');
        const parts = s[0].split('___');   // 填错：把他填的划掉，后面写正确的数，看得出差在哪
        li.innerHTML = (ok ? sup(esc(parts.join(s[2]))) + ' <span class="okmk">✓</span>'
                           : sup(esc(parts[0])) + '<s class="nomk">' + esc(String(v).replace(/-/g, '−')) + '</s> <b class="nomk">' + ans(s[2]) + '</b>' + sup(esc(parts.slice(1).join(s[2]))) + ' <span class="nomk">（应该是 ' + ans(s[2]) + '）</span>')
          + '<div class="why">为什么：' + sup(esc(s[1])) + '</div>';
        k++; step();
      }, false));
      li.scrollIntoView({ block: 'nearest' });
    };
    step();
  }

  /* ③ 读题四问 → ④ 独立题 */
  function stageAsk(tp, si2, key) {
    head(tp, key === 'rv' ? '复习 · 自己做' : '③ 自己做一道');
    const p = tp.solo[si2];
    wrap.appendChild(qbox(p));
    const four = el('div', 'pask', '<div class="k">动笔前先小声说一遍</div><ol class="q2"><li>已知什么？</li><li>要求什么？</li><li>用哪个知识点？' + (key === 'rv' ? '（这题是哪一类？）' : '') + '</li><li>第一步先算什么？</li></ol>');
    wrap.appendChild(four);
    const go1 = el('button', 'go', '说完了，开始做');
    go1.onclick = () => { go1.remove(); if (key === 'rv') { hp.done.rvStarted = 1; save(); } solve(); };
    wrap.appendChild(go1);
    function solve() {
      const hintBox = el('ol', 'sol hsteps'); wrap.appendChild(hintBox);
      let used = 0;
      const hb = el('button', 'skip', '卡住了，给我一个提示（还有 3 个）');
      hb.onclick = () => {
        if (used >= p.hints.length) return;
        hintBox.appendChild(el('li', 'fadein', '提示' + '一二三'[used] + '：' + sup(esc(p.hints[used])))); used++;
        hb.textContent = used < p.hints.length ? '还是不会，再给一个（还有 ' + (p.hints.length - used) + ' 个）' : '提示用完了，试着写出答案';
        if (used >= p.hints.length) hb.disabled = true;
      };
      const fb = el('div', 'fb');
      const done = v => {
        const ok = v !== '###' && hardJudge(p, v);
        hardRecord(tp.id, key === 'rv' ? 'rv' + si2 : 's' + si2, ok, used);
        hp.done[key] = 1; save();
        padHost.innerHTML = ''; hb.remove();
        fb.className = 'fb ' + (ok ? 'ok' : 'no') + ' fadein';
        fb.innerHTML = (ok ? '<div class="h"><span class="mk">✓</span>' + (used ? '做对了（看了 ' + used + ' 个提示，过两天再来一道）' : '自己做出来了') + '</div>'
                           : '<div class="h"><span class="mk">→</span>没关系，明天换个数字再考你一次</div><div class="ra">答案 <b>' + ans(p.a) + '</b></div>')
          + '<ol class="sol">' + p.hints.map(x => '<li>' + sup(esc(x)) + '</li>').join('') + '</ol>'
          + '<div class="pask"><div class="k">这一类记住</div>' + esc(tp.cue) + '</div>';
        const nb = el('button', 'go', '下一步 →'); nb.onclick = next; fb.appendChild(nb);
        wrap.appendChild(fb); fb.scrollIntoView({ block: 'nearest' });
      };
      const padHost = el('div');
      if (p.type === 'choice') {
        const w = el('div', 'opts');
        p.opts.forEach(o => { const b = el('button', 'opt', sup(esc(o))); b.onclick = () => done(o); w.appendChild(b); });
        padHost.appendChild(w);
      } else {
        const slot = el('div', 'slot', '<span class="caret"></span>'); padHost.appendChild(slot);
        padHost.appendChild(el('div', 'hint', '有两个答案时，中间按「或」；分数写成 3/4'));
        padHost.appendChild(hardPad(v => { slot.innerHTML = v ? esc(v.replace(/-/g, '−')) : '<span class="caret"></span>'; slot.className = 'slot' + (v ? ' has' : ''); }, done, true));
      }
      wrap.appendChild(padHost); wrap.appendChild(hb);
      const sk = el('button', 'skip', '不会做，直接看解法'); sk.onclick = () => done('###'); padHost.appendChild(sk);
    }
  }

  function stageEnd() {
    const c = el('div', 'card fadein');
    c.innerHTML = '<div class="eyebrow">今天的中档题做完了</div><h2>晚上讲给爸妈听</h2>'
      + '<div class="sub">挑今天自己做的那道，说清楚：第一步为什么这样做。说得出来，下次考到就不慌。</div>';
    wrap.appendChild(c);
    const b = el('button', 'go', '回到今天'); b.onclick = () => go('today'); wrap.appendChild(b);
  }
  next();
}
/* 复习用哪道独立题：轮着用，上次用过的换另一道 */
function rvIndex(tp) { const r = hardRec(tp.id), k = r ? r.h.filter(x => String(x.s).startsWith('rv')).length : 0; return (k + 1) % tp.solo.length; }   // 第一次复习用第二道，之后轮换
/* 数字键盘：比原来多一个「或」键（分类讨论两个答案） */
function hardPad(onChange, onOk, withOr) {
  let cur = '';
  const pad = el('div', 'pad');
  const keys = [['7'], ['8'], ['9'], ['/'], ['4'], ['5'], ['6'], ['−'], ['1'], ['2'], ['3'], ['.'], ['0']]
    .concat(withOr ? [['或', 'fn']] : []).concat([['删', 'fn'], withOr ? ['确定', 'ok'] : ['清空', 'fn']]).concat(withOr ? [] : [['确定', 'ok']]);
  keys.forEach(k => {
    const b = el('button', k[1] || '', k[0]);
    b.onclick = () => {
      if (k[0] === '删') cur = cur.slice(0, -1);
      else if (k[0] === '清空') cur = '';
      else if (k[0] === '确定') { if (cur.trim()) onOk(cur); return; }
      else cur += (k[0] === '−' ? '-' : k[0]);
      onChange(cur);
    };
    pad.appendChild(b);
  });
  return pad;
}

/* ---------- 家长页 ---------- */
function hardTonight(m) {
  const t = today(), log = DB.logs[t], hp = log && log.hard; if (!hp) return;
  const ids = [hp.nw, hp.rv].filter(Boolean).filter(id => (DB.hard[id] || { h: [] }).h.some(x => x.d === t));
  if (!ids.length) return;
  ids.forEach(id => {
    const tp = hardById(id), r = DB.hard[id], x = r.h.filter(y => y.d === t).pop();
    const p = tp.solo[+String(x.s).replace(/\D/g, '') || 0];
    const c = el('div', 'card');
    c.innerHTML = '<div class="eyebrow">中档题 · ' + esc(tp.name) + '</div>'
      + '<div class="q long" style="font-size:16.5px;text-align:left">' + sup(esc(p.q)) + (p.figs ? hardFigHTML(p.figs) : '') + '</div>'
      + '<div class="sub" style="margin-top:8px">他的结果：' + (x.ok ? (x.hints ? '看了 ' + x.hints + ' 个提示做对' : '自己做对') : '没做出来') + ' · 答案 <b class="mono">' + ans(p.a) + '</b></div>'
      + '<div class="pask"><div class="k">你问这句</div>「第一步你为什么这样做？」听他说，说不顺的地方就是没懂的地方。</div>'
      + '<details><summary>思路（他讲不出来你再看）</summary><div class="sub">' + esc(tp.cue) + '</div><ol class="sol">'
      + p.hints.map(y => '<li>' + sup(esc(y)) + '</li>').join('') + '</ol></details>';
    m.appendChild(c);
  });
}
function hardDataCard(m) {
  const A = hardAvail(); if (!A.length) return;
  const c = el('div', 'card');
  let h = '<div class="eyebrow">中档题型</div><table class="tb"><tr><th>题型</th><th>做过</th><th></th></tr>';
  A.forEach(tp => { const r = hardRec(tp.id), st = hardState(tp.id);
    h += '<tr><td>' + esc(tp.name) + '</td><td class="nw">' + (r ? r.h.length : 0) + ' 次</td><td><span class="pill ' + st[1] + '">' + st[0] + '</span></td></tr>'; });
  h += '</table><div class="sub" style="margin-top:12px">「能独立做」= 最近一次没看提示就做对。每天学一个新题型，做过的过 3 / 7 / 14 / 30 天换个数字回来再考；看了提示或做错的，1~2 天后再来。</div>';
  c.innerHTML = h; m.appendChild(c);
}

/* 配图（src/hard/chz_figs.js）：方格画成 SVG，几张图横排，窄屏自动换行 */
function hardFigHTML(figs) {
  const S = 30;
  return '<div class="hfigs">' + figs.map(f => {
    const R = Math.max(...f.cells.map(c => c[0])) + 1, C = Math.max(...f.cells.map(c => c[1])) + 1;
    const r = f.cells.map(c => '<rect x="' + (c[1] * S + 1) + '" y="' + (c[0] * S + 1) + '" width="' + S + '" height="' + S + '" rx="2"/>'
      + (c[2] ? '<text x="' + (c[1] * S + S / 2 + 1) + '" y="' + (c[0] * S + S / 2 + 6) + '">' + esc(c[2]) + '</text>' : '')).join('');
    return '<figure><svg viewBox="0 0 ' + (C * S + 2) + ' ' + (R * S + 2) + '" width="' + (C * S + 2) + '" height="' + (R * S + 2) + '">' + r + '</svg>'
      + '<figcaption>' + esc(f.t) + (f.note ? '<br><span>' + esc(f.note) + '</span>' : '') + '</figcaption></figure>';
  }).join('') + '</div>';
}
