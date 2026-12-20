"""Test spectra with known values (samples/), their answer key, and the tool core's results on them.
All spectra are computer-generated (not measurements); the true band parameters are listed in the key.
    python tests/make_samples.py"""
import json, os, subprocess, tempfile
import numpy as np
from scipy.special import voigt_profile
from scipy.optimize import brentq

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); OUT = os.path.join(ROOT, 'samples')
os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(2026)
HCK = 1.438776877; nuL = 1e7 / 532
def bose2(w0, T): return 1 + 2 / (np.exp(HCK * w0 / (2 * T)) - 1)
def lor(x, c, I, G): return I / (1 + (2 * (x - c) / G) ** 2)
def gau(x, c, I, G): return I * np.exp(-4 * np.log(2) * (x - c) ** 2 / G ** 2)
def voi(x, c, A, fL, gw): return A * voigt_profile(x - c, gw / (2 * np.sqrt(2 * np.log(2))), fL / 2)
def bwf(x, c, I, G, q): u = 2 * (x - c) / G; return I * (1 + q * u) ** 2 / (1 + u * u)
def noisy(y): return y + np.sqrt(np.maximum(y, 1)) * rng.standard_normal(y.size)        # counting (Poisson-like) noise
def write(name, header, x, y, sep='\t', comma=False):
    lines = [header] if header else []
    for a, b in zip(x, y):
        s = f'{a:.4f}{sep}{b:.2f}'
        lines.append(s.replace('.', ',') if comma else s)
    open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
S = []   # dict(file, settings, truth, check)

# S01–S06: silicon from 100 to 600 K with the anti-Stokes side; ω(T) = ω₀ + C·u(T), Γ_L(T) = Γ₀ + A·u(T), u = 1 + 2/(eˣ − 1)
C, G0, A = -2.96, 0.6, 1.25
W0 = brentq(lambda w0: w0 + C * bose2(w0, 295) - 520.7, 500, 560)            # chosen so that ω(295 K) = 520.7 cm⁻¹
x = np.arange(-650, 1050, 0.8)
for i, T in enumerate([100, 200, 300, 400, 500, 600]):
    u = bose2(W0, T); w = W0 + C * u; g = G0 + A * u; ras = ((nuL + w) / (nuL - w)) ** 3 * np.exp(-HCK * w / T)
    y = 150 + 60 * (x + 650) / 1700 + voi(x, w, 4e5, g, 2.0) + voi(x, -w, 4e5 * ras, g, 2.0) + gau(x, 965 - 0.01 * T, 400, 55)
    name = f'S{i + 1:02d}_Si_{T}K.txt'; write(name, 'Raman shift (cm-1)\tIntensity (counts)', x, noisy(y))
    S.append({'file': name, 'settings': 'Si · instrument 2 · laser 532 · T = %d K' % T, 'opts': {'preset': 'si', 'instr': 2}, 'prep': {'laser': 532}, 'T': T,
              'truth': {'ω (cm⁻¹)': round(w, 3), 'Γ_L (cm⁻¹)': round(g, 3), 'τ (ps)': round(5.308837 / g, 3), 'T anti-Stokes (K)': T}})
SERIES = {'ω₀': round(W0, 3), 'C': C, 'Γ₀': G0, 'A': A}
# S07: stressed silicon at room temperature: +0.80 cm⁻¹ → σ = −500 × 0.80 = −400 MPa (compressive)
x = np.arange(150, 1050, 0.8)
y = 150 + voi(x, 521.5, 4e5, 3.0, 2.0) + gau(x, 965, 400, 55)
write('S07_Si_stressed.csv', 'shift,intensity', x, noisy(y), sep=',')
S.append({'file': 'S07_Si_stressed.csv', 'settings': 'Si · instrument 2 · reference S10', 'opts': {'preset': 'si', 'instr': 2}, 'prep': {},
          'truth': {'ω (cm⁻¹)': 521.5, 'σ (MPa)': -400}})
