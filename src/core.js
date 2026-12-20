/* PHY-LAB Raman Spectrum Analyzer: computation core (no DOM).
   Used by the web page and by the Node tests.
   Methods and their sources:
   - Raman shift from absolute wavelength: Δν̃ = 10⁷/λ₀ − 10⁷/λ (cm⁻¹, nm); the anti-Stokes side is kept (negative shifts)
   - Baseline: asymmetrically reweighted penalized least squares (arPLS) ........ Baek et al. (2015)
   - Band shapes: Lorentzian, Gaussian, Voigt with the instrument width fixed (Faddeeva function, Weideman 1994),
     Breit–Wigner–Fano for doped semiconductors .................................. Fano (1961)
   - Least squares: Levenberg–Marquardt; robust (HC3 sandwich) covariance for counting noise .. MacKinnon & White (1985)
     (lmfit without opt.robust gives s²(JᵀJ)⁻¹ as scipy.optimize.curve_fit); delta method for derived quantities
   - Extra bands from the residual: Bayesian information criterion
   - Phonon lifetime τ = 1/(2πcΓ) from the Lorentzian (homogeneous) width
   - Temperature dependence: linear dω/dT and dΓ/dT; three-phonon decay ......... Balkanski et al. (1983); Klemens (1966)
   - Temperature from the anti-Stokes/Stokes ratio (Bose–Einstein occupation)
   - Stress from the shift, σ = K Δω (silicon K ≈ −500 MPa per cm⁻¹) ............. De Wolf (1996)
   - MoS₂ layer number from ω(A1g) − ω(E¹2g) .................................... Lee et al. (2010)
   - Graphene: L_D from I_D/I_G ................................................ Cançado et al. (2011)  */
