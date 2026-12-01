// 中档题配图（2026-12-01）：app 不能放图片，展开图 / 三视图用方格画出来（hard_app.js 的 hardFigHTML 渲染成 SVG）。
// 每个图：t 标题、cells [[行, 列, 文字]]（从 0 开始，行从上往下）、note 图下说明。文字描述仍保留在题干里，图只是帮他看清。
const HARD_FIG = {
  'cube-net/ex':   [{ t: '展开图', cells: [[0, 1, '5'], [1, 0, '1'], [1, 1, '2'], [1, 2, '3'], [1, 3, '4'], [2, 2, '6']] }],
  'cube-net/fill': [{ t: '展开图', cells: [[0, 0, '1'], [1, 0, '2'], [1, 1, '3'], [1, 2, '4'], [1, 3, '5'], [2, 3, '6']] }],
  'cube-net/s0':   [{ t: '展开图', cells: [[0, 0, '1'], [0, 1, '2'], [1, 1, '3'], [1, 2, '4'], [1, 3, '5'], [2, 3, '6']] }],
  'cube-net/s1':   [{ t: '展开图', cells: [[0, 0, '我'], [0, 1, '爱'], [0, 2, '数'], [1, 2, '学'], [1, 3, '真'], [1, 4, '好']] }],
};
// 三视图：俯视图（上面一排是后排）、主视图（每列高几层）、左视图（左边一列是后排，右边一列是前排）
function hfTop(rows) { const c = []; rows.forEach((r, i) => r.forEach(j => c.push([i, j, '']))); return { t: '俯视图', cells: c, note: '上排＝后排，下排＝前排' }; }
function hfCols(t, hs, note) { const H = Math.max(...hs), c = []; hs.forEach((h, j) => { for (let i = 0; i < h; i++) c.push([H - 1 - i, j, '']); }); return { t, cells: c, note }; }
HARD_FIG['cube-count/ex']   = [hfTop([[0, 1, 2], [0, 1, 2]]), hfCols('主视图', [3, 1, 2], '从左到右三列'), hfCols('左视图', [3, 2], '左列＝后排，右列＝前排')];
HARD_FIG['cube-count/fill'] = [hfTop([[0, 1, 2], [0, 1, 2]]), hfCols('主视图', [2, 1, 3], '从左到右三列'), hfCols('左视图', [2, 3], '左列＝后排，右列＝前排')];
HARD_FIG['cube-count/s0']   = [hfTop([[0], [0, 1, 2]]), hfCols('主视图', [3, 2, 1], '从左到右三列'), hfCols('左视图', [3, 2], '左列＝后排，右列＝前排')];
HARD_FIG['cube-count/s1']   = [hfTop([[0, 1, 2], [0, 1, 2]]), hfCols('主视图', [1, 3, 2], '从左到右三列'), hfCols('左视图', [3, 2], '左列＝后排，右列＝前排')];
// 挂到题目上
for (const k in HARD_FIG) { const [id, w] = k.split('/'), tp = HARD.find(x => x.id === id); if (!tp) continue;
  const p = w === 'ex' ? tp.ex : w === 'fill' ? tp.fill : tp.solo[+w.slice(1)]; if (p) p.figs = HARD_FIG[k]; }
