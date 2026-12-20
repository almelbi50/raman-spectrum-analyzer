"""Independent checks of src/core.js (Raman analysis for semiconductors and solids, v2).
1. Building blocks vs SciPy: arPLS baseline (Baek et al. 2015), Voigt profile (scipy.special.voigt_profile),
   Levenberg–Marquardt parameters and standard errors for Lorentzian, Gaussian, Voigt and Fano models (scipy.optimize.curve_fit),
   three-phonon anharmonic fit (curve_fit).
2. Monte Carlo on synthetic spectra with known bands, white and counting (Poisson) noise: bias and coverage of the ±SE intervals
   (expected ≈ 68 %; the robust HC3 errors run slightly conservative under white noise),
   and the false-alarm rate of the "significant shift" verdict.
3. Recovery of known physics: temperature series (ω₀, C, Γ₀, A), anti-Stokes temperature (n = 3 and 4), MoS₂ layer number,
   crystalline fraction of µc-Si, Fano q, stress from a shift, nm → cm⁻¹ conversion, Si calibration, cosmic-ray spike, parsing.
4. Instrument line skew (an asymmetric line written independently in Python), its Monte Carlo coverage and false-alarm rate,
   6H-SiC mode names, and the time taken by a wide spectrum.
    python tests/check_core.py"""
import json, os, subprocess, tempfile, sys, time
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.optimize import curve_fit
from scipy.special import voigt_profile

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(11)
cases, checks, report = [], [], []
def add(c, check, label): cases.append(c); checks.append((c['id'], check, label))
HCK = 1.438776877
def bose2(w0, T): return 1 + 2 / (np.exp(HCK * w0 / (2 * T)) - 1)
def lor(x, c, I, G): return I / (1 + (2 * (x - c) / G) ** 2)
def gau(x, c, I, G): return I * np.exp(-4 * np.log(2) * (x - c) ** 2 / G ** 2)
def voi(x, c, A, fL, gw): return A * voigt_profile(x - c, gw / (2 * np.sqrt(2 * np.log(2))), fL / 2)
def bwf(x, c, I, G, q): u = 2 * (x - c) / G; return I * (1 + q * u) ** 2 / (1 + u * u)
def band(name, bands): return next((b for b in bands if b.get('name') == name), None)
def cover(vals, ses, truth):
    v, s = np.array(vals, float), np.array(ses, float)
    return np.mean(np.abs(v - truth) <= s), (np.mean(v) - truth) / np.mean(s)

# ---------------------------------------------------------------- 1. building blocks vs SciPy
def arpls_ref(y, lam, ratio=1e-6, itermax=100):
    N = len(y); D = sparse.diags([1.0, -2.0, 1.0], [0, -1, -2], shape=(N, N - 2)); H = lam * D.dot(D.T); w = np.ones(N)
    for _ in range(itermax):
        W = sparse.spdiags(w, 0, N, N); z = spsolve(sparse.csc_matrix(W + H), w * y)
        d = y - z; dn = d[d < 0]; m = dn.mean(); s = dn.std(ddof=1)
        with np.errstate(over='ignore'): wt = 1 / (1 + np.exp(2 * (d - (2 * s - m)) / s))
        if np.linalg.norm(w - wt) / np.linalg.norm(w) < ratio: break
        w = wt
    return z
xs = np.arange(100, 1100, 1.0)
yb = 300 + 0.4 * (xs - 100) + 1500 * np.exp(-(xs - 100) / 300) + lor(xs, 520.7, 5000, 4) + gau(xs, 480, 400, 60) + gau(xs, 960, 80, 60) + 15 * rng.standard_normal(xs.size)
for lam in (1e5, 1e7):
    ref = arpls_ref(yb, lam)
    add({'id': f'arpls{lam:g}', 'op': 'arpls', 'y': yb.tolist(), 'lam': lam, 'ratio': 1e-6, 'maxIter': 100},
        lambda r, ref=ref: np.max(np.abs(np.array(r) - ref)) < 1e-6 * np.max(np.abs(ref)), f'arPLS λ={lam:g} vs SciPy transcription of Baek et al. (2015)')