(function (root) {
  'use strict';
  var VERSION = '2.1';
  var HC = 1239.841984;                       // eV·nm
  var SI_REF = 520.7;                         // cm⁻¹, crystalline silicon at room temperature (calibration)
  var HCK = 1.438776877;                      // hc/k in cm·K
  var TAU_C = 5.308837;                       // 1/(2πc) in ps·cm⁻¹: τ (ps) = 5.3088 / Γ (cm⁻¹)

  // ------------------------------------------------------------------ numbers and parsing
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩', FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  function normDigits(s) {
    return s.replace(/[٠-٩]/g, function (d) { return AR_DIGITS.indexOf(d); })
            .replace(/[۰-۹]/g, function (d) { return FA_DIGITS.indexOf(d); })
            .replace(/٫/g, '.').replace(/[−–]/g, '-').replace(/ /g, ' ');
  }
  function num(tok, decComma) {
    if (tok == null) return NaN;
    var t = String(tok).trim().replace(/^"|"$/g, '');
    if (decComma) t = t.replace(',', '.');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function splitLine(line, d) { return d === 'ws' ? line.trim().split(/\s+/) : line.split(d); }
  function parse(text, name) {
    text = normDigits(String(text).replace(/^﻿/, ''));
    var lines = text.split(/\r\n|\r|\n/), best = null;
    ['\t', ';', ',', 'ws'].forEach(function (d) {
      [false, true].forEach(function (dc) {
        if (dc && d === ',') return;
        var cols = {};
        for (var i = 0; i < lines.length; i++) {
          var p = splitLine(lines[i], d).filter(function (t) { return t.trim() !== ''; });
          if (p.length < 2) continue;
          if (p.every(function (t) { return !isNaN(num(t, dc)); })) cols[p.length] = (cols[p.length] || 0) + 1;
        }
        var nc = 0, cnt = 0;
        for (var k in cols) if (cols[k] > cnt || (cols[k] === cnt && +k > nc)) { cnt = cols[k]; nc = +k; }
        if (!best || cnt > best.cnt || (cnt === best.cnt && nc > best.nc)) best = { d: d, dc: dc, cnt: cnt, nc: nc };
      });
    });
    if (!best || best.cnt < 10) throw new Error('nodata');
    var header = '', data = [], first = -1;
    for (var i = 0; i < lines.length; i++) {
      var p = splitLine(lines[i], best.d).filter(function (t) { return t.trim() !== ''; });
      if (p.length === best.nc && p.every(function (t) { return !isNaN(num(t, best.dc)); })) {
        if (first < 0) first = i;
        data.push(p.map(function (t) { return num(t, best.dc); }));
      } else if (first < 0 && lines[i].trim() !== '') header = lines[i];
    }
    var hdr = header ? splitLine(header, best.d === 'ws' ? (/\t/.test(header) ? '\t' : 'ws') : best.d)
      .map(function (s) { return s.trim().replace(/^"|"$/g, ''); }).filter(function (s) { return s !== ''; }) : [];
    var x = data.map(function (r) { return r[0]; }), series = [];
    for (var c = 1; c < best.nc; c++)
      series.push({ label: hdr.length === best.nc ? hdr[c] : (best.nc > 2 ? name + ' · ' + c : name), y: data.map(function (r) { return r[c]; }) });
    var xh = hdr.length === best.nc ? hdr[0] : header;
    return { name: name, x: x, series: series, header: header, xHeader: xh, guess: { xUnit: guessXUnit(x, xh) } };
  }
  function guessXUnit(x, h) {
    h = h || '';
    if (/cm\s*\^?-1|cm⁻¹|cm-1|1\/cm|shift|wavenumber|raman/i.test(h)) return 'cm-1';
    if (/\bnm\b|wavelength|λ/i.test(h)) return 'nm';
    var mn = Infinity, mx = -Infinity;
    for (var i = 0; i < x.length; i++) { if (x[i] < mn) mn = x[i]; if (x[i] > mx) mx = x[i]; }
    // an absolute-wavelength Raman spectrum of carbon spans ~40–130 nm just above the laser line
    if (mn > 350 && mx < 1100 && mx - mn < 250) return 'nm';
    return 'cm-1';
  }

  // ------------------------------------------------------------------ helpers
  function median(a) { var b = a.slice().sort(function (p, q) { return p - q; }), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; }
  function invert(M) {                        // Gauss–Jordan with partial pivoting; null if singular
    var n = M.length, a = M.map(function (r, i) { var e = r.slice(); for (var j = 0; j < n; j++) e.push(i === j ? 1 : 0); return e; });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (!(Math.abs(a[p][c]) > 1e-300)) return null;
      var t = a[c]; a[c] = a[p]; a[p] = t;
      var d = a[c][c]; for (var k = 0; k < 2 * n; k++) a[c][k] /= d;
      for (r = 0; r < n; r++) if (r !== c && a[r][c] !== 0) { var f = a[r][c]; for (k = c; k < 2 * n; k++) a[r][k] -= f * a[c][k]; }
    }
    return a.map(function (r) { return r.slice(n); });
  }
  function solveSym(A, b) {                   // small dense system via Cholesky; falls back to inverse
    var n = b.length, L = [], i, j, k;
    for (i = 0; i < n; i++) { L.push(new Array(n).fill(0)); }
    for (i = 0; i < n; i++) for (j = 0; j <= i; j++) {
      var s = A[i][j]; for (k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) { if (!(s > 0)) { var inv = invert(A); return inv ? inv.map(function (r) { return r.reduce(function (q, v, m) { return q + v * b[m]; }, 0); }) : null; } L[i][i] = Math.sqrt(s); }
      else L[i][j] = s / L[j][j];
    }
    var z = new Array(n), x = new Array(n);
    for (i = 0; i < n; i++) { var t = b[i]; for (k = 0; k < i; k++) t -= L[i][k] * z[k]; z[i] = t / L[i][i]; }
    for (i = n - 1; i >= 0; i--) { var u = z[i]; for (k = i + 1; k < n; k++) u -= L[k][i] * x[k]; x[i] = u / L[i][i]; }
    return x;
  }
  // ------------------------------------------------------------------ preparation
  /* x, y raw columns. opts: {xUnit:'cm-1'|'nm', laser (nm; required for 'nm'), siMeasured (cm⁻¹, optional), siRef}.
     Returns ascending Raman shift w (cm⁻¹, calibration offset applied; negative = anti-Stokes) and intensity y. */
  function prepare(x, y, opts) {
    opts = opts || {};
    var warn = [], pts = [], laser = +opts.laser, hasLaser = laser > 200 && laser < 2000;
    if (opts.xUnit === 'nm' && !hasLaser) throw new Error('laser');
    for (var i = 0; i < x.length; i++) if (isFinite(x[i]) && isFinite(y[i])) pts.push([opts.xUnit === 'nm' ? 1e7 / laser - 1e7 / x[i] : x[i], y[i]]);
    if (pts.length < 30) throw new Error('fewpoints');
    if (opts.xUnit === 'nm') warn.push({ k: 'converted' });
    pts.sort(function (a, b) { return a[0] - b[0]; });
    var u = [];
    for (i = 0; i < pts.length; i++) {
      if (u.length && Math.abs(pts[i][0] - u[u.length - 1][0]) < 1e-9) { var l = u[u.length - 1]; l[1] = (l[1] * l[2] + pts[i][1]) / (l[2] + 1); l[2]++; }
      else u.push([pts[i][0], pts[i][1], 1]);
    }
    var off = 0, sm = opts.siMeasured;
    if (sm != null && sm !== '' && isFinite(+sm)) {
      off = (opts.siRef != null && opts.siRef !== '' && isFinite(+opts.siRef) ? +opts.siRef : SI_REF) - +sm;
      if (Math.abs(off) > 30) warn.push({ k: 'bigoffset', v: off });
    }
    var W = u.map(function (p) { return p[0] + off; }), Y = u.map(function (p) { return p[1]; });
    var d = []; for (i = 1; i < W.length; i++) d.push(W[i] - W[i - 1]);
    if (W.filter(function (v) { return v >= 0; }).length < W.length / 2) warn.push({ k: 'antistokes' });
    var mx = Math.max.apply(null, Y);
    if (mx > 0 && Y.filter(function (v) { return v >= mx * 0.9999; }).length > 3) warn.push({ k: 'saturated' });
    return { w: W, y: Y, step: median(d), offset: off, laser: hasLaser ? laser : null, EL: hasLaser ? HC / laser : null,
             range: [W[0], W[W.length - 1]], warnings: warn };
  }

  // ------------------------------------------------------------------ arPLS baseline (Baek et al. 2015)
  /* Solve (W + λ DᵀD) z = W y with D the second-difference matrix: a symmetric pentadiagonal system,
     factorised as LDLᵀ in O(n). */
  function whittaker(y, w, lam) {
    var n = y.length, i;
    var a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n);   // diag, 1st and 2nd off-diagonals
    for (i = 0; i < n; i++) a[i] = w[i] + lam * (i === 0 || i === n - 1 ? 1 : (i === 1 || i === n - 2 ? 5 : 6));
    for (i = 0; i < n - 1; i++) b[i] = lam * (i === 0 || i === n - 2 ? -2 : -4);
    for (i = 0; i < n - 2; i++) c[i] = lam;
    if (n < 5) { for (i = 0; i < n; i++) a[i] = w[i] + lam * 2; }
    // LDLᵀ with unit lower L having bands l1, l2
    var D = new Float64Array(n), l1 = new Float64Array(n), l2 = new Float64Array(n);
    for (i = 0; i < n; i++) {
      var di = a[i];
      if (i >= 1) di -= l1[i - 1] * l1[i - 1] * D[i - 1];
      if (i >= 2) di -= l2[i - 2] * l2[i - 2] * D[i - 2];
      D[i] = di;
      if (i < n - 1) { var e = b[i]; if (i >= 1) e -= l2[i - 1] * l1[i - 1] * D[i - 1]; l1[i] = e / di; }
      if (i < n - 2) l2[i] = c[i] / di;
    }
    var z = new Float64Array(n);
    for (i = 0; i < n; i++) { var t = w[i] * y[i]; if (i >= 1) t -= l1[i - 1] * z[i - 1]; if (i >= 2) t -= l2[i - 2] * z[i - 2]; z[i] = t; }
    for (i = 0; i < n; i++) z[i] /= D[i];
    for (i = n - 1; i >= 0; i--) { if (i < n - 1) z[i] -= l1[i] * z[i + 1]; if (i < n - 2) z[i] -= l2[i] * z[i + 2]; }
    return z;
  }
  /* lam: smoothness; ratio: stop when ‖w_new − w‖/‖w‖ < ratio. */
  function arpls(y, lam, ratio, maxIter) {
    var n = y.length, w = new Float64Array(n).fill(1), z, it;
    ratio = ratio || 1e-6; maxIter = maxIter || 100;
    // floor for the spread of the negative residuals: a noiseless curve would make the weights a step function
    var ymin = Infinity, ymax = -Infinity; for (var q = 0; q < n; q++) { if (y[q] < ymin) ymin = y[q]; if (y[q] > ymax) ymax = y[q]; }
    var sFloor = 1e-4 * (ymax - ymin);
    for (it = 0; it < maxIter; it++) {
      z = whittaker(y, w, lam);
      var neg = [], i;
      for (i = 0; i < n; i++) { var d = y[i] - z[i]; if (d < 0) neg.push(d); }
      if (neg.length < 2) break;
      var m = 0; neg.forEach(function (v) { m += v; }); m /= neg.length;
      var s = 0; neg.forEach(function (v) { s += (v - m) * (v - m); }); s = Math.sqrt(s / (neg.length - 1));
      if (!(s > sFloor)) s = sFloor;
      if (!(s > 0)) break;
      var num2 = 0, den = 0, wt = new Float64Array(n);
      for (i = 0; i < n; i++) {
        var arg = 2 * ((y[i] - z[i]) - (2 * s - m)) / s;
        wt[i] = arg > 700 ? 0 : 1 / (1 + Math.exp(arg));
        num2 += (w[i] - wt[i]) * (w[i] - wt[i]); den += w[i] * w[i];
      }
      w = wt;
      if (Math.sqrt(num2 / den) < ratio) break;
    }
    return { z: Array.from(z), w: Array.from(w), iter: it + 1 };
  }
  /* The Whittaker smoother passes half amplitude at period 2π·λ^(1/4) samples, so a baseline "length"
     L (cm⁻¹) maps to λ = (L / (2π·step))⁴: the same L gives the same baseline at any point density. */
  function lambdaFor(L, step) { return Math.pow(L / (2 * Math.PI * step), 4); }
  // ------------------------------------------------------------------ band shapes
  /* Faddeeva function w(z) for Im z ≥ 0 by Weideman's (1994) rational expansion with N = 32 terms. */
  var WN = 32, WL = Math.sqrt(WN / Math.SQRT2), SQPI = Math.sqrt(Math.PI);
  var WA = (function () {
    var M = 2 * WN, M2 = 2 * M, f = [0], k, j, m;
    for (k = -M + 1; k <= M - 1; k++) { var t = WL * Math.tan(k * Math.PI / M2); f.push(Math.exp(-t * t) * (WL * WL + t * t)); }
    var g = []; for (j = 0; j < M2; j++) g.push(f[(j + M2 / 2) % M2]);
    var a = []; for (j = 0; j <= WN; j++) { var s = 0; for (m = 0; m < M2; m++) s += g[m] * Math.cos(2 * Math.PI * j * m / M2); a.push(s / M2); }
    var out = []; for (j = WN; j >= 1; j--) out.push(a[j]);
    return out;
  })();
  function cdiv(ar, ai, br, bi) { var d = br * br + bi * bi; return [(ar * br + ai * bi) / d, (ai * br - ar * bi) / d]; }
  function faddeeva(zr, zi) {                 // [Re w, Im w]
    var mr = WL + zi, mi = -zr, Z = cdiv(WL - zi, zr, mr, mi), Pr = WA[0], Pi = 0;
    for (var k = 1; k < WA.length; k++) { var tr = Pr * Z[0] - Pi * Z[1] + WA[k], ti = Pr * Z[1] + Pi * Z[0]; Pr = tr; Pi = ti; }
    var A = cdiv(2 * Pr, 2 * Pi, mr * mr - mi * mi, 2 * mr * mi), B = cdiv(1 / SQPI, 0, mr, mi);
    return [A[0] + B[0], A[1] + B[1]];
  }
  var FG2S = 1 / (2 * Math.sqrt(2 * Math.LN2));
  /* Area-normalised Voigt profile at x − ω = xd for Gaussian FWHM fG and Lorentzian FWHM fL;
     grad[0] = ∂V/∂xd, grad[1] = ∂V/∂fL (from w′(z) = −2zw + 2i/√π). */
  function voigt(xd, fG, fL, grad) {
    var s = fG * FG2S, c = s * Math.SQRT2, zr = xd / c, zi = fL / 2 / c, w = faddeeva(zr, zi), k = 1 / (s * Math.sqrt(2 * Math.PI));
    if (grad) {
      var dr = -2 * (zr * w[0] - zi * w[1]), di = -2 * (zr * w[1] + zi * w[0]) + 2 / SQPI;
      grad[0] = k * dr / c; grad[1] = -k * di / c / 2;
    }
    return k * w[0];
  }
  /* Lorentzian [ω, I, Γ]: I/(1 + u²), u = 2(x − ω)/Γ; area (π/2)IΓ.
     Gaussian   [ω, I, Γ]: I exp(−4 ln2 (x − ω)²/Γ²); area IΓ√(π/4ln2).
     Voigt      [ω, A, Γ_L] with the Gaussian (instrument) FWHM fixed: A·V(x − ω); A is the area.
     BWF        [ω, I0, Γ, q], q = 1/Q: I0 (1 + qu)²/(1 + u²); maximum I0(1 + q²) at ω + qΓ/2.
     Instrument skew δ = HWHM(low side) − HWHM(high side) (cm⁻¹): for L, G and V the low side is stretched by
     sL = 1 + δ/Γ and the high side by sR = 1 − δ/Γ (Γ the band's FWHM when the group is set up). sL + sR = 2, so the
     FWHM, the height and the area keep their symmetric formulas, and ω is the maximum of the line. The effect fades
     as Γ grows beyond δ, as for a band convolved with a narrow asymmetric instrument function. */
  var NP = { L: 3, G: 3, V: 3, B: 4 }, G4 = 4 * Math.LN2;
  function shape(c, x, p, o, grad) {
    var type = c.type || c, w0 = p[o], sk = type !== 'B' && c.sL ? (x < w0 ? c.sL : c.sR) : 1;
    if (type === 'V') {
      var A = p[o + 1], gv = grad ? [0, 0] : null, vv = voigt((x - w0) / sk, c.gw, p[o + 2], gv);
      if (grad) { grad[0] = -A * gv[0] / sk; grad[1] = vv; grad[2] = A * gv[1]; }
      return A * vv;
    }
    var I = p[o + 1], G = p[o + 2];
    if (type === 'G') {
      var dd = (x - w0) / sk, e = Math.exp(-G4 * dd * dd / (G * G)), ve = I * e;
      if (grad) { grad[0] = ve * 2 * G4 * dd / (G * G * sk); grad[1] = e; grad[2] = ve * 2 * G4 * dd * dd / (G * G * G); }
      return ve;
    }
    var u = 2 * (x - w0) / (G * sk), den = 1 + u * u;
    if (type === 'L') {
      var v = I / den;
      if (grad) { var dv = -2 * u * I / (den * den); grad[0] = dv * (-2 / (G * sk)); grad[1] = 1 / den; grad[2] = dv * (-u / G); }
      return v;
    }
    var q = p[o + 3], f = 1 + q * u, val = I * f * f / den;
    if (grad) {
      var du = 2 * I * f * (q - u) / (den * den);
      grad[0] = du * (-2 / G); grad[1] = f * f / den; grad[2] = du * (-u / G); grad[3] = 2 * I * f * u / den;
    }
    return val;
  }
  /* model: {comps:[{type, gw}], lin, xc, xs}; the two linear-background terms follow the bands. */
  function evalModel(model, x, p, J) {
    var n = x.length, out = new Array(n), g = [0, 0, 0, 0], np = p.length;
    for (var i = 0; i < n; i++) {
      var o = 0, s = 0, row = J ? (J[i] && J[i].length === np ? J[i] : (J[i] = new Float64Array(np))) : null;
      for (var k = 0; k < model.comps.length; k++) {
        var c = model.comps[k];
        s += shape(c, x[i], p, o, row ? g : null);
        if (row) for (var m = 0; m < NP[c.type]; m++) row[o + m] = g[m];
        o += NP[c.type];
      }
      if (model.lin) { var xs = (x[i] - model.xc) / model.xs; s += p[o] + p[o + 1] * xs; if (row) { row[o] = 1; row[o + 1] = xs; } }
      out[i] = s;
    }
    return out;
  }

  // ------------------------------------------------------------------ Levenberg–Marquardt
  /* Minimises Σ (y − f)². lo/hi: box bounds (projected). Returns p, covariance s²(JᵀJ)⁻¹, s, SSR. */
  function lmfit(model, x, y, p0, lo, hi, opt) {
    opt = opt || {};
    var p = p0.slice(), np = p.length, n = x.length, mu = 1e-3, maxIt = opt.maxIter || 400;
    function clamp(q) { for (var i = 0; i < np; i++) { if (lo && q[i] < lo[i]) q[i] = lo[i]; if (hi && q[i] > hi[i]) q[i] = hi[i]; } return q; }
    clamp(p);
    function ssr(f) { var s = 0; for (var i = 0; i < n; i++) { var r = y[i] - f[i]; s += r * r; } return s; }
    var J = new Array(n), f = evalModel(model, x, p, J), S = ssr(f), it, conv = false, hist = [];
    for (it = 0; it < maxIt; it++) {
      var A = [], g = new Array(np).fill(0), i, j, k;
      for (i = 0; i < np; i++) A.push(new Array(np).fill(0));
      for (k = 0; k < n; k++) {
        var r = y[k] - f[k], row = J[k];
        for (i = 0; i < np; i++) { if (row[i] === 0) continue; g[i] += row[i] * r; for (j = 0; j <= i; j++) A[i][j] += row[i] * row[j]; }
      }
      for (i = 0; i < np; i++) for (j = 0; j < i; j++) A[j][i] = A[i][j];
      var improved = false;
      for (var tries = 0; tries < 30; tries++) {
        var B = A.map(function (rw, a) { return rw.map(function (v, b) { return a === b ? v + mu * (v > 0 ? v : 1e-12) : v; }); });
        var d = solveSym(B, g);
        if (!d) { mu *= 10; continue; }
        // active set: a parameter sitting on a bound whose step points outside is held fixed and the step re-solved
        var act = []; for (i = 0; i < np; i++) if ((lo && p[i] <= lo[i] && d[i] < 0) || (hi && p[i] >= hi[i] && d[i] > 0)) act.push(i);
        if (act.length) {
          for (var ai = 0; ai < act.length; ai++) { var q0 = act[ai]; for (j = 0; j < np; j++) { B[q0][j] = 0; B[j][q0] = 0; } B[q0][q0] = 1; }
          var g2 = g.slice(); act.forEach(function (q0) { g2[q0] = 0; });
          d = solveSym(B, g2); if (!d) { mu *= 10; continue; }
        }
        var pt = clamp(p.map(function (v, a) { return v + d[a]; }));
        var ft = evalModel(model, x, pt, null), St = ssr(ft);
        if (St <= S) {
          var Jt = J; evalModel(model, x, pt, Jt);
          var rel = (S - St) / (S || 1), stepRel = 0;
          for (i = 0; i < np; i++) stepRel = Math.max(stepRel, Math.abs(pt[i] - p[i]) / (Math.abs(p[i]) + 1e-8));
          p = pt; f = ft; J = Jt; var S0 = S; S = St; mu = Math.max(mu / 3, 1e-12); improved = true;
          if (rel < 1e-13 || stepRel < 1e-10 || S0 === St) conv = true;
          // stagnation: ten steps lowered the SSR by less than 10⁻⁴ s², i.e. the parameters move by well under 1 % of their errors
          hist.push(St); if (hist.length > 10 && hist[hist.length - 11] - St < 1e-4 * St / Math.max(n - np, 1)) conv = true;
          break;
        }
        mu *= 2;
      }
      if (!improved || conv) { conv = conv || !improved; break; }
    }
    // covariance at the solution, as scipy.optimize.curve_fit (absolute_sigma = False)
    var A2 = [];
    for (var a = 0; a < np; a++) A2.push(new Array(np).fill(0));
    for (k = 0; k < n; k++) { var rw = J[k]; for (a = 0; a < np; a++) for (var b = 0; b <= a; b++) A2[a][b] += rw[a] * rw[b]; }
    for (a = 0; a < np; a++) for (b = 0; b < a; b++) A2[b][a] = A2[a][b];
    var dof = n - np, s2 = dof > 0 ? S / dof : NaN;
    /* opt.robust: heteroscedasticity-consistent "sandwich" covariance A⁻¹ [Σ rₖ²/(1 − hₖ)² Jₖ Jₖᵀ] A⁻¹ (HC3, MacKinnon & White 1985),
       hₖ = Jₖ A⁻¹ Jₖᵀ the leverage of point k.
       Raman counts have Poisson-like noise that grows with the signal, so s²(JᵀJ)⁻¹ underestimates the errors of strong bands. */
    function covOn(fr) {
      var sub = fr.map(function (i) { return fr.map(function (j) { return A2[i][j]; }); }), si = fr.length ? invert(sub) : null;
      if (!si) return null;
      var m = fr.length, H, out = [], a, b, c, d;
      if (opt.robust && dof > 0) {
        var M = []; for (a = 0; a < m; a++) M.push(new Array(m).fill(0));
        for (var q = 0; q < n; q++) { var rr = y[q] - f[q], jr = J[q], h = 0;
          for (a = 0; a < m; a++) { var ja = jr[fr[a]]; if (ja) for (b = 0; b < m; b++) h += ja * si[a][b] * jr[fr[b]]; }
          var r2 = rr * rr / Math.pow(Math.max(1 - h, 1e-6), 2); for (a = 0; a < m; a++) { var va = jr[fr[a]] * r2; if (va) for (b = 0; b <= a; b++) M[a][b] += va * jr[fr[b]]; } }
        for (a = 0; a < m; a++) for (b = 0; b < a; b++) M[b][a] = M[a][b];
        var T = si.map(function (rw) { return M[0].map(function (_, j) { var t = 0; for (c = 0; c < m; c++) t += rw[c] * M[c][j]; return t; }); });
        H = T.map(function (rw) { return si[0].map(function (_, j) { var t = 0; for (d = 0; d < m; d++) t += rw[d] * si[d][j]; return t; }); });
      } else H = si.map(function (rw) { return rw.map(function (v) { return v * s2; }); });
      for (a = 0; a < np; a++) out.push(new Array(np).fill(NaN));
      fr.forEach(function (i, ii) { fr.forEach(function (j, jj) { out[i][j] = H[ii][jj]; }); });
      return out;
    }
    var all = []; for (var a = 0; a < np; a++) all.push(a);
    var cov = covOn(all);
    var atBound = p.map(function (v, i) { return (lo && Math.abs(v - lo[i]) < 1e-9 * (Math.abs(lo[i]) + 1)) || (hi && Math.abs(v - hi[i]) < 1e-9 * (Math.abs(hi[i]) + 1)); });
    if (!cov && atBound.some(Boolean)) {
      // a band pinned at a bound (e.g. zero height) makes JᵀJ singular; the covariance of the free parameters is still defined
      // also drop parameters with no effect on the model (position and width of a band whose height is zero)
      var dmax = 0; for (a = 0; a < np; a++) dmax = Math.max(dmax, A2[a][a]);
      var fr = []; for (a = 0; a < np; a++) if (!atBound[a] && A2[a][a] > 1e-14 * dmax) fr.push(a);
      cov = covOn(fr);
    }
    return { p: p, cov: cov, ssr: S, s: Math.sqrt(s2), dof: dof, n: n, iter: it + 1, converged: conv, fit: f, atBound: atBound,
             bic: n * Math.log(Math.max(S, 1e-300) / n) + np * Math.log(n) };
  }

  // ------------------------------------------------------------------ peak finding
  /* White-noise level from second differences (Δ²y has variance 6σ² for white noise; bands add little at fine sampling). */
  function noiseLevel(y) {
    var d = []; for (var i = 1; i < y.length - 1; i++) d.push(y[i + 1] - 2 * y[i] + y[i - 1]);
    var m = median(d); return 1.4826 * median(d.map(function (v) { return Math.abs(v - m); })) / Math.sqrt(6);
  }
  function smooth3(y) { var n = y.length, o = new Array(n); for (var i = 0; i < n; i++) o[i] = i === 0 || i === n - 1 ? y[i] : (y[i - 1] + 2 * y[i] + y[i + 1]) / 4; return o; }
  /* Local maxima of the lightly smoothed curve whose prominence (height above the higher of its two bases, as in
     scipy.signal.find_peaks) exceeds k times the noise. Width at half prominence. A maximum carried by fewer than
     three points above half prominence is a spike (cosmic ray), not a band. */
  function findPeaks(x, y, noise, k) {
    var s = smooth3(y), n = s.length, out = [];
    k = k || 5;
    for (var i = 1; i < n - 1; i++) {
      if (!(s[i] > s[i - 1] && s[i] >= s[i + 1])) continue;
      var j = i - 1, mL = s[i]; while (j >= 0 && s[j] <= s[i]) { if (s[j] < mL) mL = s[j]; j--; }
      var r = i + 1, mR = s[i]; while (r < n && s[r] <= s[i]) { if (s[r] < mR) mR = s[r]; r++; }
      var prom = s[i] - Math.max(mL, mR);
      if (!(prom > k * noise)) continue;
      var half = s[i] - prom / 2, a = i, b = i;
      while (a > 0 && s[a] > half) a--;
      while (b < n - 1 && s[b] > half) b++;
      var xl = s[a + 1] !== s[a] ? x[a] + (x[a + 1] - x[a]) * (half - s[a]) / (s[a + 1] - s[a]) : x[a];
      var xr = s[b - 1] !== s[b] ? x[b - 1] + (x[b] - x[b - 1]) * (s[b - 1] - half) / (s[b - 1] - s[b]) : x[b];
      // raw (unsmoothed) points above half prominence
      var pts = 0; for (var q = Math.max(0, a); q <= Math.min(n - 1, b); q++) if (y[q] > half) pts++;
      out.push({ c: x[i], h: Math.max(y[i], s[i]), w: Math.max(xr - xl, 1e-6), prom: prom, spike: pts < 3 });
    }
    out.sort(function (p, q) { return q.prom - p.prom; });
    return out;
  }
  function slice(w, y, a, b) { var X = [], Y = []; for (var i = 0; i < w.length; i++) if (w[i] >= a && w[i] <= b) { X.push(w[i]); Y.push(y[i]); } return { x: X, y: Y }; }
  function nearestIdx(w, x) { var lo = 0, hi = w.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (w[m] <= x) lo = m; else hi = m; } return Math.abs(w[lo] - x) <= Math.abs(w[hi] - x) ? lo : hi; }

  // ------------------------------------------------------------------ fitting a group of overlapping bands
  /* Each band gets a window of ±4Γ (at least ±12 cm⁻¹; ±2.5Γ for bands broader than 100 cm⁻¹). Bands are fitted together
     only when they really overlap, |Δω| < 2(Γ₁ + Γ₂) (one band still adds more than about 1.5 % of its height at the
     other's centre), with a local linear background. A group's window is clipped at the midpoint to the neighbouring
     group (but kept at least 2Γ beyond each outer band, Γ of that band), so a long run of separate bands never becomes one large fit. */
  function halfWin(w) { return w > 100 ? 2.5 * w : Math.max(4 * w, 12); }
  function makeGroups(peaks, x0, x1) {
    var ps = peaks.slice().sort(function (p, q) { return p.c - q.c; }), out = [], k;
    ps.forEach(function (p) {
      var l = out[out.length - 1];
      if (l && l.peaks.some(function (q) { return Math.abs(p.c - q.c) < 2 * (p.w + q.w); })) l.peaks.push(p); else out.push({ peaks: [p] });
    });
    out.forEach(function (g) {
      g.a = Math.min.apply(null, g.peaks.map(function (p) { return p.c - halfWin(p.w); }));
      g.b = Math.max.apply(null, g.peaks.map(function (p) { return p.c + halfWin(p.w); }));
      g.lo = g.peaks[0].c; g.hi = g.peaks[g.peaks.length - 1].c;
    });
    for (k = 1; k < out.length; k++) {
      var m = (out[k - 1].hi + out[k].lo) / 2;
      var pl = out[k - 1].peaks[out[k - 1].peaks.length - 1], pr = out[k].peaks[0];
      if (out[k - 1].b > m) out[k - 1].b = Math.max(m, pl.c + 2 * pl.w);
      if (out[k].a < m) out[k].a = Math.min(m, pr.c - 2 * pr.w);
    }
    out.forEach(function (g) { g.a = Math.max(g.a, x0); g.b = Math.min(g.b, x1); });
    return out;
  }
  function compFor(p, o) {
    var type = p.type || (o.shape === 'auto' || !o.shape ? (o.instr > 0 ? 'V' : 'L') : o.shape);
    if (!p.type && o.broadGauss && p.w > o.broadGauss) type = 'G';      // amorphous bands are inhomogeneously broadened
    if (type === 'V' && !(o.instr > 0)) type = 'L';
    var c = { name: p.name || null, type: type, gw: o.instr > 0 ? +o.instr : 0, user: !!p.user, added: !!p.added, init: p, fixW: p.fixW };
    if (o.skew && type !== 'B') { var r = Math.max(-0.9, Math.min(0.9, o.skew / Math.max(p.w || 5, 0.5))); c.sL = 1 + r; c.sR = 1 - r; c.dk = o.skew; }
    return c;
  }
  function fitGroup(x, y, comps, o) {
    var model = { comps: comps.map(function (c) { return { type: c.type, gw: c.gw, sL: c.sL, sR: c.sR }; }), lin: true,
                  xc: (x[0] + x[x.length - 1]) / 2, xs: Math.max((x[x.length - 1] - x[0]) / 2, 1) };
    var p0 = [], lo = [], hi = [], ymax = 0, step = o.step || 1;
    y.forEach(function (v) { if (Math.abs(v) > ymax) ymax = Math.abs(v); }); ymax = ymax || 1;
    comps.forEach(function (c) {
      var q = c.init, w = Math.max(q.w || 5, 2 * step, 0.5), dc = Math.max(w, 5), wmax = Math.max(5 * w, 50);
      // a band wider than a quarter of the baseline length cannot be told apart from baseline curvature
      if (!c.user && o.maxAddW > 0 && isFinite(o.maxAddW)) { wmax = Math.min(wmax, o.maxAddW); w = Math.min(w, 0.9 * wmax); }
      if (c.type === 'V') {
        var fL = q.fL != null ? q.fL : Math.max(0.2, (w * w - c.gw * c.gw) / w), V0 = voigt(0, c.gw, fL, null);
        p0.push(q.c, Math.max(q.h, ymax * 1e-3) / V0, fL); lo.push(q.c - dc, 0, 0.01); hi.push(q.c + dc, Infinity, wmax);
      } else {
        p0.push(q.c, Math.max(q.h, ymax * 1e-3), w); lo.push(q.c - dc, 0, Math.max(0.5 * step, 0.3)); hi.push(q.c + dc, Infinity, wmax);
        if (c.type === 'B') { p0.push(q.q != null ? q.q : -0.1); lo.push(-5); hi.push(5); }
      }
      if (c.fixW != null) { var iw = p0.length - (c.type === 'B' ? 2 : 1); p0[iw] = lo[iw] = hi[iw] = c.fixW; }
    });
    p0.push(0, 0); lo.push(-Infinity, -Infinity); hi.push(Infinity, Infinity);
    var r = lmfit(model, x, y, p0, lo, hi, { maxIter: o.maxIter || 300, robust: o.robust !== false });
    r.model = model; r.x0 = x[0]; r.x1 = x[x.length - 1];
    return r;
  }
  function se(cov, i) { return cov && isFinite(cov[i][i]) ? Math.sqrt(Math.max(cov[i][i], 0)) : NaN; }
  function quad(C, o, g) { if (!C) return NaN; var s = 0; for (var a = 0; a < g.length; a++) for (var b = 0; b < g.length; b++) if (g[a] && g[b]) s += g[a] * g[b] * C[o + a][o + b]; return Math.sqrt(Math.max(s, 0)); }
  var GA = Math.sqrt(Math.PI / (4 * Math.LN2));             // Gaussian area = I Γ √(π / 4 ln 2)
  function describe(comps, r) {
    var o = 0, out = [], p = r.p, C = r.cov;
    comps.forEach(function (c) {
      var b = { name: c.name, type: c.type, user: c.user, added: c.added, o: o, pos: p[o], sePos: se(C, o), skew: c.sL ? [c.sL, c.sR] : null,
                atBound: r.atBound.slice(o, o + NP[c.type]).some(function (v, i) { return v && !(c.fixW != null && i === 2); }) };
      if (c.type === 'V') {
        var A = p[o + 1], fL = p[o + 2], g = [0, 0], V0 = voigt(0, c.gw, fL, g);
        b.area = A; b.gArea = [0, 1, 0]; b.seArea = se(C, o + 1);
        b.height = A * V0; b.gHeight = [0, V0, A * g[1]]; b.seHeight = quad(C, o, b.gHeight);
        b.gammaL = fL; b.seGammaL = se(C, o + 2); b.gw = c.gw;
        var sq = Math.sqrt(0.2166 * fL * fL + c.gw * c.gw);          // Olivero & Longbothum (1977), 0.02 %
        b.fwhm = 0.5346 * fL + sq; b.seFwhm = Math.abs(0.5346 + 0.2166 * fL / sq) * b.seGammaL;
      } else if (c.type === 'B') {
        var I0 = p[o + 1], Gb = p[o + 2], q = p[o + 3];
        b.fwhm = Gb; b.seFwhm = se(C, o + 2); b.q = q; b.seQ = se(C, o + 3);
        b.height = I0 * (1 + q * q); b.gHeight = [0, 1 + q * q, 0, 2 * I0 * q]; b.seHeight = quad(C, o, b.gHeight);
        b.top = b.pos + q * Gb / 2; b.seTop = quad(C, o, [1, 0, q / 2, Gb / 2]);
        b.area = NaN; b.seArea = NaN; b.gammaL = Gb; b.seGammaL = b.seFwhm; b.tauApprox = true;
      } else {
        var I = p[o + 1], G = p[o + 2];
        b.height = I; b.gHeight = [0, 1, 0]; b.seHeight = se(C, o + 1); b.fwhm = G; b.seFwhm = se(C, o + 2);
        b.gArea = c.type === 'L' ? [0, Math.PI / 2 * G, Math.PI / 2 * I] : [0, GA * G, GA * I];
        b.area = c.type === 'L' ? Math.PI / 2 * I * G : GA * I * G; b.seArea = quad(C, o, b.gArea);
        if (c.type === 'L') { b.gammaL = G; b.seGammaL = b.seFwhm; b.tauLower = true; }
      }
      if (b.gammaL > 0) { b.tau = TAU_C / b.gammaL; b.seTau = b.tau * b.seGammaL / b.gammaL; }
      b.sig = b.height / b.seHeight;
      out.push(b); o += NP[c.type];
    });
    return out;
  }
  function refresh(comps, bands) {
    return comps.map(function (c, i) {
      var b = bands[i], n = Object.assign({}, c);
      n.init = { c: b.pos, h: b.height, w: b.fwhm, q: b.q, fL: c.type === 'V' ? b.gammaL : undefined, type: c.init.type || null, name: c.init.name || null, user: c.user };
      if (c.sL && c.dk) { var r = Math.max(-0.9, Math.min(0.9, c.dk / Math.max(b.fwhm, 0.5))); n.sL = 1 + r; n.sR = 1 - r; }
      return n;
    });
  }
  /* Two bands closer than half the FWHM of the narrower one cannot be told apart (a narrow band on a broad one can):
     a band proposed from the residuals that close to a fitted band only corrects the line shape and is not added. */
  function resolvable(c, w, bands) { return bands.every(function (b) { return Math.abs(c - b.pos) >= 0.5 * Math.min(w, b.fwhm); }); }
  function fitAll(x, y, peaks, o) {
    var groups = makeGroups(peaks, x[0], x[x.length - 1]), out = [];
    groups.forEach(function (g) {
      var sl = slice(x, y, g.a, g.b);
      if (sl.x.length < 8) return;
      var comps = g.peaks.map(function (p) { return compFor(p, o); });
      if (sl.x.length <= 3 * comps.length + 4) return;
      var r = fitGroup(sl.x, sl.y, comps, o), bands = describe(comps, r);
      // drop bands that are not significant (height below three standard errors), unless the user placed them
      for (var it = 0; it < 4; it++) {
        var keep = [], kb = [];
        comps.forEach(function (c, i) { if (c.user || bands[i].sig >= 3) { keep.push(c); kb.push(bands[i]); } });
        if (keep.length === comps.length || !keep.length) { if (!keep.length) comps = []; break; }
        comps = refresh(keep, kb); r = fitGroup(sl.x, sl.y, comps, o); bands = describe(comps, r);
      }
      if (!comps.length) return;
      // add a band where the residual still shows one, if the Bayesian information criterion clearly improves
      if (o.addBands !== false) for (var ad = 0; ad < 2; ad++) {
        var res = sl.y.map(function (v, i) { return v - r.fit[i]; });
        var cand = findPeaks(sl.x, res, o.noise, 5).filter(function (q) { return !q.spike && resolvable(q.c, q.w, bands); })[0];
        if (!cand) break;
        cand.added = true;
        var c2 = refresh(comps, bands).concat([compFor(cand, o)]), r2 = fitGroup(sl.x, sl.y, c2, Object.assign({}, o, { maxIter: 120 })), b2 = describe(c2, r2);
        // a band wider than a quarter of the baseline length cannot be told apart from baseline curvature
        if (r2.bic < r.bic - 10 && b2[b2.length - 1].sig >= 3 && !(b2[b2.length - 1].fwhm > o.maxAddW) && resolvable(b2[b2.length - 1].pos, b2[b2.length - 1].fwhm, b2.slice(0, -1))) {
          comps = c2; r = r2; bands = b2;
          if (!r.converged) { comps = refresh(comps, bands); r = fitGroup(sl.x, sl.y, comps, o); bands = describe(comps, r); }
        } else break;
      }
      // two automatic bands that ended up closer than half the narrower FWHM cannot be told apart: drop the weaker one and refit
      for (var mg = 0, mgN = comps.length; mg < mgN && comps.length > 1; mg++) {
        var drop = -1;
        for (var i1 = 0; i1 < comps.length && drop < 0; i1++) for (var j1 = i1 + 1; j1 < comps.length; j1++) {
          if (comps[i1].user && comps[j1].user) continue;
          if (Math.abs(bands[i1].pos - bands[j1].pos) < 0.5 * Math.min(bands[i1].fwhm, bands[j1].fwhm)) {
            drop = comps[i1].user ? j1 : comps[j1].user ? i1 : (bands[i1].height < bands[j1].height ? i1 : j1); break;
          }
        }
        if (drop < 0) break;
        var kc = [], kb = []; comps.forEach(function (c, q) { if (q !== drop) { kc.push(c); kb.push(bands[q]); } });
        comps = refresh(kc, kb); r = fitGroup(sl.x, sl.y, comps, o); bands = describe(comps, r);
      }
      // an automatically shaped band that turns out broader than the material's limit for homogeneous bands is
      // inhomogeneously broadened (e.g. amorphous Si): give it a Gaussian shape and refit
      if (o.broadGauss && (!o.shape || o.shape === 'auto') && comps.some(function (c, i) { return !c.init.type && c.type !== 'G' && bands[i].fwhm > o.broadGauss; })) {
        var rc = refresh(comps, bands).map(function (c, i) { if (!c.init.type && c.type !== 'G' && bands[i].fwhm > o.broadGauss) { c.type = 'G'; c.init.w = bands[i].fwhm; } return c; });
        var rr = fitGroup(sl.x, sl.y, rc, o), rb = describe(rc, rr);
        if (rr.converged || rr.ssr <= r.ssr) { comps = rc; r = rr; bands = rb; }
      }
      // local noise from second differences of the residuals (insensitive to smooth misfit, follows signal-dependent noise)
      var e = sl.y.map(function (v, i) { return v - r.fit[i]; }), d2 = 0;
      for (var q = 1; q < e.length - 1; q++) d2 += Math.pow(e[q + 1] - 2 * e[q] + e[q - 1], 2);
      out.push({ a: g.a, b: g.b, comps: comps, r: r, bands: bands, n: sl.x.length, s: r.s, noiseD: Math.sqrt(d2 / (e.length - 2) / 6) });
    });
    return out;
  }
  /* For re-estimating the baseline: subtract the band tails only (each band capped at 10 % of its height),
     so the baseline is not pulled down under bands whose shape the model does not follow exactly. */
  function tailsOnly(groups, x) {
    var out = new Array(x.length).fill(0);
    groups.forEach(function (g) {
      var o = 0;
      g.comps.forEach(function (c, k) {
        var b = g.bands[k], cap = 0.1 * b.height;
        for (var i = 0; i < x.length; i++) out[i] += Math.min(shape(c, x[i], g.r.p, o, null), cap);
        o += NP[c.type];
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ materials
  /* Approximate room-temperature positions, used only to name the fitted bands (each band is named after the
     nearest mode within the tolerance). Shifts, widths and every number reported come from the fit itself. */
  var PRESETS = {
    generic: { id: 'generic', modes: [] },
    si: { id: 'si', main: 520.7, broadGauss: 25, strainK: -500, strainRef: 520.7,
          modes: [{ id: 'si_2ta', name: '2TA', c: 302, tol: 15 }, { id: 'si_a', name: 'TO (a-Si)', c: 480, tol: 25 },
                  { id: 'si_i', name: 'c-Si (≈510)', c: 510, tol: 5 }, { id: 'si_o', name: 'LO/TO (Γ)', c: 520.7, tol: 6 },
                  { id: 'si_2to', name: '2TO', c: 965, tol: 30 }] },
    ge: { id: 'ge', main: 300.5, modes: [{ id: 'ge_o', name: 'LO/TO (Γ)', c: 300.5, tol: 6 }] },
    gaas: { id: 'gaas', modes: [{ id: 'gaas_to', name: 'TO', c: 268.5, tol: 6 }, { id: 'gaas_lo', name: 'LO', c: 291.5, tol: 6 }] },
    gan: { id: 'gan', modes: [{ id: 'gan_e2l', name: 'E₂(low)', c: 144, tol: 6 }, { id: 'gan_a1to', name: 'A₁(TO)', c: 532, tol: 6 },
                              { id: 'gan_e1to', name: 'E₁(TO)', c: 559, tol: 5 }, { id: 'gan_e2h', name: 'E₂(high)', c: 568, tol: 5 },
                              { id: 'gan_a1lo', name: 'A₁(LO)', c: 734, tol: 10 }] },
    sic: { id: 'sic', modes: [{ id: 'sic_e2a', name: 'E₂ (FTA)', c: 204, tol: 6 }, { id: 'sic_e2o', name: 'E₂ (FTO)', c: 776, tol: 6 },
                              { id: 'sic_e1o', name: 'E₁ (FTO)', c: 797, tol: 6 }, { id: 'sic_a1lo', name: 'A₁ (LO)', c: 964, tol: 12 }] },
    // 6H and 3C: folded-mode positions after Nakashima & Harima (1997); 'sic' is the 4H polytype
    sic6h: { id: 'sic6h', modes: [{ id: 'sic6_e2a1', name: 'E₂ (FTA 2/6)', c: 150, tol: 4 }, { id: 'sic6_e1a', name: 'E₁ (FTA 2/6)', c: 241, tol: 4 },
                                  { id: 'sic6_e2a2', name: 'E₂ (FTA 6/6)', c: 266, tol: 4 }, { id: 'sic6_a1la', name: 'A₁ (FLA 4/6)', c: 504, tol: 4 },
                                  { id: 'sic6_a1lb', name: 'A₁ (FLA 4/6)', c: 514, tol: 4 }, { id: 'sic6_e2o1', name: 'E₂ (FTO 6/6)', c: 767, tol: 4 },
                                  { id: 'sic6_e2o2', name: 'E₂ (FTO 2/6)', c: 789, tol: 4 }, { id: 'sic6_e1o', name: 'E₁ (FTO 0)', c: 797, tol: 3 },
                                  { id: 'sic6_a1flo', name: 'A₁ (FLO 6/6)', c: 889, tol: 5 }, { id: 'sic6_a1lo', name: 'A₁ (LO)', c: 965, tol: 10 }] },
    sic3c: { id: 'sic3c', modes: [{ id: 'sic3_to', name: 'TO', c: 796, tol: 5 }, { id: 'sic3_lo', name: 'LO', c: 972, tol: 10 }] },
    zno: { id: 'zno', modes: [{ id: 'zno_e2l', name: 'E₂(low)', c: 99, tol: 5 }, { id: 'zno_2nd', name: 'E₂(high)−E₂(low)', c: 333, tol: 8 },
                              { id: 'zno_a1to', name: 'A₁(TO)', c: 380, tol: 6 }, { id: 'zno_e1to', name: 'E₁(TO)', c: 410, tol: 6 },
                              { id: 'zno_e2h', name: 'E₂(high)', c: 437, tol: 5 }, { id: 'zno_lo', name: 'A₁(LO)/E₁(LO)', c: 578, tol: 12 }] },
    diamond: { id: 'diamond', modes: [{ id: 'dia', name: 'F₂g', c: 1332.5, tol: 6 }] },
    mos2: { id: 'mos2', modes: [{ id: 'mos2_e', name: 'E¹₂g', c: 383, tol: 5 }, { id: 'mos2_a', name: 'A₁g', c: 407, tol: 6 }, { id: 'sub_si', name: 'Si (substrate)', c: 520.7, tol: 4 }] },
    graphene: { id: 'graphene', modes: function (sp) {
      var EL = sp.EL || HC / 532, wD = 1350 + 50 * (EL - 2.41);            // D disperses ≈ 50 cm⁻¹/eV (Thomsen & Reich 2000)
      return [{ id: 'c_d', name: 'D', c: wD, tol: 40 }, { id: 'c_g', name: 'G', c: 1582, tol: 25 }, { id: 'c_dp', name: 'D′', c: 1620, tol: 10 },
              { id: 'c_2d', name: '2D', c: 2 * wD + 15, tol: 60 }, { id: 'c_ddp', name: 'D+D′', c: wD + 1620, tol: 40 }];
    } }
  };
  function modesOf(P, sp) { return typeof P.modes === 'function' ? P.modes(sp) : P.modes; }
  function label(bands, P, sp) {
    var modes = modesOf(P, sp), pairs = [], usedB = {}, usedM = {};
    bands.forEach(function (b, i) { modes.forEach(function (m, j) { var d = Math.abs(b.pos - m.c); if (d <= m.tol) pairs.push([d, i, j]); }); });
    pairs.sort(function (a, b) { return a[0] - b[0]; });
    pairs.forEach(function (q) {
      if (usedB[q[1]] || usedM[q[2]]) return; usedB[q[1]] = usedM[q[2]] = 1;
      bands[q[1]].mode = modes[q[2]].id; if (!bands[q[1]].name) bands[q[1]].name = modes[q[2]].name;
    });
  }
  function byMode(bands, id) { for (var i = 0; i < bands.length; i++) if (bands[i].mode === id) return bands[i]; return null; }

  // ------------------------------------------------------------------ derived quantities
  function ratioIndep(va, sa, vb, sb) { var r = va / vb; return { v: r, se: Math.abs(r) * Math.sqrt(Math.pow(sa / va, 2) + Math.pow(sb / vb, 2)) }; }
  /* Ratio of two quantities of bands in the same group (correlated through the covariance) or in different groups. */
  function ratio(groups, a, b, kind) {
    var ka = kind === 'area' ? 'Area' : 'Height', va = a[kind], vb = b[kind];
    if (a.g === b.g) {
      var C = groups[a.g].r.cov, ga = a['g' + ka], gb = b['g' + ka];
      if (C && ga && gb) {
        var r = va / vb, g = new Array(C.length).fill(0), s = 0, i, j;
        ga.forEach(function (v, k) { g[a.o + k] += v / vb; }); gb.forEach(function (v, k) { g[b.o + k] -= r * v / vb; });
        for (i = 0; i < g.length; i++) if (g[i]) for (j = 0; j < g.length; j++) if (g[j]) s += g[i] * g[j] * C[i][j];
        return { v: r, se: Math.sqrt(Math.max(s, 0)) };
      }
    }
    return ratioIndep(va, kind === 'area' ? a.seArea : a.seHeight, vb, kind === 'area' ? b.seArea : b.seHeight);
  }
  function diffPos(groups, a, b) {                 // b.pos − a.pos with its standard error
    var v = b.pos - a.pos;
    if (a.g === b.g && groups[a.g].r.cov) { var C = groups[a.g].r.cov; return { v: v, se: Math.sqrt(Math.max(C[a.o][a.o] + C[b.o][b.o] - 2 * C[a.o][b.o], 0)) }; }
    return { v: v, se: Math.sqrt(a.sePos * a.sePos + b.sePos * b.sePos) };
  }
  /* MoS₂: Δω = ω(A1g) − ω(E¹2g) for 1, 2 and 3 layers read from Lee et al. (2010), Fig. 2b (514.5 nm, on SiO₂/Si):
     about 18.8, 21.7 and 23.3 cm⁻¹; four layers and more converge to about 24–25 cm⁻¹. */
  var MOS2_DW = [[1, 18.8], [2, 21.7], [3, 23.3]];
  function metrics(P, bands, groups, sp, o, flags) {
    var m = {};
    if (P.id === 'mos2') {
      var E = byMode(bands, 'mos2_e'), A = byMode(bands, 'mos2_a');
      if (E && A) {
        var d = diffPos(groups, E, A); m.mos2 = { dw: d.v, se: d.se };
        m.mos2.layers = d.v < 20.25 ? '1' : d.v < 22.5 ? '2' : d.v < 23.8 ? '3' : '4+';
        m.mos2.ratioA = ratio(groups, A, E, 'area');
      }
    }
    if (P.id === 'si') {
      var c = byMode(bands, 'si_o'), i5 = byMode(bands, 'si_i'), a = byMode(bands, 'si_a');
      if (c && a && isFinite(a.area) && isFinite(c.area)) {
        var y = o.siY > 0 ? +o.siY : 1, Ac = c.area + (i5 ? i5.area : 0), sAc = Math.sqrt(c.seArea * c.seArea + (i5 ? i5.seArea * i5.seArea : 0));
        var X = Ac / (Ac + y * a.area), dX_dAc = y * a.area / Math.pow(Ac + y * a.area, 2), dX_dAa = -y * Ac / Math.pow(Ac + y * a.area, 2);
        m.xc = { v: X, se: Math.sqrt(Math.pow(dX_dAc * sAc, 2) + Math.pow(dX_dAa * a.seArea, 2)), y: y };
      }
    }
    if (P.id === 'graphene') {
      var D = byMode(bands, 'c_d'), G = byMode(bands, 'c_g'), T = byMode(bands, 'c_2d');
      if (D && G) {
        var r = ratio(groups, D, G, 'height'); m.idig = r;
        var las = sp.laser;
        if (las >= 457 && las <= 647 && G.fwhm <= 30 && D.sig >= 3) {
          var LD = Math.sqrt(1.8e-9 * Math.pow(las, 4) / r.v);
          m.LD = { v: LD, seStat: LD * 0.5 * r.se / r.v, seSys: LD * 0.5 * 0.5 / 1.8 };
        } else if (D.sig >= 3) flags.push({ k: 'noLD' });
      }
      if (T) m.w2d = { v: T.fwhm, se: T.seFwhm };
    }
    // stress from the shift of one band relative to an unstrained position, σ = K (ω − ω₀)
    var K = o.strainK, ref = o.strainRef;
    if (K && isFinite(+K) && ref && isFinite(+ref)) {
      var best = null; bands.forEach(function (b) { var d = Math.abs(b.pos - ref); if (d <= 15 && (!best || d < Math.abs(best.pos - ref))) best = b; });
      if (best) {
        m.stress = { pos: best.pos, ref: +ref, K: +K, v: K * (best.pos - ref), se: Math.abs(K) * best.sePos };
        if (o.siCalibrated && P.id === 'si') flags.push({ k: 'stresscal' });
      }
    }
    return m;
  }

  // ------------------------------------------------------------------ analysis of one spectrum
  /* Instrument skew δ from the strongest narrow line (narrower than 40 cm⁻¹, not a Fano band), fitted together with
     every other band found within ±4Γ of it, all sharing the same δ: a golden-section search for the δ that minimises the
     SSR (|δ| < 0.85 Γ), each δ fitted twice so each band's own FWHM sets its sL, sR. δ is kept only if it lowers the
     Bayesian information criterion by more than 10. A shoulder that is not a separate maximum is then sought in the
     residuals on the side opposite the tail (a shoulder on the tail side cannot be told apart from skew on one line), added
     when it lowers the BIC by more than 10, and the search repeated (at most twice). Its error comes from the robust (HC3) covariance of all parameters
     and δ together, δ's Jacobian column taken by central differences; k = cov(ω, δ)/var(δ) is how far the line position
     moves per unit error of δ, used to widen the position errors of the other bands. Best measured on a reference line
     (Si wafer, diamond) recorded with the same settings, since a real shoulder on the line would be read as skew. */
  function estimateSkew(X, yb, peaks, o) {
    var cand = null;
    peaks.forEach(function (p) { if (p.type !== 'B' && p.w < 40 && (!cand || p.h > cand.h)) cand = p; });
    if (!cand || !(cand.h > 30 * o.noise)) return null;
    var hw = Math.max(4 * cand.w, 12), lo = cand.c - hw, hi = cand.c + hw;
    var near = peaks.filter(function (p) { return p !== cand && p.type !== 'B' && p.c > lo && p.c < hi && p.w < 2 * hw; });
    near.forEach(function (p) { lo = Math.min(lo, p.c - 2 * p.w); hi = Math.max(hi, p.c + 2 * p.w); });
    var sl = slice(X, yb, lo, hi), list = [cand].concat(near);
    if (sl.x.length < 5 * list.length + 10) return null;
    var oo = Object.assign({}, o, { maxIter: 200 });
    function fitD(d) {
      var od = Object.assign({}, oo, { skew: d });
      var c1 = list.map(function (p) { return compFor({ c: p.c, h: p.h, w: p.w, type: p.type || null }, od); }), r = fitGroup(sl.x, sl.y, c1, oo), b1 = describe(c1, r);
      var p2 = b1.map(function (b, q) { return { c: b.pos, h: b.height, w: b.fwhm, fL: b.gammaL, type: list[q].type || null }; });
      var c2 = p2.map(function (q) { return compFor(q, od); }), r2 = fitGroup(sl.x, sl.y, c2, oo);
      return { r: r2, b: describe(c2, r2)[0], w0: p2.map(function (q) { return q.w; }) };
    }
    var g = (Math.sqrt(5) - 1) / 2, f0, W, dk, best;
    function search() {
      f0 = fitD(0); W = f0.b.fwhm;
      var a = -0.85 * W, z = 0.85 * W, c = z - g * (z - a), d = a + g * (z - a), fc = fitD(c).r.ssr, fd = fitD(d).r.ssr;
      for (var it = 0; it < 22; it++) {
        if (fc < fd) { z = d; d = c; fd = fc; c = z - g * (z - a); fc = fitD(c).r.ssr; }
        else { a = c; c = d; fc = fd; d = a + g * (z - a); fd = fitD(d).r.ssr; }
      }
      dk = (a + z) / 2; best = fitD(dk);
    }
    search();
    // a shoulder that is not a separate maximum (e.g. 6H-SiC E₁ at 797 next to E₂ at 789) is found in the residuals
    for (var ex = 0; ex < 2; ex++) {
      var res = sl.y.map(function (v, i) { return v - best.r.fit[i]; }), bb = describe(best.r.model.comps.map(function (cc, q) { return Object.assign({ name: null, init: list[q] }, cc); }), best.r);
      // a shoulder on the tail side cannot be told apart from the skew itself on one line, so only the other side is searched
      var sh = findPeaks(sl.x, res, o.noise, 5).filter(function (q) { return !q.spike && Math.abs(q.c - bb[0].pos) >= W && resolvable(q.c, q.w, bb) && !(Math.abs(dk) > 0.1 * W && (q.c - bb[0].pos) * dk < 0); })[0];
      if (!sh) break;
      var before = best.r.bic, keep = list;
      list = list.concat([{ c: sh.c, h: sh.h, w: sh.w }]);
      var trial = fitD(dk);
      if (trial.r.bic < before - 10) search(); else { list = keep; break; }
    }
    var n = sl.x.length, S = best.r.ssr, S0 = f0.r.ssr;
    // joint robust covariance of (band parameters, linear background, δ)
    var mdl = best.r.model, P = best.r.p, np = P.length, h = 0.02 * W, J = new Array(n);
    evalModel(mdl, sl.x, P, J);
    function at(dd) {
      var m = { comps: mdl.comps.map(function (cc, q) { var r = Math.max(-0.9, Math.min(0.9, dd / Math.max(best.w0[q], 0.5))); return Object.assign({}, cc, { sL: 1 + r, sR: 1 - r }); }), lin: mdl.lin, xc: mdl.xc, xs: mdl.xs };
      return evalModel(m, sl.x, P, null);
    }
    var fp = at(dk + h), fm = at(dk - h), m = np + 1, A = [], M = [], q, i2, j2;
    for (i2 = 0; i2 < m; i2++) { A.push(new Array(m).fill(0)); M.push(new Array(m).fill(0)); }
    var rows = J.map(function (rw, k) { var o2 = Array.prototype.slice.call(rw); o2.push((fp[k] - fm[k]) / (2 * h)); return o2; });
    rows.forEach(function (rw) { for (i2 = 0; i2 < m; i2++) for (j2 = 0; j2 < m; j2++) A[i2][j2] += rw[i2] * rw[j2]; });
    var Ai = invert(A), se = NaN, kpos = 0, sePos = NaN;
    if (Ai) {
      rows.forEach(function (rw, k) {
        var lev = 0; for (i2 = 0; i2 < m; i2++) for (j2 = 0; j2 < m; j2++) lev += rw[i2] * Ai[i2][j2] * rw[j2];
        var e = sl.y[k] - best.r.fit[k], wgt = e * e / Math.pow(Math.max(1 - lev, 1e-6), 2);
        for (i2 = 0; i2 < m; i2++) for (j2 = 0; j2 < m; j2++) M[i2][j2] += wgt * rw[i2] * rw[j2];
      });
      var T = Ai.map(function (rw) { return M[0].map(function (_, j) { var t = 0; for (q = 0; q < m; q++) t += rw[q] * M[q][j]; return t; }); });
      var Cv = T.map(function (rw) { return Ai[0].map(function (_, j) { var t = 0; for (q = 0; q < m; q++) t += rw[q] * Ai[q][j]; return t; }); });
      se = Math.sqrt(Math.max(Cv[m - 1][m - 1], 0)); kpos = Cv[0][m - 1] / Cv[m - 1][m - 1]; sePos = Math.sqrt(Math.max(Cv[0][0], 0));
    }
    var dBIC = n * Math.log(S0 / S) - Math.log(n);
    return { d: dk, se: se, k: kpos, pos: best.b.pos, sePos: sePos, fwhm: best.b.fwhm, nb: list.length, dBIC: dBIC,
             use: dBIC > 10 && Math.abs(dk) > 2 * (se || 0), atEdge: Math.abs(dk) > 0.8 * W };
  }

  /* opts: preset, shape ('auto'|'L'|'G'|'V'), instr (instrument FWHM, cm⁻¹), baseline (bool), baseL (cm⁻¹),
     wmin (lowest shift analysed), peaks (user list [{c, w, type, name}] replacing the automatic search), fano (bool),
     strainK, strainRef, siY, asExp (3 photon counting, 4 energy), rounds,
     skew (instrument skew δ in cm⁻¹, or 'auto' to estimate it from this spectrum's strongest narrow line). */
  function analyse(sp, opts) {
    var o = Object.assign({ shape: 'auto', instr: 0, baseline: true, baseL: null, wmin: 60, rounds: 3, preset: 'generic', asExp: 3 }, opts || {});
    var P = PRESETS[o.preset] || PRESETS.generic;
    if (o.broadGauss == null) o.broadGauss = P.broadGauss || 0;
    if (o.strainK == null && P.strainK) o.strainK = P.strainK;
    if (o.strainRef == null && P.strainRef) o.strainRef = P.strainRef;
    var X = [], Y = [], i;
    for (i = 0; i < sp.w.length; i++) if (sp.w[i] >= o.wmin) { X.push(sp.w[i]); Y.push(sp.y[i]); }
    if (X.length < 30) throw new Error('nostokes');
    var d = []; for (i = 1; i < X.length; i++) d.push(X[i] - X[i - 1]); o.step = median(d);
    var warn = sp.warnings.slice(), flags = [];
    var auto = !(o.baseL > 0), L = auto ? 500 : +o.baseL, base = new Array(X.length).fill(0), yb = Y.slice();
    if (o.baseline) { base = arpls(Y, lambdaFor(L, o.step)).z; yb = Y.map(function (v, k) { return v - base[k]; }); }
    o.noise = noiseLevel(yb);
    var peaks;
    if (o.peaks && o.peaks.length) {
      peaks = o.peaks.map(function (p) {
        var k = nearestIdx(X, +p.c);
        return { c: +p.c, h: Math.max(yb[k], 0), w: p.w > 0 ? +p.w : Math.max(4 * o.step, o.instr > 0 ? 1.5 * o.instr : 5), type: p.type || null, name: p.name || null, user: true };
      });
    } else {
      var found = findPeaks(X, yb, o.noise, 5), spikes = found.filter(function (f) { return f.spike; });
      if (spikes.length) warn.push({ k: 'spike', v: spikes.slice(0, 5).map(function (f) { return f.c; }) });
      peaks = found.filter(function (f) { return !f.spike && !(o.baseline && f.w > L / 4); }).slice(0, 30);
    }
    if (o.fano && P.main) {
      var mp = null; peaks.forEach(function (p) { if (Math.abs(p.c - P.main) <= 15 && (!mp || p.h > mp.h)) mp = p; });
      if (mp) mp.type = 'B';
    }
    o.maxAddW = o.baseline ? L / 4 : Infinity;
    var skewEst = null;
    if (o.skew === 'auto') { skewEst = estimateSkew(X, yb, peaks, o); o.skew = skewEst && skewEst.use ? skewEst.d : 0; }
    else o.skew = isFinite(+o.skew) ? +o.skew : 0;
    var groups = peaks.length ? fitAll(X, yb, peaks, o) : [];
    var rounds = o.baseline ? o.rounds : 1;
    for (var k = 1; k < rounds && groups.length; k++) {
      if (auto) { var wmax = 0; groups.forEach(function (g) { g.bands.forEach(function (b) { if (!b.added && b.fwhm > wmax) wmax = b.fwhm; }); }); L = Math.max(500, Math.round(4 * wmax / 50) * 50); }
      var t = tailsOnly(groups, X);
      base = arpls(Y.map(function (v, q) { return v - t[q]; }), lambdaFor(L, o.step)).z;
      yb = Y.map(function (v, q) { return v - base[q]; }); o.noise = noiseLevel(yb);
      var next = [];
      groups.forEach(function (g) { g.bands.forEach(function (b, q) { var c = g.comps[q]; next.push({ c: b.pos, h: b.height, w: b.fwhm, q: b.q, type: c.init.type || null, name: c.init.name || null, user: c.user, added: c.added }); }); });
      o.maxAddW = L / 4; groups = fitAll(X, yb, next, o);
    }
    var bands = [], kse = skewEst && skewEst.use && isFinite(skewEst.se) ? Math.abs(skewEst.k * skewEst.se) : (o.skewSe > 0 && isFinite(o.skewK) ? Math.abs(o.skewK * o.skewSe) : 0);
    groups.forEach(function (g, gi) {
      g.bands.forEach(function (b) {
        b.g = gi; bands.push(b);
        // δ estimated in this spectrum: its error is independent of other spectra and is folded into each position error.
        // δ taken from a reference (o.skewSe): the same for every spectrum, reported separately so shift comparisons stay statistical.
        if (b.skew && kse) { if (skewEst) { b.sePosStat = b.sePos; b.sePos = Math.sqrt(b.sePos * b.sePos + kse * kse); } else b.sePosSkew = kse; }
      });
      if (g.noiseD > 0 && g.s > 1.5 * g.noiseD) flags.push({ k: 'misfit', v: [g.a, g.b], ratio: g.s / g.noiseD });
    });
    bands.sort(function (a, b) { return a.pos - b.pos; });
    label(bands, P, sp);
    bands.forEach(function (b) { if (b.atBound) flags.push({ k: 'bound', v: b.pos }); });
    if (!bands.length) flags.push({ k: 'nopeaks' });
    if (o.instr > 0 && bands.some(function (b) { return b.type === 'V' && b.gammaL < 0.2 * o.instr; })) flags.push({ k: 'instrdom' });
    if (!(o.instr > 0) && bands.some(function (b) { return b.type === 'L'; })) flags.push({ k: 'noinstr' });
    if (sp.offset && P.id === 'si') o.siCalibrated = true;
    var m = metrics(P, bands, groups, sp, o, flags);
    var as = asTemperature(sp, bands, o);
    if (as && as.length) m.asT = as;
    return { x: X, y: Y, base: base, yb: yb, baseL: L, baseAuto: auto, noise: o.noise, step: o.step, groups: groups, bands: bands, skew: o.skew, skewEst: skewEst,
             flags: flags, warnings: warn, metrics: m, preset: P.id, opts: { shape: o.shape, instr: o.instr, wmin: o.wmin, strainK: o.strainK, strainRef: o.strainRef } };
  }
  /* Fitted curve (bands plus local linear backgrounds) and each band, on the baseline-corrected scale. */
  function curve(res, xx) {
    var tot = new Array(xx.length).fill(NaN), each = res.bands.map(function () { return new Array(xx.length).fill(0); });
    res.groups.forEach(function (g) {
      var p = g.r.p, M = g.r.model;
      for (var i = 0; i < xx.length; i++) {
        var x = xx[i], o = 0;
        g.comps.forEach(function (c, k) {
          var v = shape(c, x, p, o, null), bi = res.bands.indexOf(g.bands[k]);
          if (bi >= 0) each[bi][i] = v; o += NP[c.type];
        });
        if (x >= g.r.x0 && x <= g.r.x1) {
          var s = 0; o = 0; g.comps.forEach(function (c) { s += shape(c, x, p, o, null); o += NP[c.type]; });
          s += p[o] + p[o + 1] * (x - M.xc) / M.xs; tot[i] = (isNaN(tot[i]) ? 0 : tot[i]) + s;
        }
      }
    });
    return { total: tot, bands: each };
  }

  // ------------------------------------------------------------------ temperature from anti-Stokes / Stokes
  /* I_AS / I_S = [(ν_L + ω)/(ν_L − ω)]ⁿ exp(−hcω/kT); n = 3 for photon-counting detectors (CCD), 4 for energy detectors.
     Both sides are fitted on the raw spectrum with a local linear background; the anti-Stokes width is fixed to the
     Stokes width (same phonon). The instrument's spectral response must be flat or corrected. */
  function asTemperature(sp, bands, o) {
    if (!sp.laser || !(sp.w[0] < -100)) return null;
    var nuL = 1e7 / sp.laser, n = o.asExp === 4 ? 4 : 3, out = [];
    bands.filter(function (b) { return b.pos > 100 && b.sig > 10 && b.type !== 'B'; })
         .sort(function (a, b) { return b.height - a.height; }).slice(0, 3).forEach(function (b) {
      var hw = halfWin(b.fwhm);
      if (sp.w[0] > -b.pos - hw) return;
      var S = slice(sp.w, sp.y, b.pos - hw, b.pos + hw), A = slice(sp.w, sp.y, -b.pos - hw, -b.pos + hw);
      if (S.x.length < 10 || A.x.length < 10) return;
      var oo = Object.assign({}, o, { step: o.step });
      var cS = { type: b.type, gw: b.gw || 0, init: { c: b.pos, h: b.height, w: b.fwhm, fL: b.gammaL } };
      var rS = fitGroup(S.x, S.y, [cS], oo), dS = describe([cS], rS)[0];
      var wpar = b.type === 'V' ? dS.gammaL : dS.fwhm;
      var hA = 0; A.y.forEach(function (v) { if (v > hA) hA = v; });
      var cA = { type: b.type, gw: b.gw || 0, fixW: wpar, init: { c: -dS.pos, h: Math.max(hA - Math.min.apply(null, A.y), dS.height * 1e-3), w: dS.fwhm, fL: dS.gammaL } };
      var rA = fitGroup(A.x, A.y, [cA], oo), dA = describe([cA], rA)[0];
      if (!(dA.sig >= 3)) { out.push({ pos: dS.pos, weak: true }); return; }
      var R = ratioIndep(dA.area, dA.seArea, dS.area, dS.seArea), Kf = Math.pow((nuL + dS.pos) / (nuL - dS.pos), n), th = HCK * dS.pos, ln = Math.log(Kf / R.v);
      if (!(ln > 0)) { out.push({ pos: dS.pos, bad: true }); return; }
      out.push({ pos: dS.pos, posAS: -dA.pos, R: R.v, seR: R.se, T: th / ln, seT: th / (ln * ln) * R.se / R.v, n: n });
    });
    return out;
  }

  // ------------------------------------------------------------------ several samples
  function matchBands(ref, smp, tolF) {
    var pairs = [], uR = {}, uS = {}, out = [];
    ref.forEach(function (a, i) {
      smp.forEach(function (b, j) {
        var d = Math.abs(a.pos - b.pos), tol = Math.max(6, (tolF || 0.75) * Math.max(a.fwhm, b.fwhm));
        if ((a.mode && a.mode === b.mode) || d <= tol) pairs.push([a.mode && a.mode === b.mode ? -1 / (1 + d) : d, i, j]);
      });
    });
    pairs.sort(function (p, q) { return p[0] - q[0]; });
    pairs.forEach(function (p) { if (uR[p[1]] || uS[p[2]]) return; uR[p[1]] = uS[p[2]] = 1; out.push([ref[p[1]], smp[p[2]]]); });
    return { pairs: out.sort(function (p, q) { return p[0].pos - q[0].pos; }),
             lost: ref.filter(function (a, i) { return !uR[i]; }), added: smp.filter(function (b, j) { return !uS[j]; }) };
  }
  /* Shift of every band from the reference sample. cal: calibration uncertainty between two measurements (cm⁻¹),
     added in quadrature; a shift is significant when it exceeds three combined standard errors. */
  /* Width used to compare spectra: the intrinsic Lorentzian width for Voigt bands, the FWHM otherwise. */
  function wid(b) { return b.type === 'V' ? b.gammaL : b.fwhm; }
  function seWid(b) { return b.type === 'V' ? b.seGammaL : b.seFwhm; }
  function compare(list, refIdx, o) {
    o = o || {};
    var R = list[refIdx], cal = +o.cal || 0, out = [];
    list.forEach(function (S, k) {
      if (k === refIdx || !S) return;
      var m = matchBands(R.bands, S.bands), rows = m.pairs.map(function (p) {
        var a = p[0], b = p[1], dw = b.pos - a.pos, s = Math.sqrt(a.sePos * a.sePos + b.sePos * b.sePos + cal * cal);
        var row = { ref: a, smp: b, dw: dw, se: s, sig: Math.abs(dw) > 3 * s, dG: wid(b) - wid(a), seG: Math.sqrt(Math.pow(seWid(a), 2) + Math.pow(seWid(b), 2)),
                    area: isFinite(a.area) && isFinite(b.area) ? ratioIndep(b.area, b.seArea, a.area, a.seArea) : null };
        if (o.strainK && o.strainRef && Math.abs(a.pos - o.strainRef) <= 15) row.stress = { v: o.strainK * dw, se: Math.abs(o.strainK) * s };
        return row;
      });
      out.push({ idx: k, rows: rows, lost: m.lost, added: m.added });
    });
    return out;
  }
  /* Straight line y = a + b x. Without SE: ordinary least squares, errors from the residuals. With SE (array of the points'
     standard errors): weights 1/SE², errors scaled by max(1, √(χ²/(n − 2))), so they are never smaller than the propagated ones. */
  function linfit(X, Y, SE) {
    var n = X.length, wt = X.map(function (_, i) { return SE && SE[i] > 0 ? 1 / (SE[i] * SE[i]) : 1; }), sw = 0, mx = 0, my = 0, i;
    for (i = 0; i < n; i++) { sw += wt[i]; mx += wt[i] * X[i]; my += wt[i] * Y[i]; } mx /= sw; my /= sw;
    var sxx = 0, sxy = 0; for (i = 0; i < n; i++) { sxx += wt[i] * (X[i] - mx) * (X[i] - mx); sxy += wt[i] * (X[i] - mx) * (Y[i] - my); }
    var b = sxy / sxx, a = my - b * mx, ss = 0; for (i = 0; i < n; i++) ss += wt[i] * Math.pow(Y[i] - a - b * X[i], 2);
    var s2 = n > 2 ? ss / (n - 2) : NaN; if (SE) s2 = Math.max(1, s2);
    return { a: a, b: b, seb: Math.sqrt(s2 / sxx), sea: Math.sqrt(s2 * (1 / sw + mx * mx / sxx)), s: Math.sqrt(n > 2 ? ss / (n - 2) : NaN), n: n, weighted: !!SE };
  }
  /* Three-phonon (cubic) anharmonic decay: ω(T) = ω₀ + C[1 + 2/(eˣ − 1)] (Balkanski et al. 1983) and
     Γ(T) = Γ₀ + A[1 + 2/(eˣ − 1)] (Klemens 1966), x = hcω₀/(2kT). ω₀ and C by Gauss–Newton; Γ₀ and A linear. */
  function bose2(w0, T) { var x = HCK * w0 / (2 * T); return 1 + 2 / (Math.exp(x) - 1); }
  function anharmonic(T, W, SE) {
    var p = [W[0] + 1, -1], n = T.length, it, lam = 1e-3, wt = T.map(function (_, i) { return SE && SE[i] > 0 ? 1 / (SE[i] * SE[i]) : 1; });
    function f(q, t) { return q[0] + q[1] * bose2(q[0], t); }
    function ssr(q) { var s = 0; for (var i = 0; i < n; i++) s += wt[i] * Math.pow(W[i] - f(q, T[i]), 2); return s; }
    // linear start: with ω₀ fixed near the data, ω is linear in C
    var u = T.map(function (t) { return bose2(W[0], t); }), lf = linfit(u, W, SE); p = [lf.a, lf.b];
    var S = ssr(p);
    for (it = 0; it < 200; it++) {
      var J = [], r = [], i;
      for (i = 0; i < n; i++) { var h0 = 1e-4 * Math.max(1, Math.abs(p[0])), fp = f([p[0] + h0, p[1]], T[i]), fm = f([p[0] - h0, p[1]], T[i]);
        J.push([(fp - fm) / (2 * h0), bose2(p[0], T[i])]); r.push(W[i] - f(p, T[i])); }
      var A = [[0, 0], [0, 0]], g = [0, 0];
      for (i = 0; i < n; i++) { A[0][0] += wt[i] * J[i][0] * J[i][0]; A[0][1] += wt[i] * J[i][0] * J[i][1]; A[1][1] += wt[i] * J[i][1] * J[i][1]; g[0] += wt[i] * J[i][0] * r[i]; g[1] += wt[i] * J[i][1] * r[i]; }
      A[1][0] = A[0][1];
      var B = [[A[0][0] * (1 + lam), A[0][1]], [A[1][0], A[1][1] * (1 + lam)]], det = B[0][0] * B[1][1] - B[0][1] * B[1][0];
      if (!det) break;
      var dp = [(B[1][1] * g[0] - B[0][1] * g[1]) / det, (B[0][0] * g[1] - B[1][0] * g[0]) / det], pt = [p[0] + dp[0], p[1] + dp[1]], St = ssr(pt);
      if (St < S) { var done = (S - St) < 1e-14 * (S + 1e-30); p = pt; S = St; lam /= 3; if (done) break; } else { lam *= 4; if (lam > 1e8) break; }
    }
    var J2 = T.map(function (t) { var h0 = 1e-4 * Math.max(1, Math.abs(p[0])); return [(f([p[0] + h0, p[1]], t) - f([p[0] - h0, p[1]], t)) / (2 * h0), bose2(p[0], t)]; });
    var M = [[0, 0], [0, 0]]; J2.forEach(function (j, i) { M[0][0] += wt[i] * j[0] * j[0]; M[0][1] += wt[i] * j[0] * j[1]; M[1][1] += wt[i] * j[1] * j[1]; }); M[1][0] = M[0][1];
    var dt = M[0][0] * M[1][1] - M[0][1] * M[1][0], s2 = n > 2 ? S / (n - 2) : NaN; if (SE) s2 = Math.max(1, s2);
    return { w0: p[0], C: p[1], seW0: Math.sqrt(s2 * M[1][1] / dt), seC: Math.sqrt(s2 * M[0][0] / dt), s: Math.sqrt(s2) };
  }
  /* temps: temperature (K) of each spectrum. Bands are followed from the coldest spectrum upwards, each matched to
     the same band at the previous temperature. */
  function tempSeries(list, temps) {
    var idx = []; list.forEach(function (r, i) { if (r && isFinite(temps[i]) && temps[i] > 0) idx.push(i); });
    if (idx.length < 3) return null;
    idx.sort(function (a, b) { return temps[a] - temps[b]; });
    var chains = list[idx[0]].bands.map(function (b) { return [{ i: idx[0], b: b }]; });
    for (var k = 1; k < idx.length; k++) {
      var prev = chains.map(function (c) { return c[c.length - 1].b; }), m = matchBands(prev, list[idx[k]].bands, 1.5);
      m.pairs.forEach(function (p) { var ci = prev.indexOf(p[0]); chains[ci].push({ i: idx[k], b: p[1] }); });
    }
    return chains.filter(function (c) { return c.length >= 3; }).map(function (c) {
      var T = c.map(function (e) { return temps[e.i]; }), W = c.map(function (e) { return e.b.pos; }), SW = c.map(function (e) { return e.b.sePos; }),
          SG = c.map(function (e) { return e.b.type === 'V' ? e.b.seGammaL : e.b.seFwhm; }), G = c.map(function (e) { return e.b.type === 'V' ? e.b.gammaL : e.b.fwhm; });
      var out = { name: c[0].b.name, pos0: c[0].b.pos, pts: c.map(function (e, q) { return { i: e.i, T: T[q], w: W[q], se: e.b.sePos, G: G[q], seG: e.b.type === 'V' ? e.b.seGammaL : e.b.seFwhm }; }),
                  lw: linfit(T, W, SW), lg: linfit(T, G, SG) };
      if (c.length >= 5 && T[T.length - 1] - T[0] >= 100) {
        out.an = anharmonic(T, W, SW);
        var u = T.map(function (t) { return bose2(out.an.w0, t); }), gl = linfit(u, G, SG);
        out.anG = { G0: gl.a, seG0: gl.sea, A: gl.b, seA: gl.seb };
      }
      return out;
    });
  }

  // ------------------------------------------------------------------ synthetic spectra (demo and tests)
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function gauss(r) { var u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  /* bands: [{type 'L'|'G'|'B'|'V', pos, I (height; area for V), fwhm (Lorentzian width for V), gw (V), q (B)}], skew δ (cm⁻¹),
     background {a0, a1, a2, exp:[A, scale]}, noise σ (absolute) or poisson (true: counts noise), seed. */
  function synth(spec) {
    var x = [], y = [], r = rng(spec.seed || 1);
    for (var w = spec.from; w <= spec.to + 1e-9; w += spec.step) x.push(+w.toFixed(6));
    x.forEach(function (xx) {
      var v = 0;
      spec.bands.forEach(function (b) {
        var t = b.type || 'L', p = t === 'B' ? [b.pos, b.I, b.fwhm, b.q] : [b.pos, b.I, b.fwhm], c = { type: t, gw: b.gw };
        if (spec.skew && t !== 'B') {         // instrument skew δ applied as in the fit, relative to the band's total FWHM
          var W = t === 'V' ? 0.5346 * b.fwhm + Math.sqrt(0.2166 * b.fwhm * b.fwhm + b.gw * b.gw) : b.fwhm, r = Math.max(-0.9, Math.min(0.9, spec.skew / W));
          c.sL = 1 + r; c.sR = 1 - r;
        }
        v += shape(c, xx, p, 0, null);
      });
      var bg = spec.background || {}, t2 = (xx - spec.from) / (spec.to - spec.from);
      v += (bg.a0 || 0) + (bg.a1 || 0) * t2 + (bg.a2 || 0) * t2 * t2 + (bg.exp ? bg.exp[0] * Math.exp(-(xx - spec.from) / bg.exp[1]) : 0);
      if (spec.noise) v += spec.noise * gauss(r);
      if (spec.poisson) v += Math.sqrt(Math.max(v, 1)) * gauss(r);
      y.push(v);
    });
    return { x: x, y: y };
  }

  var api = { VERSION: VERSION, HC: HC, HCK: HCK, TAU_C: TAU_C, SI_REF: SI_REF, PRESETS: PRESETS, MOS2_DW: MOS2_DW,
              parse: parse, guessXUnit: guessXUnit, prepare: prepare, whittaker: whittaker, arpls: arpls, lambdaFor: lambdaFor,
              faddeeva: faddeeva, voigt: voigt, shape: shape, evalModel: evalModel, lmfit: lmfit, findPeaks: findPeaks, noiseLevel: noiseLevel,
              analyse: analyse, curve: curve, compare: compare, tempSeries: tempSeries, linfit: linfit, anharmonic: anharmonic, bose2: bose2,
              asTemperature: asTemperature, ratio: ratio, matchBands: matchBands, synth: synth, median: median, normDigits: normDigits, num: num };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PLRaman = api;
})(this);