# S08: microcrystalline silicon film: a-Si (Gaussian) + grain-boundary band + crystalline band
y = 300 + 120 * (x - 150) / 900 + gau(x, 480, 600, 65) + voi(x, 510.5, 8000, 12, 2.0) + voi(x, 518.2, 22000, 4.5, 2.0) + gau(x, 955, 60, 80)
write('S08_uc-Si_film.txt', '', x, noisy(y), sep=' ')
xc = (8000 + 22000) / (8000 + 22000 + 600 * 65 * np.sqrt(np.pi / (4 * np.log(2))))
S.append({'file': 'S08_uc-Si_film.txt', 'settings': 'Si · instrument 2', 'opts': {'preset': 'si', 'instr': 2}, 'prep': {},
          'truth': {'X_c': round(xc, 4), 'ω c-Si (cm⁻¹)': 518.2, 'ω a-Si (cm⁻¹)': 480}})
# S09: heavily doped (p-type) silicon, Fano shape
y = 200 + bwf(x, 518.0, 6000, 9.0, -0.15)
write('S09_Si_doped_Fano.txt', 'shift\tI', x, noisy(y))
S.append({'file': 'S09_Si_doped_Fano.txt', 'settings': 'Si · Fano on', 'opts': {'preset': 'si', 'fano': True}, 'prep': {},
          'truth': {'ω₀ (cm⁻¹)': 518.0, 'Γ (cm⁻¹)': 9.0, 'q': -0.15}})
# S10: unstrained silicon wafer, reference for S07 and S08
y = 150 + voi(x, 520.7, 4e5, 3.0, 2.0) + lor(x, 302, 900, 15) + gau(x, 965, 400, 55)
write('S10_Si_wafer_reference.txt', 'shift\tI', x, noisy(y))
S.append({'file': 'S10_Si_wafer_reference.txt', 'settings': 'Si · instrument 2', 'opts': {'preset': 'si', 'instr': 2}, 'prep': {},
          'truth': {'ω (cm⁻¹)': 520.7, 'Γ_L (cm⁻¹)': 3.0, 'τ (ps)': round(5.308837 / 3.0, 3)}})
# S11–S13: MoS₂ on SiO₂/Si, semicolon and decimal comma
x = np.arange(150, 650, 0.5)
for k, (e, dw, L, sc) in enumerate([(385.0, 18.8, '1', 0.9), (384.0, 21.7, '2', 1.5), (382.9, 25.3, '4+', 2.6)]):
    y = 80 + voi(x, e, 9000 * sc, 2.2, 2.5) + voi(x, e + dw, 11000 * sc, 4.5, 2.5) + voi(x, 520.7, 30000 / sc, 3.0, 2.5)
    name = f'S{11 + k}_MoS2_{"bulk" if L == "4+" else L + "L"}.txt'; write(name, 'shift;I', x, noisy(y), sep=';', comma=True)
    S.append({'file': name, 'settings': 'MoS₂ · instrument 2.5', 'opts': {'preset': 'mos2', 'instr': 2.5}, 'prep': {},
              'truth': {'Δω (cm⁻¹)': dw, 'layers': L}})
# S14: germanium, absolute wavelength (nm), 532 nm laser
xs = np.arange(150, 500, 0.5); lam = 1e7 / (1e7 / 532 - xs)
y = 100 + lor(xs, 300.5, 4000, 3.5)
write('S14_Ge_wavelength_532nm.csv', 'wavelength_nm,counts', lam, noisy(y), sep=',')
S.append({'file': 'S14_Ge_wavelength_532nm.csv', 'settings': 'Ge · axis nm · laser 532', 'opts': {'preset': 'ge'}, 'prep': {'xUnit': 'nm', 'laser': 532},
          'truth': {'ω (cm⁻¹)': 300.5, 'FWHM (cm⁻¹)': 3.5}})