xv = np.linspace(-60, 60, 601)
for fG, fL in ((2.0, 3.0), (2.5, 0.05), (0.3, 8.0), (6.0, 6.0)):
    ref = voi(xv, 0, 1, fL, fG)
    def chk_v(r, ref=ref):
        e = np.max(np.abs(np.array(r) - ref)) / np.max(ref); report.append(f'   max relative error {e:.1e}'); return e < 1e-9
    add({'id': f'voigt{fG}_{fL}', 'op': 'voigt', 'x': xv.tolist(), 'fG': fG, 'fL': fL}, chk_v, f'Voigt profile (Faddeeva, Weideman 1994) vs scipy.special.voigt_profile, fG = {fG}, fL = {fL}')

x1 = np.arange(380, 680, 0.6); xc, xsc = (x1[0] + x1[-1]) / 2, (x1[-1] - x1[0]) / 2
lin = lambda x, a0, a1: a0 + a1 * (x - xc) / xsc
MODELS = {
    'L': (lambda x, c1, i1, g1, c2, i2, g2, a0, a1: lor(x, c1, i1, g1) + lor(x, c2, i2, g2) + lin(x, a0, a1),
          [500, 600, 12, 521, 3000, 4, 30, -5], [498, 500, 10, 520, 2500, 5, 0, 0], [{'type': 'L'}, {'type': 'L'}], 15),
    'G': (lambda x, c1, i1, g1, c2, i2, g2, a0, a1: gau(x, c1, i1, g1) + gau(x, c2, i2, g2) + lin(x, a0, a1),
          [480, 400, 65, 560, 300, 30, 30, 10], [470, 350, 55, 555, 250, 25, 0, 0], [{'type': 'G'}, {'type': 'G'}], 15),
    'V': (lambda x, c1, A1, f1, c2, A2, f2, a0, a1: voi(x, c1, A1, f1, 2.0) + voi(x, c2, A2, f2, 2.0) + lin(x, a0, a1),
          [510.5, 3000, 12, 518.2, 8000, 4.5, 20, 5], [509, 2500, 10, 518, 7000, 4, 0, 0], [{'type': 'V', 'gw': 2.0}, {'type': 'V', 'gw': 2.0}], 10),
    'B': (lambda x, c1, i1, g1, c2, i2, g2, q, a0, a1: gau(x, c1, i1, g1) + bwf(x, c2, i2, g2, q) + lin(x, a0, a1),
          [480, 300, 65, 517, 2000, 9, -0.15, 20, 5], [475, 250, 55, 518, 1800, 8, -0.1, 0, 0], [{'type': 'G'}, {'type': 'B'}], 12),
}
for k, (fn, tr, p0, comps, sig) in MODELS.items():
    y = fn(x1, *tr) + sig * rng.standard_normal(x1.size)
    pr, cv = curve_fit(fn, x1, y, p0=p0, method='lm', maxfev=50000, xtol=1e-14, ftol=1e-14)
    def chk_lm(r, pr=pr, cv=cv):
        p = np.array(r['p']); se = np.sqrt(np.diag(np.array(r['cov']))); se0 = np.sqrt(np.diag(cv))
        a, b = np.max(np.abs(p - pr) / se0), np.max(np.abs(se - se0) / se0)
        report.append(f'   max|Δp|/SE = {a:.1e}, max|ΔSE|/SE = {b:.1e}'); return a < 1e-4 and b < 1e-3
    add({'id': 'lm' + k, 'op': 'lmfit', 'x': x1.tolist(), 'y': y.tolist(), 'p0': p0, 'lin': True, 'xc': xc, 'xs': xsc, 'comps': comps},
        chk_lm, f'Levenberg–Marquardt, {"+".join(c["type"] for c in comps)} model vs scipy.optimize.curve_fit: parameters and standard errors')

Tt = np.array([80, 150, 220, 300, 380, 460, 540, 620.]); Wt = 528 - 3 * bose2(528, Tt) + 0.02 * rng.standard_normal(Tt.size)
pa, ca = curve_fit(lambda T, w0, C: w0 + C * bose2(w0, T), Tt, Wt, p0=[527, -2.5], xtol=1e-14, ftol=1e-14)
def chk_an(r, pa=pa, ca=ca):
    se0 = np.sqrt(np.diag(ca)); p = np.array([r['w0'], r['C']]); se = np.array([r['seW0'], r['seC']])
    a, b = np.max(np.abs(p - pa) / se0), np.max(np.abs(se - se0) / se0); report.append(f'   max|Δp|/SE = {a:.1e}, max|ΔSE|/SE = {b:.1e}')
    return a < 1e-3 and b < 1e-2
