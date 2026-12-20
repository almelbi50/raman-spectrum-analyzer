# Sample spectra

All 15 files are computer-generated, not measured. The noise follows counting statistics. Generator:
`python tests/make_samples.py`, which also rewrites `ANSWER_KEY.ar.md` (Arabic) with the result of the tool for every file.

| File | Settings | True values |
|---|---|---|
| S01–S06 `Si_100K` … `Si_600K` | Si, instrument width 2 cm⁻¹, laser 532 nm, T from the name | ω(T) = 525.932 − 2.96 u, Γ_L(T) = 0.6 + 1.25 u, u = 1 + 2/(exp(hcω₀/2kT) − 1) |
| S07 `Si_stressed` | Si, width 2, reference S10 | ω = 521.5, shift +0.80 cm⁻¹, stress −400 MPa |
| S08 `uc-Si_film` | Si, width 2 | crystalline fraction 0.4195 |
| S09 `Si_doped_Fano` | Si, Fano on | ω₀ = 518.0, Γ = 9.0, q = −0.15 |
| S10 `Si_wafer_reference` | Si, width 2 | ω = 520.7, Γ_L = 3.0 |
| S11, S12, S13 `MoS2` | MoS₂, width 2.5 | A₁g − E¹₂g = 18.8, 21.7, 25.3 cm⁻¹ (1 layer, 2 layers, 4 or more) |
| S14 `Ge_wavelength_532nm` | Ge, axis in nm, laser 532 nm | ω = 300.5, FWHM = 3.5 |
| S15 `GaN` | GaN, width 2 | E₂(high) = 568.5 (Γ_L = 3.5), A₁(LO) = 734.5 |