# S15: wurtzite GaN, E₂(high) and A₁(LO)
x = np.arange(100, 900, 0.6)
y = 120 + voi(x, 144.0, 3000, 1.0, 2.0) + voi(x, 568.5, 20000, 3.5, 2.0) + voi(x, 734.5, 6000, 9.0, 2.0)
write('S15_GaN.txt', 'shift\tI', x, noisy(y))
S.append({'file': 'S15_GaN.txt', 'settings': 'GaN · instrument 2', 'opts': {'preset': 'gan', 'instr': 2}, 'prep': {},
          'truth': {'E₂(high) ω': 568.5, 'E₂(high) Γ_L': 3.5, 'A₁(LO) ω': 734.5}})

# ---------------------------------------------------------------- run the core on the files themselves
JS = r"""
const R = require(process.argv[2]), fs = require('fs'), path = require('path');
const S = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), dir = process.argv[4], res = {};
const list = S.map(s => { const p = R.parse(fs.readFileSync(path.join(dir, s.file), 'utf8'), s.file);
  const sp = R.prepare(p.x, p.series[0].y, Object.assign({ xUnit: p.guess.xUnit }, s.prep)); return R.analyse(sp, s.opts); });
S.forEach((s, i) => { res[s.file] = { bands: list[i].bands.map(b => ({ name: b.name, type: b.type, pos: b.pos, sePos: b.sePos, fwhm: b.fwhm, seFwhm: b.seFwhm, gammaL: b.gammaL, seGammaL: b.seGammaL, tau: b.tau, seTau: b.seTau, q: b.q, seQ: b.seQ })),
  metrics: list[i].metrics, flags: list[i].flags.map(f => f.k) }; });
const iT = S.map((s, i) => s.T ? i : -1).filter(i => i >= 0), ts = R.tempSeries(iT.map(i => list[i]), iT.map(i => S[i].T));
res.series = ts.map(c => ({ name: c.name, an: c.an, anG: c.anG, lw: c.lw }));
const ref = S.findIndex(s => s.file.startsWith('S10')), cmp = R.compare(list, ref, { strainK: -500, strainRef: 520.7 });
res.cmp = cmp.filter(q => /^S0[78]/.test(S[q.idx].file)).map(q => ({ file: S[q.idx].file, rows: q.rows.map(w => ({ name: w.ref.name, dw: w.dw, se: w.se, sig: w.sig, stress: w.stress })), added: q.added.map(b => b.name || b.pos), lost: q.lost.map(b => b.name || b.pos) }));
process.stdout.write(JSON.stringify(res));
"""
with tempfile.TemporaryDirectory() as td:
    js, sj = os.path.join(td, 'run.js'), os.path.join(td, 's.json')
    open(js, 'w', encoding='utf-8').write(JS); json.dump(S, open(sj, 'w', encoding='utf-8'))
    out = subprocess.run(['node', js, os.path.abspath(os.path.join(ROOT, 'src', 'core.js')), sj, OUT], capture_output=True, text=True, encoding='utf-8', check=True).stdout
res = json.loads(out)