add({'id': 'anh', 'op': 'anharmonic', 'T': Tt.tolist(), 'W': Wt.tolist()}, chk_an, 'Three-phonon fit ω(T) = ω₀ + C[1 + 2/(eˣ − 1)] vs curve_fit')

# ---------------------------------------------------------------- 2. Monte Carlo
N_MC = 200
SI = {'from': 300, 'to': 750, 'step': 0.8, 'noise': 20, 'background': {'a0': 150, 'a1': 60},
      'bands': [{'type': 'V', 'pos': 520.7, 'I': 2e4, 'fwhm': 3.0, 'gw': 2.0}]}
def chk_si(r):
    ok = True
    for key, sek, truth in (('pos', 'sePos', 520.7), ('gammaL', 'seGammaL', 3.0), ('area', 'seArea', 2e4)):
        bs = [band('LO/TO (Γ)', q['bands']) for q in r]; bs = [b for b in bs if b]
        c, bias = cover([b[key] for b in bs], [b[sek] for b in bs], truth)
        report.append(f'   {key}: coverage {c:.2f}, bias {bias:+.2f} SE ({len(bs)}/{len(r)} runs)')
        ok &= len(bs) == len(r) and 0.60 <= c <= 0.80 and abs(bias) < 0.3
    return ok
add({'id': 'mcSi', 'op': 'mc', 'n': N_MC, 'spec': SI, 'opts': {'preset': 'si', 'instr': 2.0}}, chk_si,
    f'Monte Carlo ({N_MC} spectra), Si Voigt band with baseline removal: ω, Γ_L and area unbiased, ±SE covers ≈ 68 %')
GE = {'from': 150, 'to': 500, 'step': 0.5, 'noise': 15, 'background': {'a0': 80, 'a1': -20},
      'bands': [{'type': 'L', 'pos': 300.5, 'I': 3000, 'fwhm': 3.5}]}
def chk_ge(r):
    ok = True
    for key, sek, truth in (('pos', 'sePos', 300.5), ('fwhm', 'seFwhm', 3.5), ('height', 'seHeight', 3000), ('tau', 'seTau', 5.308837 / 3.5)):
        bs = [band('LO/TO (Γ)', q['bands']) for q in r]; bs = [b for b in bs if b]
        c, bias = cover([b[key] for b in bs], [b[sek] for b in bs], truth)
        report.append(f'   {key}: coverage {c:.2f}, bias {bias:+.2f} SE')
        ok &= len(bs) == len(r) and 0.60 <= c <= 0.80 and abs(bias) < 0.3
    return ok
add({'id': 'mcGe', 'op': 'mc', 'n': N_MC, 'spec': GE, 'opts': {'preset': 'ge'}}, chk_ge,
    f'Monte Carlo ({N_MC}), Ge Lorentzian without instrument width: ω, FWHM, height and τ, coverage ≈ 68 %')
SIP = {'from': 300, 'to': 750, 'step': 0.8, 'poisson': True, 'background': {'a0': 150, 'a1': 60},
       'bands': [{'type': 'V', 'pos': 520.7, 'I': 4e5, 'fwhm': 3.0, 'gw': 2.0}, {'type': 'L', 'pos': 302, 'I': 900, 'fwhm': 15}]}
def chk_sip(r):
    ok = True
    for key, sek, truth in (('pos', 'sePos', 520.7), ('gammaL', 'seGammaL', 3.0), ('area', 'seArea', 4e5)):
        bs = [band('LO/TO (Γ)', q['bands']) for q in r]; bs = [b for b in bs if b]
        c, bias = cover([b[key] for b in bs], [b[sek] for b in bs], truth)
        report.append(f'   {key}: coverage {c:.2f}, bias {bias:+.2f} SE')
        ok &= len(bs) == len(r) and 0.60 <= c <= 0.80 and abs(bias) < 0.3
    mis = sum('misfit' in q['flags'] for q in r); report.append(f'   misfit warnings: {mis}/{len(r)}')
    return ok and mis <= 0.05 * len(r)
