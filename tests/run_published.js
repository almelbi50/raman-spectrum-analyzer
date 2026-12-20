// usage: node tests/run_published.js <coreAbsPath> <dataDir> -> JSON
const R = require(process.argv[2]), fs = require('fs'), path = require('path');
const dir = process.argv[3];
const map = { Silicon: 'si', Diamond: 'diamond', Molybdenite: 'mos2', Moissanite: 'sic6h', Zincite: 'zno' };
const out = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
  const key = f.split('__')[0], preset = map[key];
  const p = R.parse(fs.readFileSync(path.join(dir, f), 'utf8'), f);
  const sp = R.prepare(p.x, p.series[0].y, { laser: 532 });
  const a = R.analyse(sp, Object.assign({ preset, instr: 0 }, JSON.parse(process.argv[4] || '{}')));
  out[key] = { file: f, preset, n: p.x.length, range: sp.range, step: sp.step, baseL: a.baseL, noise: a.noise,
    bands: a.bands.map(b => ({ name: b.name, type: b.type, pos: b.pos, sePos: b.sePos, skew: b.skew, fwhm: b.fwhm, seFwhm: b.seFwhm, height: b.height, area: b.area, tau: b.tau, added: b.added, atBound: b.atBound })),
    skew: a.skew, skewEst: a.skewEst, metrics: a.metrics, flags: a.flags.map(x => x.k), warnings: a.warnings.map(w => w.k + (w.v != null ? ':' + JSON.stringify(w.v) : '')) };
}
process.stdout.write(JSON.stringify(out, null, 1));
