# Raman Spectrum Analyzer

[![CI](https://github.com/almelbi50/raman-spectrum-analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/almelbi50/raman-spectrum-analyzer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<div dir="rtl">

**محلل أطياف رامان** صفحة ويب واحدة تحوّل طيف رامان إلى مقادير للباحث: موضع كل قمة وعرضها ومساحتها وعمر الفونون، والانزياح عن
مرجع والإجهاد، وتغير الطيف مع الحرارة، مع الخطأ المعياري لكل نتيجة. تعمل داخل المتصفح بلا تثبيت، وتبقى ملفاتك على جهازك.
الواجهة بالعربية والإنجليزية. التفاصيل بالإنجليزية أدناه.

</div>

A single web page (Arabic and English) that turns a Raman spectrum into physical quantities with standard errors. Nothing
to install, and your files stay in your browser.

**Use it:** download [`dist/raman-analyzer.html`](dist/raman-analyzer.html) and open it in a browser.

- **Reading:** text files with any common separator; Raman shift in cm⁻¹ or absolute wavelength in nm with the laser line.
- **Baseline** by arPLS. **Band shapes:** Lorentzian, Gaussian, Voigt with the instrument width fixed, and Fano, with optional
  instrument line skew.
- **Robust (HC3) standard errors**, suited to counting noise.
- **Derived quantities:** phonon lifetime, area and intensity ratios, crystalline fraction, shift from a reference with its
  significance, stress, MoS₂ layer number, temperature from the anti-Stokes side, and temperature series (linear and
  three-phonon decay).
- **Mode names** for Si, Ge, GaAs, GaN, SiC (4H, 6H, 3C), ZnO, diamond, MoS₂ and graphene. The fit itself works for any material.
- **Output:** PNG, SVG, CSV and a printable report.

The examples built into the page are computer-generated and labelled as such.

## Limits

- Calibrate the axis (the Si line at 520.7 cm⁻¹ is built in) before reading absolute positions or stress.
- On instruments with a skewed line, symmetric shapes bias the position by up to about 1 cm⁻¹. Use the skew option, and compare
  with a reference measured on the same instrument. With the skew option, fitted positions can still lie 0.4–0.8 cm⁻¹ above the
  highest point of the line.
- Phonon lifetimes need the instrument width.

## Development

```bash
python build.py          # src/ → dist/raman-analyzer.html
```

`src/core.js` holds all calculations and has no page code, so Node can run it: `require("./src/core.js")`.

## Tests and validation

```bash
pip install -r requirements-test.txt && python -m playwright install chromium     # Node.js is also needed
pytest
```

- `tests/check_core.py`: 37 checks of the core against SciPy (baseline, Voigt profile, fits and their covariances), Monte Carlo
  checks of the error bars under white and counting noise, the false-alarm rate of the "significant shift" verdict, and recovery
  of known physics.
- `tests/test_page.py`: the built page runs its examples in both languages without script errors.
- `samples/`: 15 computer-generated spectra with a known answer (`samples/README.md`).

**Measured spectra.** Version 2.1 was also run on five raw 532 nm spectra of the [RRUFF](https://www.rruff.net) database: Si
(R050145), diamond (X070001), MoS₂ (R050209), 6H-SiC (R110106) and ZnO (R060027). They are not included here, because we found
no licence that allows redistribution. Download them from RRUFF into one folder and run
`node tests/run_published.js <absolute path of src/core.js> <folder> '{"skew":"auto"}'`.

## How this software was written (AI disclosure)

All source code in this repository, in every version, was written by generative AI, not by hand. The current version
was written with Claude models (Anthropic) through Claude Code, which also wrote the tests and the documentation. The
maintainer of [phy-lab.com](https://phy-lab.com) directed the work, set the method of analysis, supplied the
scientific references and reviewed the results. The checks listed above are there so that you can verify the tool
yourself; please report anything that looks wrong.

## Contributing and support

Please open an issue for questions and problems, in English or Arabic. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Citation

See [CITATION.cff](CITATION.cff) (GitHub shows a "Cite this repository" button).

## Licence

Code and synthetic samples: [MIT](LICENSE). The phy-lab.com name identifies the project and is not licensed for use as a
mark by others. The page asks Google Fonts for its typefaces and falls back to system fonts offline.