add({'id': 'mcSiP', 'op': 'mc', 'n': N_MC, 'spec': SIP, 'opts': {'preset': 'si', 'instr': 2.0}}, chk_sip,
    f'Monte Carlo ({N_MC}), counting (Poisson) noise, peak 100× the background: robust errors still cover ≈ 68 %, no false misfit warning')
MO = {'from': 330, 'to': 460, 'step': 0.5, 'noise': 8, 'background': {'a0': 60, 'a1': 20},
      'bands': [{'type': 'V', 'pos': 385.0, 'I': 1500, 'fwhm': 2.2, 'gw': 2.5}, {'type': 'V', 'pos': 403.8, 'I': 1800, 'fwhm': 4.5, 'gw': 2.5}]}
def chk_mo(r):
    ms = [q['metrics'].get('mos2') for q in r]; ms = [m for m in ms if m]
    c, bias = cover([m['dw'] for m in ms], [m['se'] for m in ms], 18.8)
    report.append(f'   Δω: coverage {c:.2f}, bias {bias:+.2f} SE, layers: {set(m["layers"] for m in ms)}')
    return len(ms) == len(r) and 0.60 <= c <= 0.80 and abs(bias) < 0.3 and all(m['layers'] == '1' for m in ms)
add({'id': 'mcMo', 'op': 'mc', 'n': N_MC, 'spec': MO, 'opts': {'preset': 'mos2', 'instr': 2.5, 'wmin': 300}}, chk_mo,
    f'Monte Carlo ({N_MC}), MoS₂ Δω = ω(A1g) − ω(E¹2g) with its covariance error, coverage ≈ 68 %, always one layer')

# zero shift: the "significant" verdict (|Δω| > 3 SE) should almost never fire
nul = [[dict(SI, seed=500 + 2 * k), dict(SI, seed=501 + 2 * k)] for k in range(100)]
def chk_null(r):
    rows = [w for q in r for w in q if w['name'] == 'LO/TO (Γ)']
    z = np.array([w['dw'] / w['se'] for w in rows]); fa = sum(w['sig'] for w in rows)
    report.append(f'   {len(rows)} independent pairs: SD of Δω/SE = {z.std():.2f} (expected 1), significant {fa}')
    return len(rows) == 100 and 0.8 < z.std() < 1.2 and fa <= 2
add({'id': 'null', 'op': 'pairs', 'pairs': nul, 'opts': {'preset': 'si', 'instr': 2.0}}, chk_null,
    'Shift comparison with no real shift (100 independent pairs): Δω/SE has unit spread and the 3-SE verdict rarely fires')
shf = [dict(SI, seed=600), dict(SI, seed=601, bands=[dict(SI['bands'][0], pos=521.7)])]
def chk_shift(r):
    w = r['cmp'][0]['rows'][0]; report.append(f'   Δω = {w["dw"]:.4f} ± {w["se"]:.4f}, σ = {w["stress"]["v"]:.0f} ± {w["stress"]["se"]:.0f} MPa')
    return w['sig'] and abs(w['dw'] - 1.0) < 3 * w['se'] and abs(w['stress']['v'] + 500) < 3 * w['stress']['se']
add({'id': 'shift', 'op': 'series', 'specs': shf, 'opts': {'preset': 'si', 'instr': 2.0}, 'ref': 0, 'cmp': {'strainK': -500, 'strainRef': 520.7}}, chk_shift,
    'Shift of +1.0 cm⁻¹ detected as significant; σ = K Δω = −500 MPa (compressive) recovered')

# ---------------------------------------------------------------- 3. physics recovered
Ts = [80, 150, 220, 300, 380, 460, 540, 620]
ser = [{'from': 100, 'to': 900, 'step': 0.7, 'seed': 10 + i, 'noise': 5, 'background': {'a0': 80, 'a1': 40},
        'bands': [{'type': 'V', 'pos': 528 - 3 * bose2(528, T), 'I': 2e4, 'fwhm': 0.8 + 1.3 * bose2(528, T), 'gw': 2}]} for i, T in enumerate(Ts)]
