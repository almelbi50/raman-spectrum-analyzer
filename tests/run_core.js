// Reads test cases (JSON) from argv[2], runs src/core.js, writes the results as JSON to stdout.
const R = require('../src/core.js'), fs = require('fs');
const cases = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = {};
const KEYS = ['name', 'mode', 'type', 'pos', 'sePos', 'height', 'seHeight', 'fwhm', 'seFwhm', 'gammaL', 'seGammaL', 'area', 'seArea', 'tau', 'seTau', 'q', 'seQ', 'added', 'atBound'];
const slimB = b => { const o = {}; KEYS.forEach(k => { if (b[k] !== undefined) o[k] = b[k]; }); return o; };
const slim = a => ({ bands: a.bands.map(slimB), metrics: a.metrics, flags: a.flags.map(f => f.k), warnings: a.warnings.map(w => w.k), baseL: a.baseL, noise: a.noise, skew: a.skew, skewEst: a.skewEst });
function run(spec, prep, opts) { const s = R.synth(spec); return R.analyse(R.prepare(s.x, s.y, prep || {}), opts || {}); }
for (const c of cases) {
  try {
    if (c.op === 'arpls') out[c.id] = R.arpls(c.y, c.lam, c.ratio, c.maxIter).z;
    else if (c.op === 'voigt') out[c.id] = c.x.map(x => R.voigt(x, c.fG, c.fL, null));
    else if (c.op === 'lmfit') {
      const model = { comps: c.comps, lin: c.lin, xc: c.xc, xs: c.xs };
      const r = R.lmfit(model, c.x, c.y, c.p0, null, null, {});
      out[c.id] = { p: r.p, cov: r.cov, s: r.s };
    }
    else if (c.op === 'parse') { const p = R.parse(c.text, 'f'); out[c.id] = { x: p.x, y: p.series[0].y, unit: p.guess.xUnit }; }
    else if (c.op === 'analyse') {
      let x = c.x, y = c.y;
      if (c.spec) { const s = R.synth(c.spec); x = s.x; y = s.y; }
      const sp = R.prepare(x, y, c.prep || {}), t0 = Date.now(), an = R.analyse(sp, c.opts || {});
      out[c.id] = Object.assign(slim(an), { ms: Date.now() - t0, offset: sp.offset, range: sp.range, warnings0: sp.warnings.map(w => w.k) });
    }
    else if (c.op === 'mc') {             // same spectrum, new noise each time
      const res = [];
      for (let k = 0; k < c.n; k++) res.push(slim(run(Object.assign({}, c.spec, { seed: 1000 + k }), c.prep, c.opts)));
      out[c.id] = res;
    }
    else if (c.op === 'series') {         // several spectra → tempSeries and compare
      const list = c.specs.map(s => R.analyse(R.prepare(R.synth(s).x, R.synth(s).y, c.prep || {}), c.opts || {}));
      const ts = c.temps ? R.tempSeries(list, c.temps) : null;
      const cmp = R.compare(list, c.ref || 0, c.cmp || {});
      out[c.id] = { ts: ts && ts.map(q => ({ name: q.name, pts: q.pts, lw: q.lw, lg: q.lg, an: q.an, anG: q.anG })),
                    cmp: cmp.map(q => ({ idx: q.idx, rows: q.rows.map(w => ({ ref: w.ref.pos, smp: w.smp.pos, name: w.ref.name, dw: w.dw, se: w.se, sig: w.sig, dG: w.dG, seG: w.seG, stress: w.stress })), lost: q.lost.map(slimB), added: q.added.map(slimB) })) };
    }
    else if (c.op === 'pairs') {          // independent pairs: compare each sample with its own reference
      out[c.id] = c.pairs.map(pr => { const L = pr.map(s => { const q = R.synth(s); return R.analyse(R.prepare(q.x, q.y, {}), c.opts || {}); });
        return R.compare(L, 0, c.cmp || {})[0].rows.map(w => ({ name: w.ref.name, dw: w.dw, se: w.se, sig: w.sig })); });
    }
    else if (c.op === 'tsmc') {           // many temperature series: the fitted ω(T), Γ(T) parameters of the first chain
      out[c.id] = c.sets.map(specs => { const L = specs.map(s => { const q = R.synth(s); return R.analyse(R.prepare(q.x, q.y, {}), c.opts || {}); });
        const t = R.tempSeries(L, c.temps)[0]; return { an: t.an, anG: t.anG, lw: t.lw }; });
    }
    else if (c.op === 'anharmonic') out[c.id] = R.anharmonic(c.T, c.W);
  } catch (e) { out[c.id] = { error: String(e && e.stack || e) }; }
}
process.stdout.write(JSON.stringify(out));