def pm(v, se, d=3): return f'{v:.{d}f} ± {se:.{d}f}' if v is not None and se is not None else '—'
def bn(r, name): return next((b for b in r['bands'] if b['name'] == name), None)
rows = []
for s in S:
    r = res[s['file']]; m = r['metrics']; got = []
    f = s['file']
    if f.startswith(('S0', 'S10')) and not f.startswith(('S08', 'S09')):
        b = bn(r, 'LO/TO (Γ)'); got.append(f'ω = {pm(b["pos"], b["sePos"])}, Γ_L = {pm(b["gammaL"], b["seGammaL"])}, τ = {pm(b["tau"], b["seTau"])} ps')
        a = [q for q in m.get('asT', []) if 'T' in q]
        if a: got.append(f'T(AS) = {pm(a[0]["T"], a[0]["seT"], 1)} K')
    if f.startswith('S08'): got.append(f'X_c = {pm(m["xc"]["v"], m["xc"]["se"], 4)}; ' + ', '.join(f'{b["name"]} {b["pos"]:.2f}' for b in r['bands'] if b['name']))
    if f.startswith('S09'): b = [q for q in r['bands'] if q['type'] == 'B'][0]; got.append(f'ω₀ = {pm(b["pos"], b["sePos"])}, Γ = {pm(b["fwhm"], b["seFwhm"])}, q = {pm(b["q"], b["seQ"], 4)}')
    if f.startswith('S1') and 'MoS2' in f: got.append(f'Δω = {pm(m["mos2"]["dw"], m["mos2"]["se"])} → {m["mos2"]["layers"]}')
    if f.startswith('S14'): b = bn(r, 'LO/TO (Γ)'); got.append(f'ω = {pm(b["pos"], b["sePos"])}, FWHM = {pm(b["fwhm"], b["seFwhm"])}')
    if f.startswith('S15'): got.append(', '.join(f'{b["name"]}: ω = {pm(b["pos"], b["sePos"])}, Γ_L = {pm(b["gammaL"], b["seGammaL"])}' for b in r['bands'] if b['name'] in ('E₂(high)', 'A₁(LO)')))
    rows.append((f, s['settings'], '; '.join(f'{k} = {v}' for k, v in s['truth'].items()), ' · '.join(got), ', '.join(r['flags']) or '—'))
ser = res['series'][0]; cm = {q['file']: q for q in res['cmp']}
st = next(w for w in cm['S07_Si_stressed.csv']['rows'] if w['name'] == 'LO/TO (Γ)')
md = ['# مفتاح الإجابات: عينات اختبار محلل أطياف رامان (الإصدار 2.1)', '',
      'كل الأطياف هنا مولّدة حاسوبيًا وليست قياسًا، وقيمها الصحيحة معروفة. الضجيج من نوع العدّ (جذر الشدة). العمود الأخير ناتج تشغيل نواة الأداة على الملفات نفسها؛ الأرقام بعد ± أخطاء معيارية إحصائية.', '',
      '| الملف | الإعدادات | القيم الصحيحة | ناتج الأداة | تنبيهات |', '|---|---|---|---|---|']
md += [f'| {a} | {b} | {c} | {d} | {e} |' for a, b, c, d, e in rows]
md += ['', '## سلسلة الحرارة (S01–S06، أدخل T في جدول العينات)', '',
       f'القيم الصحيحة: ω₀ = {SERIES["ω₀"]}، C = {C}، Γ₀ = {G0}، A = {A} (cm⁻¹).', '',
       f'ناتج الأداة: ω₀ = {pm(ser["an"]["w0"], ser["an"]["seW0"])}، C = {pm(ser["an"]["C"], ser["an"]["seC"])}، Γ₀ = {pm(ser["anG"]["G0"], ser["anG"]["seG0"])}، A = {pm(ser["anG"]["A"], ser["anG"]["seA"])}، dω/dT = {pm(ser["lw"]["b"], ser["lw"]["seb"], 5)} cm⁻¹/K.', '',
       '## الانزياح عن المرجع S10', '',
       f'S07: Δω = {pm(st["dw"], st["se"])} cm⁻¹ (الصحيح 0.800)، σ = {pm(st["stress"]["v"], st["stress"]["se"], 0)} MPa (الصحيح −400).', '',
       'S08: أنماط جديدة: ' + ', '.join(map(str, cm['S08_uc-Si_film.txt']['added'])) + '؛ أنماط غائبة: ' + (', '.join(map(str, cm['S08_uc-Si_film.txt']['lost'])) or 'لا شيء') + '.', '']
open(os.path.join(OUT, 'ANSWER_KEY.ar.md'), 'w', encoding='utf-8').write('\n'.join(md))
print('\n'.join(md))