def chk_ser(r):
    c = r['ts'][0]; an, ag = c['an'], c['anG']
    report.append(f'   ω₀ = {an["w0"]:.4f} ± {an["seW0"]:.4f} (528), C = {an["C"]:.4f} ± {an["seC"]:.4f} (−3), Γ₀ = {ag["G0"]:.3f} ± {ag["seG0"]:.3f} (0.8), A = {ag["A"]:.4f} ± {ag["seA"]:.4f} (1.3)')
    return abs(an['w0'] - 528) < 3 * an['seW0'] + 1e-3 and abs(an['C'] + 3) < 3 * an['seC'] + 1e-3 and abs(ag['G0'] - 0.8) < 3 * ag['seG0'] + 0.01 and abs(ag['A'] - 1.3) < 3 * ag['seA'] + 0.01
add({'id': 'tser', 'op': 'series', 'specs': ser, 'temps': Ts, 'opts': {'preset': 'si', 'instr': 2}}, chk_ser,
    'Temperature series (8 spectra, Voigt): three-phonon ω(T) and Γ_L(T) parameters recovered')
sets = [[dict(q, seed=3000 + 40 * k + i, noise=0, poisson=True, background={'a0': 150, 'a1': 60}, bands=[dict(q['bands'][0], I=1e5)]) for i, q in enumerate(ser)] for k in range(60)]
def chk_tsmc(r):
    ok = True
    for lab, get, truth in (('ω₀', lambda q: (q['an']['w0'], q['an']['seW0']), 528), ('C', lambda q: (q['an']['C'], q['an']['seC']), -3),
                            ('Γ₀', lambda q: (q['anG']['G0'], q['anG']['seG0']), 0.8), ('A', lambda q: (q['anG']['A'], q['anG']['seA']), 1.3)):
        v = [get(q) for q in r]; c, bias = cover([a for a, b in v], [b for a, b in v], truth)
        report.append(f'   {lab}: coverage {c:.2f}, bias {bias:+.2f} SE'); ok &= 0.58 <= c <= 0.85 and abs(bias) < 0.35
    return ok
add({'id': 'tsmc', 'op': 'tsmc', 'sets': sets, 'temps': Ts, 'opts': {'preset': 'si', 'instr': 2}}, chk_tsmc,
    'Monte Carlo (60 temperature series × 8 spectra, Poisson noise): weighted three-phonon fit, errors cover ≈ 68 %')
nuL = 1e7 / 532
for T, n in ((300, 3), (500, 4)):
    w = 520.7; ras = ((nuL + w) / (nuL - w)) ** n * np.exp(-HCK * w / T)
    spec = {'from': -700, 'to': 800, 'step': 0.8, 'seed': 3, 'noise': 4, 'background': {'a0': 100, 'a1': 60, 'exp': [200, 400]},
            'bands': [{'type': 'V', 'pos': w, 'I': 2e4, 'fwhm': 3, 'gw': 2}, {'type': 'V', 'pos': -w, 'I': 2e4 * ras, 'fwhm': 3, 'gw': 2}]}
    def chk_as(r, T=T):
        q = [a for a in r['metrics'].get('asT', []) if 'T' in a][0]; report.append(f'   T = {q["T"]:.1f} ± {q["seT"]:.1f} K (true {T})')
        return abs(q['T'] - T) < 3 * q['seT']
    add({'id': f'as{T}', 'op': 'analyse', 'spec': spec, 'prep': {'xUnit': 'cm-1', 'laser': 532}, 'opts': {'preset': 'si', 'instr': 2, 'asExp': n}}, chk_as,
        f'Temperature from the anti-Stokes/Stokes ratio, {T} K, n = {n}')
for dw, L in ((18.8, '1'), (21.7, '2'), (23.3, '3'), (25.3, '4+')):
    e = 385.0 - (dw - 18.8) * 0.3; spec = dict(MO, seed=7, bands=[dict(MO['bands'][0], pos=e), dict(MO['bands'][1], pos=e + dw)])
    add({'id': f'mos2_{L}', 'op': 'analyse', 'spec': spec, 'opts': {'preset': 'mos2', 'instr': 2.5, 'wmin': 300}},
        lambda r, L=L, dw=dw: r['metrics']['mos2']['layers'] == L and abs(r['metrics']['mos2']['dw'] - dw) < 0.1, f'MoS₂ Δω = {dw} cm⁻¹ read as {L} layer(s) (Lee et al. 2010)')
