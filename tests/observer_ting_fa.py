# 听讲解答题方法（2026-11-30）：历史 / 道法日各带一段答题方法（kind=method，停 30 秒）、道法日带一段课本原话跟背、
# 语文日的跟背只挑语文的、换个问法（kind=nudge）只接在当天第一段历史 / 道法先问后讲后面、不出现在列表、不问答没答上
# 测试数据：python3 ~/math-plan/tools/publish_ting.py ~/math-plan/tools/ting_out --dry <DIR> --pass testpw
# 用法：python3 observer_ting_fa.py <DRY_DIR>
import subprocess, time, socket, sys, os, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright

DRY = Path(sys.argv[1] if len(sys.argv) > 1 else os.environ.get('TING_DRY', ''))
if not (DRY / 'ting' / 'index.enc.json').exists():
    sys.exit('缺测试数据：先跑 publish_ting.py --dry <DIR> --pass testpw')
ROOT = os.environ.get('BL_ROOT', '/home/coder/book-link')

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
PORT = free_port()
srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []
def ok(name, cond, extra=''):
    R.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name, extra if not cond else '')

def gh(route):
    req = route.request; url = req.url.split('?')[0]
    if req.method == 'GET' and '/contents/ting/' in url:
        f = DRY / 'ting' / url.split('/contents/ting/')[1]
        if f.exists():
            return route.fulfill(status=200, body=f.read_text(), headers={'Access-Control-Allow-Origin': '*'})
    if req.method == 'PUT':
        return route.fulfill(status=201, body='{"content":{"sha":"x"}}', headers={'Access-Control-Allow-Origin': '*'})
    route.fulfill(status=404, body='{}', headers={'Access-Control-Allow-Origin': '*'})

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Shanghai')
        ctx.clock.install(time='2026-12-01T19:30:00+08:00')   # 周二（历史日）
        ctx.route('https://api.github.com/**', gh)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        ev = lambda c: pg.evaluate('(c)=>(0,eval)(c)', c)
        pg.goto(f'http://localhost:{PORT}/observer/index.html'); pg.wait_for_timeout(1500)
        ev("SYNC = {repo:'me/observer-data', token:'x', pass:'testpw'}; TING.st = 'none'; TING.idx = null; loadTing(true); 0")
        for _ in range(80):
            if ev("TING.st === 'ok'"): break
            pg.wait_for_timeout(200)
        ev("DB.ting = {}; DB.extests = {}; DB.settings.examDates = {}; localStorage.removeItem('observer:tingPlan'); TING.pick = null; 0")
        cnt = ev("['ls','df'].map(j => TING.idx.segs.filter(s => s.subj === j && s.kind === 'method').length).concat([TING.idx.segs.filter(s => s.subj === 'df' && s.kind === 'recite').length, TING.idx.segs.filter(s => s.kind === 'nudge').length])")
        ok('0 索引：历史 / 道法答题方法各 10、道法跟背 8、换个问法 2', cnt == [10, 10, 8, 2], cnt)
        ok('0b 答题方法段都有先问后讲偏移，问题后停 30 秒（答案起点 - 问题起点 ≥ 30 秒）',
           ev("TING.idx.segs.filter(s => s.kind === 'method').every(s => tingQO(s) && (s.qo.a - s.qo.q) * s.dur / s.size >= 30)"))
        t = '2026-12-01'
        P = ev(f"tingPlan('{t}', 'ls').map(s => s.id + ':' + (s.kind || ''))")
        m = [x for x in P if x.endswith(':method')]
        ok('1 历史日带且只带一段答题方法，排在新知识段之后', len(m) == 1 and P.index(m[0]) > 0 and m[0].startswith('ls-fa-01'), P)
        P = ev(f"tingPlan('{t}', 'df').map(s => s.id + ':' + (s.kind || ''))")
        ok('2 道法日带一段答题方法 + 一段课本原话跟背', sum(x.endswith(':method') for x in P) == 1 and sum(x.startswith('df-rc-') for x in P) == 1, P)
        P = ev(f"tingPlan('{t}', 'yw').map(s => s.id)")
        ok('3 语文日的跟背只挑语文，不会挑到道法跟背', not any(x.startswith('df-rc-') for x in P) and any(x.startswith('yw-rc-') for x in P), P)
        P = ev(f"tingPlan('{t}', 'dl').map(s => s.id)")
        ok('3b 地理日不带答题方法', not any('-fa-' in x for x in P), P)
        ok('4 换个问法不出现在任何科目列表 / 随机', ev(f"!tingPlan('{t}', 'rand').some(s => s.kind === 'nudge') && !TING.idx.segs.filter(s => tingAvail(s, '{t}', tingWeek('{t}'))).some(s => s.kind === 'nudge')"))
        # 答题方法听过、到期：下一个历史日放第二段（没听过的优先）
        ev("DB.ting = {'ls-fa-01': {d: '2026-11-20', n: 1, u: 1}}; 0")
        P = ev(f"tingPlan('{t}', 'ls').filter(s => s.kind === 'method').map(s => s.id)")
        ok('5 听过第一段后，下一次放第二段', P == ['ls-fa-02'], P)
        # 换个问法：一段历史知识段到期复习 → 接在它后面
        kid = ev("TING.idx.segs.find(s => s.subj === 'ls' && !s.kind || s.subj === 'ls' && s.kind === 'talk').id")
        ev(f"DB.ting = {{'{kid}': {{d: '2026-11-10', n: 1, u: 1}}}}; localStorage.removeItem('observer:tingPlan'); 0")
        L = ev(f"tingSetList('{t}', 'ls', tingPlan('{t}', 'ls')).map(s => s.id + (s.qa ? ':qa' : ''))")
        k = L.index(kid + ':qa') if kid + ':qa' in L else -1
        ok('6 到期复习的历史知识段走先问后讲，后面紧跟「换个问法」', k >= 0 and L[k + 1] == 'ls-nudge', L)
        ok('6b 一天只接一次', L.count('ls-nudge') == 1)
        ok('7 换个问法放完不问「答上了吗」', ev("tingAskHTML('ls-nudge') === ''"))
        ok('7b 答题方法放完问「说到了几层」', '几层' in ev("tingAskHTML('ls-fa-02')"))
        # 界面：列表里显示「答题方法」「换个问法」标签
        ev("TING.pick = {d: today(), s: 'ls'}; localStorage.removeItem('observer:tingPlan'); state.tab = 'learn'; state.learn = {view: 'ting'}; render(); 0"); pg.wait_for_timeout(400)
        main = pg.inner_text('#main')
        ok('8 听讲解页列表里能看到答题方法', '答题方法：' in main, main[:400])
        ok('9 全程无报错', not errs, errs)
        b.close()
except Exception:
    traceback.print_exc(); R.append(('exception', False))
finally:
    srv.terminate()
n = sum(1 for _, x in R if x); print(f'\n{n}/{len(R)} passed'); sys.exit(0 if n == len(R) else 1)