xc_true = (np.pi / 2 * 150 * 14 + np.pi / 2 * 800 * 6) / ((np.pi / 2 * 150 * 14 + np.pi / 2 * 800 * 6) + 300 * 65 * np.sqrt(np.pi / (4 * np.log(2))))
uc = {'from': 150, 'to': 700, 'step': 1, 'seed': 7, 'noise': 5, 'background': {'a0': 200, 'a1': 100},
      'bands': [{'type': 'G', 'pos': 480, 'I': 300, 'fwhm': 65}, {'type': 'L', 'pos': 510, 'I': 150, 'fwhm': 14}, {'type': 'L', 'pos': 518.5, 'I': 800, 'fwhm': 6}]}
def chk_xc(r):
    x = r['metrics']['xc']; report.append(f'   Xc = {x["v"]:.4f} ± {x["se"]:.4f} (true {xc_true:.4f})'); return abs(x['v'] - xc_true) < 3 * x['se']
add({'id': 'xc', 'op': 'analyse', 'spec': uc, 'opts': {'preset': 'si'}}, chk_xc, 'Microcrystalline Si: Gaussian a-Si band found in the residuals, Xc (Bustarret et al. 1988) recovered')
fano = {'from': 350, 'to': 700, 'step': 0.5, 'seed': 9, 'noise': 10, 'background': {'a0': 100}, 'bands': [{'type': 'B', 'pos': 518, 'I': 2000, 'fwhm': 9, 'q': -0.15}]}
def chk_fano(r):
    b = [q for q in r['bands'] if q['type'] == 'B'][0]; report.append(f'   q = {b["q"]:.4f} ± {b["seQ"]:.4f}, Γ = {b["fwhm"]:.3f} ± {b["seFwhm"]:.3f}')
    return abs(b['q'] + 0.15) < 3 * b['seQ'] and abs(b['fwhm'] - 9) < 3 * b['seFwhm'] and abs(b['pos'] - 518) < 3 * b['sePos']
add({'id': 'fano', 'op': 'analyse', 'spec': fano, 'opts': {'preset': 'si', 'fano': True}}, chk_fano, 'Doped Si: Fano (BWF) band, q, Γ and ω₀ recovered')
# nm axis: the same Ge band written as absolute wavelength
xg = np.arange(150, 500, 0.5); yg = 80 + lor(xg, 300.5, 3000, 3.5) + 10 * rng.standard_normal(xg.size)
add({'id': 'nm', 'op': 'analyse', 'x': (1e7 / (1e7 / 532 - xg)).tolist(), 'y': yg.tolist(), 'prep': {'xUnit': 'nm', 'laser': 532}, 'opts': {'preset': 'ge'}},
    lambda r: abs(band('LO/TO (Γ)', r['bands'])['pos'] - 300.5) < 0.05 and 'converted' in r['warnings0'], 'Absolute wavelength (nm) converted to Raman shift: Δν̃ = 10⁷/λ₀ − 10⁷/λ')
xs2 = np.arange(300, 750, 0.8); ys2 = 100 + voi(xs2, 522.0, 2e4, 3, 2) + 10 * rng.standard_normal(xs2.size)
add({'id': 'cal', 'op': 'analyse', 'x': xs2.tolist(), 'y': ys2.tolist(), 'prep': {'xUnit': 'cm-1', 'siMeasured': 522.0}, 'opts': {'preset': 'si', 'instr': 2}},
    lambda r: abs(r['offset'] + 1.3) < 1e-9 and abs(band('LO/TO (Γ)', r['bands'])['pos'] - 520.7) < 0.02 and 'stresscal' in r['flags'],
    'Si calibration shifts the axis by 520.7 − 522.0 cm⁻¹, and stress from that same band is flagged as meaningless')
ysp = 100 + voi(xs2, 520.7, 2e4, 3, 2) + 10 * rng.standard_normal(xs2.size); ysp[300] += 3000
add({'id': 'spike', 'op': 'analyse', 'x': xs2.tolist(), 'y': ysp.tolist(), 'opts': {'preset': 'si', 'instr': 2}},
    lambda r: 'spike' in r['warnings'] and len(r['bands']) == 1, 'A one-point cosmic-ray spike is reported and not fitted as a band')
add({'id': 'parse', 'op': 'parse', 'text': 'Shift;Int\n' + '\n'.join(f'{v:.1f};{(100 + i) / 10:.1f}'.replace('.', ',').translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')) for i, v in enumerate(np.arange(100, 140, 1.0)))},
    lambda r: r['x'][0] == 100 and abs(r['y'][1] - 10.1) < 1e-9 and r['unit'] == 'cm-1', 'Parsing: semicolon delimiter, decimal comma and Arabic digits')

# ---------------------------------------------------------------- 4. instrument line skew, SiC polytypes, speed
# an asymmetric line written independently here: split Lorentzian with HWHM (W + δ)/2 below the centre and (W − δ)/2 above
def split_lor(x, c, I, W, d):
    hw = np.where(x < c, (W + d) / 2, (W - d) / 2); return I / (1 + ((x - c) / hw) ** 2)
xk = np.arange(380, 680, 0.48)
yk = 50 + 0.05 * (xk - 380) + split_lor(xk, 520.7, 1000, 9.0, 2.4)
yk = rng.poisson(np.maximum(yk, 0)).astype(float)
def chk_skew(r):
    e, b = r['skewEst'], band('LO/TO (Γ)', r['bands'])
    report.append(f"   δ = {e['d']:.3f} ± {e['se']:.3f} (true 2.4), ΔBIC = {e['dBIC']:.0f}; ω = {b['pos']:.3f} ± {b['sePos']:.3f} (true 520.7), FWHM = {b['fwhm']:.2f} (true 9.0); bands {len(r['bands'])}, flags {r['flags']}")
    return e['use'] and abs(e['d'] - 2.4) < 3 * e['se'] and abs(b['pos'] - 520.7) < 3 * b['sePos'] and abs(b['fwhm'] - 9) < 3 * b['seFwhm'] and len(r['bands']) == 1 and 'misfit' not in r['flags']
add({'id': 'skew', 'op': 'analyse', 'x': xk.tolist(), 'y': yk.tolist(), 'opts': {'preset': 'si', 'skew': 'auto'}}, chk_skew,
    'Asymmetric instrument line (split Lorentzian written in Python, δ = 2.4, Poisson noise): δ estimated, one band at the line maximum, no misfit')
def chk_noskew(r):
    report.append(f"   without skew: {len(r['bands'])} bands, positions {[round(b['pos'], 2) for b in r['bands']]}, flags {r['flags']}")
    return len(r['bands']) > 1 or 'misfit' in r['flags']
add({'id': 'noskew', 'op': 'analyse', 'x': xk.tolist(), 'y': yk.tolist(), 'opts': {'preset': 'si'}}, chk_noskew,
    'The same line fitted without skew is split or flagged as a misfit (the defect seen on published spectra)')
def chk_skmc(r):
    d = [q['skewEst']['d'] for q in r]; sd = [q['skewEst']['se'] for q in r]
    P = [band('LO/TO (Γ)', q['bands']) for q in r]; P = [p for p in P if p]
    cd, bd = cover(d, sd, 2.0); cp, bp = cover([p['pos'] for p in P], [p['sePos'] for p in P], 520.7)
    mis = sum('misfit' in q['flags'] for q in r)
    report.append(f'   δ: coverage {cd:.2f}, bias {bd:+.2f} SE;  ω: coverage {cp:.2f}, bias {bp:+.2f} SE ({len(P)}/{len(r)} named);  misfit {mis}/{len(r)}')
    return 0.6 <= cd <= 0.9 and 0.6 <= cp <= 0.9 and abs(bp) < 0.3 and len(P) == len(r) and mis <= 0.05 * len(r)
add({'id': 'skmc', 'op': 'mc', 'n': 100, 'spec': {'from': 400, 'to': 650, 'step': 0.5, 'bands': [{'pos': 520.7, 'I': 2000, 'fwhm': 5}], 'skew': 2.0, 'poisson': True, 'background': {'a0': 100}},
     'opts': {'preset': 'si', 'skew': 'auto'}}, chk_skmc, 'Monte Carlo (100), skewed Si line, Poisson noise: δ and ω errors cover ≈ 68 %, ω unbiased')
def chk_sknull(r):
    used = sum(bool(q['skewEst'] and q['skewEst']['use']) for q in r)
    report.append(f'   symmetric lines read as skewed: {used}/{len(r)}')
    return used <= 0.05 * len(r)
add({'id': 'sknull', 'op': 'mc', 'n': 100, 'spec': {'from': 400, 'to': 650, 'step': 0.5, 'bands': [{'pos': 520.7, 'I': 2000, 'fwhm': 5}], 'poisson': True, 'background': {'a0': 100}},
     'opts': {'preset': 'si', 'skew': 'auto'}}, chk_sknull, 'Monte Carlo (100), symmetric line: skew is not adopted (false-alarm rate ≤ 5 %)')
sic6 = [(150, 300, 3), (241, 250, 4), (266, 500, 3.5), (504, 200, 4), (514, 150, 3), (767, 3000, 5), (789, 8000, 4.5), (797, 1500, 3.5), (889, 300, 5), (965, 4000, 7)]
def chk_sic6(r):
    want = {767: 'E₂ (FTO 6/6)', 789: 'E₂ (FTO 2/6)', 797: 'E₁ (FTO 0)', 965: 'A₁ (LO)', 266: 'E₂ (FTA 6/6)'}
    got = {c: next((b['name'] for b in r['bands'] if abs(b['pos'] - c) < 1), None) for c in want}
    report.append(f'   {got}')
    return all(got[c] == n for c, n in want.items())
add({'id': 'sic6', 'op': 'analyse', 'spec': {'from': 100, 'to': 1100, 'step': 0.5, 'bands': [{'pos': c, 'I': i, 'fwhm': w} for c, i, w in sic6], 'noise': 10, 'background': {'a0': 200, 'a1': 100}},
     'opts': {'preset': 'sic6h'}}, chk_sic6, '6H-SiC preset names the folded modes at 767, 789, 797, 266 and 965 cm⁻¹ (Nakashima & Harima 1997)')
wide = [(c, 200 + 37 * k % 900, 3 + (k % 5)) for k, c in enumerate(range(150, 1300, 70))]
def chk_speed(r):
    found = sum(any(abs(b['pos'] - c) < 0.5 for b in r['bands']) for c, _, _ in wide)
    report.append(f"   {len(wide)} bands over 150–1300 cm⁻¹ with a broad hump: {found} found, {r['ms']} ms")
    return found == len(wide) and r['ms'] < 3000
add({'id': 'speed', 'op': 'analyse', 'spec': {'from': 90, 'to': 1350, 'step': 0.48, 'bands': [{'pos': c, 'I': i, 'fwhm': w} for c, i, w in wide] + [{'type': 'G', 'pos': 700, 'I': 150, 'fwhm': 400}],
     'poisson': True, 'background': {'a0': 300, 'exp': [2000, 150]}}, 'opts': {'preset': 'generic'}}, chk_speed,
    'Speed: wide spectrum (2600 points, 17 bands, broad hump) analysed in under 3 s, every band found')

# ---------------------------------------------------------------- run
with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as f: json.dump(cases, f); tmp = f.name
t0 = time.time()
res = json.loads(subprocess.run(['node', os.path.join(HERE, 'run_core.js'), tmp], capture_output=True, text=True, encoding='utf-8', check=True).stdout)
os.unlink(tmp)
fails = 0
for cid, chk, label in checks:
    r = res[cid]
    if isinstance(r, dict) and 'error' in r: ok = False; print('ERROR', cid, r['error'][:400])
    else:
        try: ok = bool(chk(r))
        except Exception as e: ok = False; print('EXC', cid, repr(e))
    print(('PASS ' if ok else 'FAIL ') + label)
    for line in report: print(line)
    report.clear(); fails += not ok
print(f'\n{len(checks) - fails}/{len(checks)} passed in {time.time() - t0:.0f} s')
sys.exit(1 if fails else 0)
