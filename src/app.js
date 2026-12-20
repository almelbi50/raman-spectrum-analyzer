/* PHY-LAB Raman Spectrum Analyzer: page logic (bilingual). The computation is in core.js (PLRaman). */
(function () {
  'use strict';
  var R = window.PLRaman;
  var $ = function (id) { return document.getElementById(id); };
  var LANG = location.hash.toLowerCase() === '#en' ? 'en' : 'ar';

  var TX = {
    ar: {
      title: 'محلل أطياف رامان',
      lead: 'ارفع طيف رامان أو أكثر كما يخرج من الجهاز. تطرح الأداة الخط الأساسي، وتجد القمم وتلائمها، وتعطي لكل قمة موضعها وعرضها ومساحتها مع أخطائها المعيارية، وعمر الفونون من عرضها. ومع أكثر من عينة تقيس انزياح كل قمة عن عينة مرجعية ومعنويته، والإجهاد، والأنماط التي ظهرت أو اختفت، ومع سلسلة درجات حرارة تحسب dω/dT وdΓ/dT وتلائم نموذج التفكك اللاتوافقي. كل الحساب يجري في متصفحك ولا يُرفع أي ملف.',
      h_in: '١. الأطياف', drop_b: 'اسحب ملفات الطيف إلى هنا أو انقر للاختيار',
      drop_s: 'نص أو CSV: عمود إزاحة رامان (cm⁻¹) أو طول موجي مطلق (nm)، وعمود شدة أو أكثر. الفاصل والفاصلة العشرية والأرقام العربية تُكتشف تلقائيًا، وتُقبل الإزاحات السالبة (جهة ضد ستوكس).',
      demo1: 'مثال: سيليكون بست درجات حرارة', demo2: 'مثال: MoS₂ بعدد طبقات مختلف', demo3: 'مثال: سيليكون دقيق التبلور ومرجع', clear: 'مسح الكل',
      demo_note: 'بيانات توضيحية مولّدة حاسوبيًا، ليست قياسًا.',
      readok: '{0}: {1} نقطة، {2} طيف', readerr: 'تعذّرت قراءة {0}: {1}',
      e_nodata: 'لم نجد عمودين رقميين على الأقل', e_fewpoints: 'النقاط قليلة جدًا (أقل من 30)', e_laser: 'المحور بالنانومتر: اختر طول موجة الليزر لتحويله إلى إزاحة رامان',
      e_nostokes: 'لا توجد نقاط كافية فوق أقل إزاحة محللة',
      h_opts: '٢. الإعدادات', o_preset: 'المادة (لتسمية الأنماط)', m_generic: 'عامة (بلا تسمية)', m_si: 'سيليكون Si', m_ge: 'جرمانيوم Ge', m_gan: 'GaN (ورتزايت)', m_diamond: 'ألماس', m_graphene: 'جرافين',
      o_shape: 'شكل القمم', o_auto: 'تلقائي', sh_L: 'لورنتزي', sh_V: 'فوكت', sh_G: 'غاوسي', sh_B: 'فانو (BWF)',
      o_instr: 'عرض الجهاز FWHM (cm⁻¹)', o_skew: 'التواء خط الجهاز δ', sk_off: 'بلا (خط متماثل)', sk_ref: 'يُقدَّر من العينة المرجعية', sk_each: 'يُقدَّر من كل طيف', sk_man: 'قيمة يدوية', o_skew_v: 'δ (cm⁻¹)',
      m_skew: 'التواء خط الجهاز δ', m_skew_sub: 'من القمة عند <bdi dir="ltr">{0} cm⁻¹</bdi> (FWHM {1}) في {2}. نصف العرض في جهة الأعداد الموجية الأقل أكبر بمقدار δ، والموضع المعروض هو قمة الخط.', m_skew_sys: ' وخطأ δ يضيف نحو ±{0} cm⁻¹ إلى المواضع المطلقة، وهو مشترك بين العينات فلا يدخل في مقارنة الإزاحة.', m_skew_man: 'قيمة مدخلة يدويًا. نصف العرض في جهة الأعداد الموجية الأقل أكبر بمقدار δ، والموضع المعروض هو قمة الخط.',
      w_skew0: 'لم يظهر التواء معنوي في خط الجهاز (δ = {0} cm⁻¹ في {1})، فاستُعمل الشكل المتماثل.', w_skewnone: 'لم توجد قمة ضيقة واضحة في {0} لتقدير التواء خط الجهاز، فاستُعمل الشكل المتماثل.', w_skewedge: 'التواء خط الجهاز المقدَّر كبير (قرب حد البحث)، فتأكد أن القمة المرجعية مفردة بلا كتف.', w_skewhint: 'إذا بدت القمم الضيقة غير متماثلة (ذيل أطول في جهة واحدة) أو انقسمت القمة الواحدة إلى قمتين متلاصقتين، فالسبب غالبًا شكل خط الجهاز: اختر «التواء خط الجهاز» وقدّره من قمة مرجعية ضيقة (رقاقة سيليكون أو ألماس) مقيسة بالإعدادات نفسها.', o_laser: 'طول موجة الليزر', o_laser_none: 'غير محدد', o_other: 'قيمة أخرى', o_laser_nm: 'الليزر (nm)',
      o_wmin: 'أقل إزاحة تُحلل (cm⁻¹)', o_baseL: 'طول الخط الأساسي (cm⁻¹)', o_si: 'قمة السيليكون المقيسة للمعايرة (cm⁻¹)',
      o_K: 'معامل الإجهاد K (MPa لكل cm⁻¹)', o_w0: 'موضع القمة دون إجهاد ω₀ (cm⁻¹)', o_cal: 'خطأ المعايرة بين القياسات (cm⁻¹)',
      o_asn: 'الكاشف (لنسبة ضد ستوكس)', o_asn3: 'عدّ فوتونات CCD (n = 3)', o_asn4: 'طاقة (n = 4)', o_y: 'معامل y لنسبة التبلور', o_fano: 'شكل فانو للقمة الرئيسية (مادة مُشوَّبة)', o_base: 'طرح الخط الأساسي (arPLS)',
      busy: 'جارٍ التحليل…', done: 'اكتمل تحليل {0} طيف في {1} ث.',
      h_samples: '٣. العينات', th_act: 'المعروضة', th_ref: 'المرجع', th_name: 'العينة', th_T: 'T (K)', th_x: 'المحور', th_n: 'النقاط', th_range: 'المدى (cm⁻¹)', th_main: 'أقوى قمة (cm⁻¹)', th_state: 'الحالة',
      x_cm: 'إزاحة cm⁻¹', x_nm: 'طول موجي nm', st_ok: 'تم', st_warn: '{0} تنبيه', del: 'حذف',
      h_plot: '٤. الطيف والملاءمة', o_view: 'العرض', v_fit: 'بعد طرح الخط الأساسي: الملاءمة والبواقي', v_raw: 'الطيف الخام والخط الأساسي', o_from: 'من (cm⁻¹)', o_to: 'إلى (cm⁻¹)',
      lg_data: 'البيانات', lg_fit: 'مجموع الملاءمة', lg_base: 'الخط الأساسي',
      png: 'تنزيل الرسم PNG', svgdl: 'تنزيل SVG', csv1: 'النتائج CSV', csv2: 'منحنيات الملاءمة CSV', csv3: 'الانزياح والحرارة CSV', print: 'طباعة التقرير',
      t_res: 'نتائج العينة', t_cmp: 'انزياح القمم', t_temp: 'الاعتماد على الحرارة', t_warn: 'التنبيهات', t_method: 'الطريقة والمراجع',
      none: 'لا توجد نتائج بعد.',
      h_metrics: 'المقادير المشتقة', h_bands: 'القمم الملائمة', h_ratio: 'نسبة الشدة بين قمتين', h_edit: 'تعديل القمم', h_quality: 'جودة الملاءمة',
      c_band: 'القمة', c_shape: 'الشكل', c_pos: 'الموضع ω (cm⁻¹)', c_h: 'الارتفاع', c_w: 'FWHM (cm⁻¹)', c_gl: 'Γ<sub>L</sub> (cm⁻¹)', c_a: 'المساحة', c_tau: 'τ (ps)', c_q: 'q = 1/Q',
      n_tau: 'عمر الفونون τ = 1/(2πcΓ<sub>L</sub>) = 5.309/Γ<sub>L</sub> ps. في شكل فوكت Γ<sub>L</sub> هو العرض الذاتي بعد فصل عرض الجهاز. في الشكل اللورنتزي دون عرض جهاز يشمل العرضُ عرضَ الجهاز، فتكون τ حدًا أدنى (≥). لا تُحسب τ للقمة الغاوسية لأن عرضها غير متجانس، وهي في شكل فانو تقريبية (≈).',
      n_added: '* قمة ظهرت في البواقي وأُبقيت لأنها خفّضت معيار BIC بأكثر من 10.',
      n_manual: 'القمم محددة يدويًا لهذه العينة.', b_auto: 'العودة إلى الكشف التلقائي', b_add: 'إضافة قمة', e_pos: 'الموضع (cm⁻¹)', e_shape: 'الشكل',
      r_a: 'البسط', r_b: 'المقام', r_kind: 'بالـ', r_h: 'الارتفاع', r_ar: 'المساحة', r_note: 'إذا وقعت القمتان في مجموعة ملاءمة واحدة دخل التغاير بينهما في الخطأ.',
      n_stressT: 'لا يُحسب الإجهاد لهذه العينة: درجة حرارتها المدخلة بعيدة عن حرارة الغرفة، فالانزياح يشمل الانزياح الحراري.', cmp_dT: 'درجتا حرارة العينتين مختلفتان، فالانزياح يشمل الانزياح الحراري ولا يُحسب منه إجهاد.',
      m_stress: 'الإجهاد من الانزياح <bdi dir="ltr">σ = K(ω − ω₀)</bdi>', m_stress_sub: '<bdi dir="ltr">ω = {0}, ω₀ = {1}, K = {2} MPa/cm⁻¹</bdi>. السالب انضغاط والموجب شد (إجهاد أحادي المحور). يفترض أن الإجهاد وحده سبب الانزياح، وفي البلورات النانوية والسبائك يُسهم حصر الفونونات والتركيب فيه أيضًا.',
      m_xc: 'نسبة التبلور X<sub>c</sub>', m_xc_sub: '<bdi dir="ltr">X<sub>c</sub> = (A<sub>520</sub> + A<sub>510</sub>)/(A<sub>520</sub> + A<sub>510</sub> + y A<sub>480</sub>), y = {0}</bdi>',
      m_mos2: 'ω(A<sub>1g</sub>) − ω(E¹<sub>2g</sub>)', m_mos2_l: 'يتسق مع: {0}', L1: 'طبقة واحدة', L2: 'طبقتين', L3: 'ثلاث طبقات', 'L4+': 'أربع طبقات فأكثر',
      m_mos2r: 'A(A<sub>1g</sub>)/A(E¹<sub>2g</sub>) بالمساحة',
      m_idig: 'I<sub>D</sub>/I<sub>G</sub> بالارتفاع', m_ld: 'المسافة بين العيوب L<sub>D</sub>', m_w2d: 'عرض 2D', sys: 'من معامل المعادلة',
      m_ast: 'درجة الحرارة من ضد ستوكس عند {0} cm⁻¹', m_ast_sub: '<bdi dir="ltr">I<sub>AS</sub>/I<sub>S</sub> = {0}, n = {1}</bdi>', m_ast_weak: 'قمة ضد ستوكس عند {0} cm⁻¹ أضعف من ثلاثة أضعاف خطئها.', m_ast_bad: 'نسبة ضد ستوكس عند {0} cm⁻¹ لا تعطي درجة حرارة موجبة: تحقق من طول موجة الليزر واستجابة الجهاز.',
      q_group: 'مجموعة <bdi dir="ltr">{0}–{1} cm⁻¹</bdi>', q_s: 'انحراف البواقي / الضجيج المقدّر', q_iter: 'التكرارات', q_L: 'طول الخط الأساسي', q_auto: 'تلقائي: أربعة أضعاف أعرض قمة، ولا يقل عن 500',
      cmp_need: 'ارفع عينتين أو أكثر، واختر المرجع من عمود «المرجع» في جدول العينات.',
      cmp_note: '<bdi dir="ltr">Δω = ω(sample) − ω(ref)</bdi>. الخطأ يجمع خطأي الموضعين وخطأ المعايرة المدخل تربيعيًا، والانزياح معنوي إذا زاد على ثلاثة أضعافه. عمود σ يفترض أن الإجهاد وحده سبب الانزياح. ΔΓ للعرض الذاتي Γ<sub>L</sub> في شكل فوكت، ولـ FWHM في غيره.',
      c_ref: 'المرجع ω', c_smp: 'العينة ω', c_dw: 'Δω (cm⁻¹)', c_sig: 'الحكم', c_dg: 'ΔΓ (cm⁻¹)', c_ar: 'نسبة المساحة', c_st: 'σ (MPa)',
      sig_y: 'انزياح معنوي', sig_n: 'ضمن الخطأ', cmp_new: 'أنماط جديدة في العينة (لا مقابل لها في المرجع)، وقد تكون أنماطًا تنشطها العيوب أو طورًا آخر:', cmp_lost: 'أنماط في المرجع غابت عن العينة:', cmp_vs: '{0} مقابل {1}',
      tmp_need: 'أدخل درجة الحرارة (K) لثلاث عينات على الأقل في عمود T من جدول العينات.',
      tmp_note: 'تتبع الأداة كل قمة من أبرد طيف إلى أسخنه. الخط المستقيم يعطي dω/dT وdΓ/dT، ومع خمس نقاط على مدى 100 K على الأقل يلائم نموذج التفكك إلى فونونين:<div class="eq">ω(T) = ω₀ + C[1 + 2/(eˣ − 1)],   Γ(T) = Γ₀ + A[1 + 2/(eˣ − 1)],   x = hcω₀/2kT</div>',
      c_n: 'النقاط', c_dwdt: 'dω/dT (cm⁻¹/K)', c_dgdt: 'dΓ/dT (cm⁻¹/K)', c_w0: 'ω₀ (cm⁻¹)', c_C: 'C (cm⁻¹)', c_G0: 'Γ₀ (cm⁻¹)', c_A: 'A (cm⁻¹)', tmp_pick: 'القمة المرسومة', tmp_lin: 'خطي', tmp_an: 'لاتوافقي',
      w_none: 'لا تنبيهات لهذه العينة.',
      w_converted: 'حُوّل المحور من طول موجي مطلق إلى إزاحة رامان: Δν̃ = 10⁷/λ₀ − 10⁷/λ.',
      w_antistokes: 'أغلب النقاط بإزاحة سالبة: تحقق من طول موجة الليزر، أو من أن الملف يحوي جهة ستوكس.',
      w_bigoffset: 'تصحيح السيليكون كبير ({0} cm⁻¹): تحقق من القيمة المدخلة.',
      w_saturated: 'قمة مسطحة عند الحد الأعلى: يبدو أن الكاشف تشبّع، فالارتفاعات والعروض غير موثوقة.',
      w_spike: 'نقاط حادة منفردة (أشعة كونية على الأرجح) عند {0} cm⁻¹ لم تُعامل قممًا.',
      f_misfit: 'البواقي في <bdi dir="ltr">{0}–{1} cm⁻¹</bdi> أكبر من الضجيج بمعامل {2}: النموذج لا يصف الطيف هناك كاملًا (قمة ناقصة، أو شكل غير مناسب، أو خط أساسي غير ملائم).',
      f_bound: 'أحد معاملات القمة عند {0} cm⁻¹ بلغ حده المسموح: النتيجة غير موثوقة.',
      f_nopeaks: 'لم نجد قممًا أعلى من خمسة أضعاف الضجيج.',
      f_instrdom: 'عرض إحدى القمم الذاتي أقل من خمس عرض الجهاز: Γ<sub>L</sub> وτ هنا يعتمدان كثيرًا على قيمة عرض الجهاز المدخلة.',
      f_noinstr: 'لم يُدخل عرض الجهاز، فالعرض المقيس يشمل عرض الجهاز وτ حد أدنى. أدخل عرض الجهاز (من قمة مرجعية ضيقة أو من مواصفاته) لتحصل على العرض الذاتي.',
      f_noLD: 'لا تُحسب L<sub>D</sub>: تصلح المعادلة لليزر بين 457 و647 nm وعرض G لا يزيد على 30 cm⁻¹.',
      f_stresscal: 'عايرت المحور بقمة السيليكون نفسها، فانزياحها عن 520.7 صفر بالتعريف ولا معنى للإجهاد المحسوب منها. عايِر بمصباح طيفي أو بمرجع منفصل.',
      foot: 'أدوات الباحثين، معامل الفيزياء.'
    },
    en: {
      title: 'Raman Spectrum Analyzer',
      lead: 'Upload one or more Raman spectra as they come from the instrument. The tool removes the baseline, finds and fits the bands, and gives for each band its position, width and area with standard errors, and the phonon lifetime from its width. With several samples it measures the shift of every band from a reference sample and whether it is significant, the stress, and the modes that appear or vanish; with a temperature series it computes dω/dT and dΓ/dT and fits the anharmonic decay model. Everything runs in your browser; no file is uploaded.',
      h_in: '1. Spectra', drop_b: 'Drop spectrum files here or click to choose',
      drop_s: 'Text or CSV: a Raman-shift (cm⁻¹) or absolute-wavelength (nm) column and one or more intensity columns. Delimiter, decimal comma and Arabic digits are detected; negative (anti-Stokes) shifts are accepted.',
      demo1: 'Example: silicon at six temperatures', demo2: 'Example: MoS₂ with different layer numbers', demo3: 'Example: microcrystalline silicon and a reference', clear: 'Clear all',
      demo_note: 'Computer-generated illustrative data, not a measurement.',
      readok: '{0}: {1} points, {2} spectra', readerr: 'Could not read {0}: {1}',
      e_nodata: 'no two numeric columns found', e_fewpoints: 'too few points (under 30)', e_laser: 'axis in nm: choose the laser wavelength to convert it to Raman shift',
      e_nostokes: 'not enough points above the lowest analysed shift',
      h_opts: '2. Settings', o_preset: 'Material (to name the modes)', m_generic: 'Generic (no names)', m_si: 'Silicon Si', m_ge: 'Germanium Ge', m_gan: 'GaN (wurtzite)', m_diamond: 'Diamond', m_graphene: 'Graphene',
      o_shape: 'Band shape', o_auto: 'Automatic', sh_L: 'Lorentzian', sh_V: 'Voigt', sh_G: 'Gaussian', sh_B: 'Fano (BWF)',
      o_instr: 'Instrument FWHM (cm⁻¹)', o_skew: 'Instrument line skew δ', sk_off: 'None (symmetric line)', sk_ref: 'Estimate from the reference sample', sk_each: 'Estimate from each spectrum', sk_man: 'Manual value', o_skew_v: 'δ (cm⁻¹)',
      m_skew: 'Instrument line skew δ', m_skew_sub: 'From the line at {0} cm⁻¹ (FWHM {1}) in {2}. The half width on the low-wavenumber side exceeds the high side by δ; the position shown is the line maximum.', m_skew_sys: ' The error of δ adds about ±{0} cm⁻¹ to absolute positions; it is common to all samples, so it does not enter the shift comparison.', m_skew_man: 'Entered manually. The half width on the low-wavenumber side exceeds the high side by δ; the position shown is the line maximum.',
      w_skew0: 'No significant instrument line skew was found (δ = {0} cm⁻¹ in {1}), so the symmetric shape was used.', w_skewnone: 'No clear narrow line in {0} to estimate the instrument skew, so the symmetric shape was used.', w_skewedge: 'The estimated line skew is large (near the search limit); check that the reference line is single, without a shoulder.', w_skewhint: 'If the narrow bands look asymmetric (a longer tail on one side) or one band splits into two touching bands, the cause is usually the instrument line shape: choose “Instrument line skew” and estimate it from a narrow reference line (Si wafer or diamond) recorded with the same settings.', o_laser: 'Laser wavelength', o_laser_none: 'Not set', o_other: 'Other value', o_laser_nm: 'Laser (nm)',
      o_wmin: 'Lowest shift analysed (cm⁻¹)', o_baseL: 'Baseline length (cm⁻¹)', o_si: 'Measured Si peak for calibration (cm⁻¹)',
      o_K: 'Stress coefficient K (MPa per cm⁻¹)', o_w0: 'Unstrained position ω₀ (cm⁻¹)', o_cal: 'Calibration error between measurements (cm⁻¹)',
      o_asn: 'Detector (for the anti-Stokes ratio)', o_asn3: 'Photon counting CCD (n = 3)', o_asn4: 'Energy (n = 4)', o_y: 'Factor y for the crystalline fraction', o_fano: 'Fano shape for the main band (doped material)', o_base: 'Subtract baseline (arPLS)',
      busy: 'Analysing…', done: '{0} spectra analysed in {1} s.',
      h_samples: '3. Samples', th_act: 'Shown', th_ref: 'Reference', th_name: 'Sample', th_T: 'T (K)', th_x: 'Axis', th_n: 'Points', th_range: 'Range (cm⁻¹)', th_main: 'Strongest band (cm⁻¹)', th_state: 'Status',
      x_cm: 'shift cm⁻¹', x_nm: 'wavelength nm', st_ok: 'done', st_warn: '{0} warnings', del: 'Remove',
      h_plot: '4. Spectrum and fit', o_view: 'View', v_fit: 'Baseline removed: fit and residuals', v_raw: 'Raw spectrum and baseline', o_from: 'From (cm⁻¹)', o_to: 'To (cm⁻¹)',
      lg_data: 'data', lg_fit: 'total fit', lg_base: 'baseline',
      png: 'Download plot PNG', svgdl: 'Download SVG', csv1: 'Results CSV', csv2: 'Fit curves CSV', csv3: 'Shifts and temperature CSV', print: 'Print report',
      t_res: 'Sample results', t_cmp: 'Peak shifts', t_temp: 'Temperature dependence', t_warn: 'Warnings', t_method: 'Method and references',
      none: 'No results yet.',
      h_metrics: 'Derived quantities', h_bands: 'Fitted bands', h_ratio: 'Intensity ratio of two bands', h_edit: 'Edit the bands', h_quality: 'Fit quality',
      c_band: 'Band', c_shape: 'Shape', c_pos: 'Position ω (cm⁻¹)', c_h: 'Height', c_w: 'FWHM (cm⁻¹)', c_gl: 'Γ<sub>L</sub> (cm⁻¹)', c_a: 'Area', c_tau: 'τ (ps)', c_q: 'q = 1/Q',
      n_tau: 'Phonon lifetime τ = 1/(2πcΓ<sub>L</sub>) = 5.309/Γ<sub>L</sub> ps. For a Voigt band Γ<sub>L</sub> is the intrinsic width with the instrument width separated. For a Lorentzian without an instrument width the width includes the instrument, so τ is a lower bound (≥). τ is not given for a Gaussian band, whose width is inhomogeneous, and is approximate (≈) for a Fano band.',
      n_added: '* Band found in the residuals and kept because it lowered the BIC by more than 10.',
      n_manual: 'The bands of this sample are set by hand.', b_auto: 'Back to automatic detection', b_add: 'Add band', e_pos: 'Position (cm⁻¹)', e_shape: 'Shape',
      r_a: 'Numerator', r_b: 'Denominator', r_kind: 'By', r_h: 'height', r_ar: 'area', r_note: 'When both bands are in the same fit group, their covariance enters the error.',
      n_stressT: 'Stress is not computed for this sample: its temperature entered is far from room temperature, so the shift includes the thermal shift.', cmp_dT: 'The two samples are at different temperatures, so the shift includes the thermal shift and no stress is derived from it.',
      m_stress: 'Stress from the shift σ = K(ω − ω₀)', m_stress_sub: 'ω = {0}, ω₀ = {1}, K = {2} MPa/cm⁻¹. Negative is compressive, positive tensile (uniaxial stress). This assumes stress alone causes the shift; in nanocrystals and alloys phonon confinement and composition also contribute.',
      m_xc: 'Crystalline fraction X<sub>c</sub>', m_xc_sub: 'X<sub>c</sub> = (A<sub>520</sub> + A<sub>510</sub>)/(A<sub>520</sub> + A<sub>510</sub> + y A<sub>480</sub>), y = {0}',
      m_mos2: 'ω(A<sub>1g</sub>) − ω(E¹<sub>2g</sub>)', m_mos2_l: 'Consistent with: {0}', L1: 'one layer', L2: 'two layers', L3: 'three layers', 'L4+': 'four layers or more',
      m_mos2r: 'A(A<sub>1g</sub>)/A(E¹<sub>2g</sub>) by area',
      m_idig: 'I<sub>D</sub>/I<sub>G</sub> by height', m_ld: 'Inter-defect distance L<sub>D</sub>', m_w2d: '2D width', sys: 'from the equation coefficient',
      m_ast: 'Temperature from anti-Stokes at {0} cm⁻¹', m_ast_sub: 'I<sub>AS</sub>/I<sub>S</sub> = {0}, n = {1}', m_ast_weak: 'The anti-Stokes band at {0} cm⁻¹ is weaker than three times its error.', m_ast_bad: 'The anti-Stokes ratio at {0} cm⁻¹ gives no positive temperature: check the laser wavelength and the instrument response.',
      q_group: 'Group {0}–{1} cm⁻¹', q_s: 'Residual SD / estimated noise', q_iter: 'Iterations', q_L: 'Baseline length', q_auto: 'automatic: four times the widest band, at least 500',
      cmp_need: 'Upload two or more samples and choose the reference in the “Reference” column of the samples table.',
      cmp_note: 'Δω = ω(sample) − ω(reference). The error combines both position errors and the calibration error entered, in quadrature; a shift is significant when it exceeds three times that. The σ column assumes stress alone causes the shift. ΔΓ uses the intrinsic width Γ<sub>L</sub> for Voigt bands and the FWHM otherwise.',
      c_ref: 'Reference ω', c_smp: 'Sample ω', c_dw: 'Δω (cm⁻¹)', c_sig: 'Verdict', c_dg: 'ΔΓ (cm⁻¹)', c_ar: 'Area ratio', c_st: 'σ (MPa)',
      sig_y: 'significant shift', sig_n: 'within error', cmp_new: 'New modes in the sample (no match in the reference); they may be defect-activated modes or another phase:', cmp_lost: 'Modes of the reference absent from the sample:', cmp_vs: '{0} vs {1}',
      tmp_need: 'Enter the temperature (K) of at least three samples in the T column of the samples table.',
      tmp_note: 'Each band is followed from the coldest spectrum to the hottest. A straight line gives dω/dT and dΓ/dT; with five points over at least 100 K the two-phonon decay model is fitted:<div class="eq">ω(T) = ω₀ + C[1 + 2/(eˣ − 1)],   Γ(T) = Γ₀ + A[1 + 2/(eˣ − 1)],   x = hcω₀/2kT</div>',
      c_n: 'Points', c_dwdt: 'dω/dT (cm⁻¹/K)', c_dgdt: 'dΓ/dT (cm⁻¹/K)', c_w0: 'ω₀ (cm⁻¹)', c_C: 'C (cm⁻¹)', c_G0: 'Γ₀ (cm⁻¹)', c_A: 'A (cm⁻¹)', tmp_pick: 'Band plotted', tmp_lin: 'linear', tmp_an: 'anharmonic',
      w_none: 'No warnings for this sample.',
      w_converted: 'The axis was converted from absolute wavelength to Raman shift: Δν̃ = 10⁷/λ₀ − 10⁷/λ.',
      w_antistokes: 'Most points have a negative shift: check the laser wavelength, or that the file contains the Stokes side.',
      w_bigoffset: 'The silicon correction is large ({0} cm⁻¹): check the value entered.',
      w_saturated: 'A flat top at the maximum: the detector seems saturated, so heights and widths are unreliable.',
      w_spike: 'Isolated sharp points (probably cosmic rays) at {0} cm⁻¹ were not treated as bands.',
      f_misfit: 'Residuals in {0}–{1} cm⁻¹ exceed the noise by a factor {2}: the model does not fully describe the spectrum there (a missing band, an unsuitable shape, or an unsuitable baseline).',
      f_bound: 'A parameter of the band at {0} cm⁻¹ reached its allowed limit: the result is unreliable.',
      f_nopeaks: 'No band above five times the noise was found.',
      f_instrdom: 'The intrinsic width of a band is under a fifth of the instrument width: Γ<sub>L</sub> and τ then depend strongly on the instrument width entered.',
      f_noinstr: 'No instrument width was entered, so the measured width includes the instrument and τ is a lower bound. Enter the instrument width (from a narrow reference line or its specification) to get the intrinsic width.',
      f_noLD: 'L<sub>D</sub> is not computed: the equation holds for lasers between 457 and 647 nm and a G width up to 30 cm⁻¹.',
      f_stresscal: 'The axis was calibrated with this same silicon band, so its shift from 520.7 is zero by definition and the stress computed from it is meaningless. Calibrate with a spectral lamp or a separate reference.',
      foot: 'Research tools, Physics Labs.'
    }
  };
  function t(k) { var s = (TX[LANG][k] != null ? TX[LANG][k] : k), a = arguments; return String(s).replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { v = String(v == null ? '' : v).trim(); if (v === '') return NaN; v = R.normDigits(v).replace(/[٫,]/g, '.').replace(/\s+/g, '').replace(/[−–]/g, '-'); return /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(v) ? +v : NaN; }
  function f(v, d) { return v == null || !isFinite(v) ? '—' : (+v).toFixed(d); }
  function dec(se) { return isFinite(se) && se > 0 ? Math.max(0, Math.min(6, 1 - Math.floor(Math.log10(se)))) : 3; }
  function pm(v, se, d) { if (v == null || !isFinite(v)) return '—'; if (d == null) d = dec(se); return '<span class="n">' + (+v).toFixed(d) + (isFinite(se) ? ' <span class="pm">± ' + (+se).toFixed(d) + '</span>' : '') + '</span>'; }
  function g3(v) { return isFinite(v) ? String(+(+v).toPrecision(4)) : '—'; }
  function L2(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  function bandName(b) { return b.name ? b.name : f(b.pos, 0); }
  function bH(b) { return L2(esc(bandName(b)) + (b.added ? '*' : '')); }
  function shName(ty) { return t('sh_' + ty); }

  // ------------------------------------------------------------------ state
  var samples = [], activeId = null, refId = null, uid = 0, demoOn = 0, tmpPick = 0;
  function addSample(name, x, y, xUnit, src, T) {
    var s = { id: ++uid, name: name, x: x, y: y, xUnit: xUnit, src: src || '', T: T != null ? T : NaN, peaks: null };
    samples.push(s); if (activeId == null) activeId = s.id; if (refId == null) refId = s.id; return s;
  }
  function byId(id) { for (var i = 0; i < samples.length; i++) if (samples[i].id === id) return samples[i]; return null; }
  function active() { return byId(activeId) || samples[0] || null; }

  // ------------------------------------------------------------------ files
  function errText(m) { return TX[LANG]['e_' + m] ? t('e_' + m) : esc(m); }
  function resetAll() { samples = []; activeId = null; refId = null; demoOn = 0; $('demonote').hidden = true; }
  function readFiles(list) {
    var files = Array.prototype.slice.call(list), pending = files.length, out = [];
    if (!pending) return;
    files.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    if (demoOn) resetAll();
    files.forEach(function (file, idx) {
      var r = new FileReader();
      r.onload = r.onerror = function () {
        var base = file.name.replace(/\.[^.]+$/, '');
        try { out[idx] = { file: file, base: base, p: R.parse(String(r.result || ''), base) }; }
        catch (e) { out[idx] = { file: file, err: e.message }; }
        if (--pending) return;
        var log = [];
        out.forEach(function (o) {
          if (o.err) { log.push('<span class="demo-note">' + t('readerr', esc(o.file.name), errText(o.err)) + '</span>'); return; }
          o.p.series.forEach(function (sr) {
            var nm = o.p.series.length > 1 ? sr.label : o.base, mT = /(\d+(?:\.\d+)?)\s*K\b/i.exec(nm);
            addSample(nm, o.p.x, sr.y, o.p.guess.xUnit, o.file.name, mT ? +mT[1] : NaN);
          });
          log.push(t('readok', esc(o.file.name), o.p.x.length, o.p.series.length));
        });
        $('readlog').innerHTML = log.join('<br>'); update();
      };
      r.readAsText(file);
    });
  }

  // ------------------------------------------------------------------ demos (generated, labelled "not a measurement")
  function setOpts(v) { for (var k in v) { var e = $(k); if (e.type === 'checkbox') e.checked = !!v[k]; else e.value = v[k]; } syncBoxes(); }
  function demo(k) {
    resetAll(); demoOn = k; $('demonote').hidden = false; $('readlog').innerHTML = '';
    var defaults = { o_skew: 'off', o_skew_v: '', o_shape: 'auto', o_laser: '532', o_laser_other: '', o_wmin: '', o_baseL: '', o_si: '', o_K: '', o_w0: '', o_cal: '', o_asn: '3', o_y: '', o_fano: false, o_base: true };
    if (k === 1) {
      // illustrative three-phonon model ω(T) = 528 − 3u(T), Γ_L(T) = 0.8 + 1.3u(T); anti-Stokes from the Bose factor
      setOpts(Object.assign(defaults, { o_preset: 'si', o_instr: '2' }));
      var nuL = 1e7 / 532;
      [100, 200, 300, 400, 500, 600].forEach(function (T, i) {
        var u = R.bose2(528, T), w = 528 - 3 * u, g = 0.8 + 1.3 * u, ras = Math.pow((nuL + w) / (nuL - w), 3) * Math.exp(-R.HCK * w / T);
        var s = R.synth({ from: -650, to: 1050, step: 0.8, seed: 31 + i, noise: 4, background: { a0: 120, a1: 50, exp: [180, 350] },
          bands: [{ type: 'V', pos: w, I: 2e4, fwhm: g, gw: 2 }, { type: 'V', pos: -w, I: 2e4 * ras, fwhm: g, gw: 2 }, { type: 'G', pos: 965 - 0.01 * T, I: 25, fwhm: 55 }] });
        addSample('Si ' + T + ' K', s.x, s.y, 'cm-1', 'demo', T);
      });
    } else if (k === 2) {
      setOpts(Object.assign(defaults, { o_preset: 'mos2', o_instr: '2.5', o_wmin: '300' }));
      [[385.0, 403.8, 1, 0.9], [384.0, 405.7, 2, 1.5], [382.9, 408.2, 'bulk', 2.6]].forEach(function (q, i) {
        var s = R.synth({ from: 150, to: 650, step: 0.5, seed: 41 + i, noise: 3, background: { a0: 60, a1: 25 },
          bands: [{ type: 'V', pos: q[0], I: 3000 * q[3], fwhm: 2.2, gw: 2.5 }, { type: 'V', pos: q[1], I: 3600 * q[3], fwhm: 4.5, gw: 2.5 }, { type: 'V', pos: 520.7, I: 6000 / q[3], fwhm: 3, gw: 2.5 }] });
        addSample(q[2] === 'bulk' ? 'MoS₂ bulk' : 'MoS₂ ' + q[2] + 'L', s.x, s.y, 'cm-1', 'demo');
      });
    } else {
      setOpts(Object.assign(defaults, { o_preset: 'si', o_instr: '2' }));
      var c = R.synth({ from: 150, to: 1100, step: 0.8, seed: 51, noise: 4, background: { a0: 90, a1: 40 },
        bands: [{ type: 'V', pos: 520.7, I: 3e4, fwhm: 3, gw: 2 }, { type: 'L', pos: 302, I: 60, fwhm: 15 }, { type: 'G', pos: 965, I: 40, fwhm: 55 }] });
      addSample(LANG === 'ar' ? 'سيليكون بلوري (مرجع)' : 'crystalline Si (reference)', c.x, c.y, 'cm-1', 'demo');
      var m = R.synth({ from: 150, to: 1100, step: 0.8, seed: 52, noise: 5, background: { a0: 300, a1: 160, a2: -60 },
        bands: [{ type: 'G', pos: 480, I: 320, fwhm: 65 }, { type: 'V', pos: 510.5, I: 2400, fwhm: 12, gw: 2 }, { type: 'V', pos: 518.2, I: 6500, fwhm: 4.5, gw: 2 }, { type: 'G', pos: 960, I: 30, fwhm: 80 }] });
      addSample(LANG === 'ar' ? 'غشاء سيليكون دقيق التبلور' : 'microcrystalline Si film', m.x, m.y, 'cm-1', 'demo');
    }
    update();
  }

  // ------------------------------------------------------------------ analysis
  function laser() { var v = $('o_laser').value; return v === 'other' ? num($('o_laser_other').value) : num(v); }
  function opts() {
    var sh = $('o_shape').value, K = num($('o_K').value), w0 = num($('o_w0').value), L = num($('o_baseL').value), wm = num($('o_wmin').value), y = num($('o_y').value);
    return { preset: $('o_preset').value, shape: sh, instr: num($('o_instr').value) > 0 ? num($('o_instr').value) : 0, baseline: $('o_base').checked,
             baseL: L >= 50 ? L : null, wmin: isFinite(wm) ? wm : 60, fano: $('o_fano').checked && !$('fanobox').hidden,
             strainK: isFinite(K) ? K : null, strainRef: isFinite(w0) ? w0 : null, siY: y > 0 ? y : null, asExp: +$('o_asn').value };
  }
  // instrument skew: 'each' estimates it in every spectrum; 'ref' estimates it once from the reference sample and applies it to all
  var skewInfo = null;
  function skewOf(mode) { var v = num($('o_skew_v').value); return mode === 'each' ? 'auto' : mode === 'man' ? (isFinite(v) ? v : 0) : mode === 'ref' && skewInfo && skewInfo.est && skewInfo.est.use ? skewInfo.est.d : 0; }
  function skewSys(o, mode) { var e = mode === 'ref' && skewInfo && skewInfo.est && skewInfo.est.use ? skewInfo.est : null; if (e) { o.skewSe = e.se; o.skewK = e.k; } return o; }
  function analyseOne(s, o, las, si) {
    try {
      s.sp = R.prepare(s.x, s.y, { xUnit: s.xUnit, laser: las, siMeasured: isFinite(si) ? si : null });
      var oo = Object.assign({}, o);
      if (s.peaks) { oo.peaks = s.peaks; oo.addBands = false; }
      s.res = R.analyse(s.sp, oo); s.err = null;
    } catch (e) { s.res = null; s.err = e.message; }
  }
  var timer = null;
  function analyseAll(done) {
    $('status').textContent = t('busy');
    clearTimeout(timer);
    timer = setTimeout(function () {
      var t0 = Date.now(), o = opts(), las = laser(), si = num($('o_si').value), mode = $('o_skew').value, rs = null;
      skewInfo = null;
      if (mode === 'ref') {
        samples.forEach(function (s) { if (s.id === refId) rs = s; });
        if (rs) { analyseOne(rs, Object.assign({}, o, { skew: 'auto' }), las, si); skewInfo = { name: rs.name, est: rs.res ? rs.res.skewEst : null }; }
      }
      o.skew = skewOf(mode); skewSys(o, mode);
      samples.forEach(function (s) { if (s !== rs) analyseOne(s, o, las, si); });
      $('status').textContent = samples.length ? t('done', samples.length, ((Date.now() - t0) / 1000).toFixed(1)) : '';
      done();
    }, 30);
  }
  function reanalyseActive() { var s = active(); if (!s) return; var mode = $('o_skew').value; if (mode === 'ref' && s.id === refId) { update(); return; } analyseOne(s, skewSys(Object.assign(opts(), { skew: skewOf(mode) }), mode), laser(), num($('o_si').value)); renderSamples(); light(); }
  function nWarn(s) { return s.res ? s.res.flags.length + s.res.warnings.length : 0; }
  function strongest(r) { var b = null; (r ? r.bands : []).forEach(function (q) { if (!b || q.height > b.height) b = q; }); return b; }

  // ------------------------------------------------------------------ samples table
  function renderSamples() {
    var h = '<thead><tr><th>' + t('th_act') + '</th><th>' + t('th_ref') + '</th><th>' + t('th_name') + '</th><th>' + t('th_T') + '</th><th>' + t('th_x') + '</th><th class="n">' + t('th_n') + '</th><th class="n">' + t('th_range') + '</th><th class="n">' + t('th_main') + '</th><th>' + t('th_state') + '</th><th></th></tr></thead><tbody>';
    samples.forEach(function (s) {
      var on = s.id === activeId, mb = strongest(s.res);
      h += '<tr data-id="' + s.id + '"' + (on ? ' class="active"' : '') + '><td class="act"><input type="radio" name="act" aria-label="' + t('th_act') + ': ' + esc(s.name) + '"' + (on ? ' checked' : '') + '></td>'
        + '<td class="act"><input type="radio" name="ref" aria-label="' + t('th_ref') + ': ' + esc(s.name) + '"' + (s.id === refId ? ' checked' : '') + '></td><td>' + esc(s.name) + '</td>'
        + '<td><input type="text" class="tk" dir="ltr" inputmode="decimal" autocomplete="off" size="5" aria-label="' + t('th_T') + ': ' + esc(s.name) + '" value="' + (isFinite(s.T) ? s.T : '') + '"></td>'
        + '<td><select class="xu" aria-label="' + t('th_x') + '"><option value="cm-1"' + (s.xUnit === 'cm-1' ? ' selected' : '') + '>' + t('x_cm') + '</option><option value="nm"' + (s.xUnit === 'nm' ? ' selected' : '') + '>' + t('x_nm') + '</option></select></td>'
        + '<td class="n">' + s.x.length + '</td><td class="n">' + (s.sp ? f(s.sp.range[0], 0) + '–' + f(s.sp.range[1], 0) : '—') + '</td>'
        + '<td class="n">' + (mb ? pm(mb.pos, mb.sePos) : '—') + '</td>'
        + '<td>' + (s.err ? '<span class="demo-note">' + errText(s.err) + '</span>' : (nWarn(s) ? t('st_warn', nWarn(s)) : t('st_ok'))) + '</td>'
        + '<td><button type="button" class="x" aria-label="' + t('del') + '" title="' + t('del') + '">×</button></td></tr>';
    });
    $('samples').innerHTML = h + '</tbody>';
  }
  $('samples').addEventListener('change', function (e) {
    var tr = e.target.closest('tr[data-id]'); if (!tr) return;
    var s = byId(+tr.dataset.id); if (!s) return;
    if (e.target.name === 'act') { activeId = s.id; renderSamples(); light(); }
    else if (e.target.name === 'ref') { refId = s.id; renderCmp(); postH(); }
    else if (e.target.classList.contains('tk')) { s.T = num(e.target.value); renderTemp(); postH(); }
    else if (e.target.classList.contains('xu')) { s.xUnit = e.target.value; update(); }
  });
  $('samples').addEventListener('click', function (e) {
    var b = e.target.closest('button.x'); if (!b) return;
    var id = +b.closest('tr').dataset.id; samples = samples.filter(function (q) { return q.id !== id; });
    if (activeId === id) activeId = samples.length ? samples[0].id : null;
    if (refId === id) refId = samples.length ? samples[0].id : null;
    if (!samples.length) resetAll();
    update();
  });

  // ------------------------------------------------------------------ plot
  var NS = 'http://www.w3.org/2000/svg', MONO = 'JetBrains Mono, monospace';
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function nice(lo, hi, n) {
    var span = hi - lo; if (!(span > 0)) { span = Math.abs(hi) || 1; lo -= span / 2; hi += span / 2; span = hi - lo; }
    var raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).filter(function (v) { return v >= raw; })[0];
    var out = []; for (var v = Math.ceil(lo / st) * st; v <= hi + 1e-9 * span; v += st) out.push(+v.toFixed(10));
    return out;
  }
  var BSTYLE = [['#4A73A6', '6 4'], ['#6CBADD', ''], ['#232762', '2 3'], ['#4A73A6', ''], ['#6CBADD', '6 3'], ['#232762', '']];
  function bstyle(i) { return BSTYLE[i % BSTYLE.length]; }
  var plotData = null;
  function drawPlot() {
    var svg = $('plot'), box = $('plotbox'), s = active(), legend = $('legend');
    var W = Math.max(280, Math.round(box.clientWidth - 16)), narrow = W < 520, fs = narrow ? 11 : 12;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    legend.innerHTML = ''; plotData = null;
    if (!s || !s.res) { svg.setAttribute('viewBox', '0 0 ' + W + ' 120'); svg.setAttribute('height', 120); var tx = el('text', { x: W / 2, y: 64, 'text-anchor': 'middle', fill: '#4B5B6E', 'font-size': 14 }, svg); tx.textContent = s && s.err ? errText(s.err) : t('none'); return; }
    var r = s.res, sp = s.sp, view = $('o_view').value, raw = view === 'raw';
    var X = raw ? sp.w : r.x, x0 = X[0], x1 = X[X.length - 1], a = num($('o_from').value), b = num($('o_to').value);
    if (isFinite(a) && a < x1) x0 = Math.max(a, x0); if (isFinite(b) && b > x0) x1 = Math.min(b, x1);
    var showRes = !raw, PH = narrow ? 260 : 340, RH = showRes ? (narrow ? 70 : 90) : 0, gap = showRes ? 14 : 0;
    var L = narrow ? 50 : 62, Rr = narrow ? 10 : 18, T = 14, B = narrow ? 42 : 48, H = T + PH + gap + RH + B;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('height', H);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff' }, svg);
    var series = [], ys = [], idx = [], i;
    var ri = []; for (i = 0; i < r.x.length; i++) if (r.x[i] >= x0 && r.x[i] <= x1) ri.push(i);
    var cx = ri.map(function (i) { return r.x[i]; }), cv = null;
    if (!raw) {
      cv = R.curve(r, cx);
      series.push({ x: cx, y: ri.map(function (i) { return r.yb[i]; }), c: '#9FBFE0', w: 1.2, name: t('lg_data') });
      ri.forEach(function (i) { ys.push(r.yb[i]); });
      cv.total.forEach(function (v) { if (isFinite(v)) ys.push(v); });
    } else {
      for (i = 0; i < sp.w.length; i++) if (sp.w[i] >= x0 && sp.w[i] <= x1) idx.push(i);
      series.push({ x: idx.map(function (i) { return sp.w[i]; }), y: idx.map(function (i) { return sp.y[i]; }), c: '#4A73A6', w: 1.3, name: t('lg_data') });
      series.push({ x: cx, y: ri.map(function (i) { return r.base[i]; }), c: '#05264B', w: 1.8, dash: '6 4', name: t('lg_base') });
      idx.forEach(function (i) { ys.push(sp.y[i]); }); ri.forEach(function (i) { ys.push(r.base[i]); });
    }
    if (!ys.length) ys = [0, 1];
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pad = (y1 - y0) * 0.06 || 1;
    y0 -= pad; y1 += pad * 2.4;
    function Xs(v) { return L + (v - x0) / (x1 - x0) * (W - L - Rr); }
    function Ys(v) { return T + PH - (v - y0) / (y1 - y0) * PH; }
    nice(y0, y1, narrow ? 4 : 6).forEach(function (v) { el('line', { x1: L, x2: W - Rr, y1: Ys(v), y2: Ys(v), stroke: '#EEF3F8' }, svg); var tt = el('text', { x: L - 6, y: Ys(v) + 4, 'text-anchor': 'end', fill: '#4B5B6E', 'font-size': fs, 'font-family': MONO }, svg); tt.textContent = +v.toPrecision(5); });
    var yb = T + PH + gap + RH;
    nice(x0, x1, narrow ? 4 : 8).forEach(function (v) { el('line', { x1: Xs(v), x2: Xs(v), y1: yb, y2: yb + 5, stroke: '#4A73A6' }, svg); var tt = el('text', { x: Xs(v), y: yb + 18, 'text-anchor': 'middle', fill: '#4B5B6E', 'font-size': fs, 'font-family': MONO }, svg); tt.textContent = +v.toPrecision(6); });
    if (y0 < 0 && y1 > 0) el('line', { x1: L, x2: W - Rr, y1: Ys(0), y2: Ys(0), stroke: '#B9CADC' }, svg);
    el('line', { x1: L, x2: W - Rr, y1: T + PH, y2: T + PH, stroke: '#4A73A6' }, svg); el('line', { x1: L, x2: L, y1: T, y2: T + PH, stroke: '#4A73A6' }, svg);
    var xl = el('text', { x: (L + W - Rr) / 2, y: H - 8, 'text-anchor': 'middle', fill: '#05264B', 'font-size': fs, 'font-family': MONO }, svg); xl.textContent = 'Raman shift (cm⁻¹)';
    var yl = el('text', { x: 12, y: T + PH / 2, 'text-anchor': 'middle', fill: '#05264B', 'font-size': fs, 'font-family': MONO, transform: 'rotate(-90 12 ' + (T + PH / 2) + ')' }, svg); yl.textContent = raw ? 'I (counts)' : 'I − baseline';
    var clip = el('clipPath', { id: 'pc' }, el('defs', {}, svg)); el('rect', { x: L, y: T, width: W - L - Rr, height: PH }, clip);
    var g = el('g', { 'clip-path': 'url(#pc)' }, svg);
    function path(xa, ya, attrs) { var d = '', pen = false; xa.forEach(function (x, j) { if (isFinite(ya[j])) { d += (pen ? 'L' : 'M') + Xs(x).toFixed(1) + ' ' + Ys(ya[j]).toFixed(1); pen = true; } else pen = false; }); attrs.d = d; attrs.fill = 'none'; attrs['stroke-linejoin'] = 'round'; return el('path', attrs, g); }
    series.forEach(function (q) { path(q.x, q.y, { stroke: q.c, 'stroke-width': q.w, 'stroke-dasharray': q.dash || '' }); });
    if (cv) {
      r.bands.forEach(function (bd, k) {
        var gr = r.groups[bd.g], ya = cx.map(function (x, j) { return x >= gr.r.x0 - 1e-9 && x <= gr.r.x1 + 1e-9 ? cv.bands[k][j] : NaN; });
        var st = bstyle(k); path(cx, ya, { stroke: st[0], 'stroke-width': 1.4, 'stroke-dasharray': st[1] });
      });
      path(cx, cv.total, { stroke: '#05264B', 'stroke-width': 2 });
      // band labels above their maxima
      var lab = [];
      r.bands.forEach(function (bd, k) {
        var xt = isFinite(bd.top) ? bd.top : bd.pos; if (xt < x0 || xt > x1) return;
        var j = 0, best = Infinity; cx.forEach(function (x, q) { var d = Math.abs(x - xt); if (d < best) { best = d; j = q; } });
        var yv = isFinite(cv.total[j]) ? cv.total[j] : cv.bands[k][j];
        lab.push({ x: Xs(xt), y: Ys(yv) - 9, t: bandName(bd) + (bd.added ? '*' : '') });
      });
      lab.sort(function (p, q) { return p.x - q.x; });
      lab.forEach(function (q, j) { if (j && Math.abs(q.x - lab[j - 1].x) < 8 * q.t.length && Math.abs(q.y - lab[j - 1].y) < 14) q.y = lab[j - 1].y - 14; var tt = el('text', { x: Math.min(Math.max(q.x, L + 4 * q.t.length), W - Rr - 4 * q.t.length), y: Math.max(T + 12, q.y), 'text-anchor': 'middle', fill: '#05264B', 'font-size': fs, 'font-family': MONO, stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' }, svg); tt.textContent = q.t; });
      // residual strip
      var ry0 = T + PH + gap, rx = [], rv = [];
      cx.forEach(function (x, j) { if (isFinite(cv.total[j])) { rx.push(x); rv.push(r.yb[ri[j]] - cv.total[j]); } });
      var amax = Math.max.apply(null, rv.map(Math.abs).concat([1e-12]));
      el('line', { x1: L, x2: W - Rr, y1: ry0 + RH / 2, y2: ry0 + RH / 2, stroke: '#B9CADC' }, svg);
      el('line', { x1: L, x2: L, y1: ry0, y2: ry0 + RH, stroke: '#4A73A6' }, svg);
      el('line', { x1: L, x2: W - Rr, y1: ry0 + RH, y2: ry0 + RH, stroke: '#4A73A6' }, svg);
      var tl = el('text', { x: L - 6, y: ry0 + 10, 'text-anchor': 'end', fill: '#4B5B6E', 'font-size': fs - 1, 'font-family': MONO }, svg); tl.textContent = '+' + (+amax.toPrecision(2));
      var d = '', prev = null;
      rx.forEach(function (x, k) { var gapX = prev != null && x - prev > 3 * r.step; d += (d && !gapX ? 'L' : 'M') + Xs(x).toFixed(1) + ' ' + (ry0 + RH / 2 - rv[k] / amax * (RH / 2 - 4)).toFixed(1); prev = x; });
      el('path', { d: d, fill: 'none', stroke: '#4B5B6E', 'stroke-width': 1 }, svg);
      var rl = el('text', { x: L + 6, y: ry0 + 12, 'text-anchor': 'start', fill: '#4B5B6E', 'font-size': fs - 1, 'font-family': MONO, stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' }, svg); rl.textContent = 'residuals';
    }
    el('line', { id: 'cross', x1: 0, x2: 0, y1: T, y2: T + PH, stroke: '#4A73A6', 'stroke-dasharray': '3 3', visibility: 'hidden' }, svg);
    plotData = { x0: x0, x1: x1, L: L, R: Rr, W: W, s: s, raw: raw };
    svg.setAttribute('aria-label', s.name + ': Raman shift (cm⁻¹)');
    var items = series.map(function (q) { return [esc(q.name), q.c, q.dash || '', q.w]; });
    if (cv) { items.push([esc(t('lg_fit')), '#05264B', '', 2]); r.bands.forEach(function (bd, k) { var st = bstyle(k); items.push([bH(bd) + ' (' + shName(bd.type) + ')', st[0], st[1], 1.4]); }); }
    legend.innerHTML = items.map(function (it) { return '<span><svg width="28" height="8" aria-hidden="true"><line x1="0" x2="28" y1="4" y2="4" stroke="' + it[1] + '" stroke-width="' + (it[3] + 0.4) + '" stroke-dasharray="' + it[2] + '"/></svg>' + it[0] + '</span>'; }).join('');
  }
  function hover(ev) {
    var tip = $('tip'), svg = $('plot'), c = svg.querySelector('#cross');
    if (!plotData) { tip.hidden = true; return; }
    var rc = svg.getBoundingClientRect(), sx = (ev.clientX - rc.left) / rc.width * plotData.W;
    if (sx < plotData.L || sx > plotData.W - plotData.R) { tip.hidden = true; if (c) c.setAttribute('visibility', 'hidden'); return; }
    var xv = plotData.x0 + (sx - plotData.L) / (plotData.W - plotData.L - plotData.R) * (plotData.x1 - plotData.x0), r = plotData.s.res, sp = plotData.s.sp;
    var X = plotData.raw ? sp.w : r.x, lo = 0, hi = X.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X[m] <= xv) lo = m; else hi = m; }
    var i = Math.abs(X[lo] - xv) < Math.abs(X[hi] - xv) ? lo : hi;
    tip.innerHTML = 'Δν̃ = ' + f(X[i], 1) + ' cm⁻¹<br>' + (plotData.raw ? 'I = ' + (+sp.y[i].toPrecision(5)) : 'I = ' + (+r.y[i].toPrecision(5)) + '<br>I − base = ' + (+r.yb[i].toPrecision(5)));
    tip.hidden = false;
    var bx = $('plotbox').getBoundingClientRect(), px = ev.clientX - bx.left, py = ev.clientY - bx.top;
    tip.style.left = Math.min(px + 12, bx.width - tip.offsetWidth - 4) + 'px'; tip.style.top = Math.max(4, py - tip.offsetHeight - 10) + 'px';
    if (c) { c.setAttribute('x1', sx); c.setAttribute('x2', sx); c.setAttribute('visibility', 'visible'); }
  }
  $('plot').addEventListener('mousemove', hover);
  $('plot').addEventListener('mouseleave', function () { $('tip').hidden = true; var c = $('plot').querySelector('#cross'); if (c) c.setAttribute('visibility', 'hidden'); });

  // ------------------------------------------------------------------ results of the shown sample
  function card(title, value, sub, src) { return '<div class="card"><h4>' + title + '</h4><div class="big">' + value + '</div>' + (sub ? '<div class="note">' + sub + '</div>' : '') + (src ? '<div class="src">' + src + '</div>' : '') + '</div>'; }
  function tauCell(b) {
    if (!isFinite(b.tau)) return '—';
    return (b.tauLower ? '≥ ' : b.tauApprox ? '≈ ' : '') + pm(b.tau, b.seTau);
  }
  function shapeSel(b, k) {
    return '<select class="shp" data-k="' + k + '" aria-label="' + t('c_shape') + ' ' + esc(bandName(b)) + '">' + ['L', 'V', 'G', 'B'].map(function (ty) { return '<option value="' + ty + '"' + (b.type === ty ? ' selected' : '') + '>' + shName(ty) + '</option>'; }).join('') + '</select>';
  }
  function renderRes() {
    var s = active(), box = $('p_res');
    if (!s || !s.res) { box.innerHTML = '<div class="empty">' + (s && s.err ? errText(s.err) : t('none')) + '</div>'; return; }
    var r = s.res, m = r.metrics, h = '', mc = '';
    var hotT = isFinite(s.T) && Math.abs(s.T - 295) > 10;
    if (m.stress && !hotT) mc += card(t('m_stress'), pm(m.stress.v, m.stress.se, Math.max(0, dec(m.stress.se))) + ' MPa', t('m_stress_sub', f(m.stress.pos, 2), f(m.stress.ref, 2), g3(m.stress.K)), r.preset === 'si' ? 'De Wolf 1996' : '');
    if (m.xc) mc += card(t('m_xc'), pm(100 * m.xc.v, 100 * m.xc.se) + ' %', t('m_xc_sub', g3(m.xc.y)), 'Bustarret et al. 1988');
    if (m.mos2) {
      mc += card(t('m_mos2'), pm(m.mos2.dw, m.mos2.se) + ' cm⁻¹', t('m_mos2_l', t('L' + m.mos2.layers)), 'Lee et al. 2010');
      if (m.mos2.ratioA && isFinite(m.mos2.ratioA.v)) mc += card(t('m_mos2r'), pm(m.mos2.ratioA.v, m.mos2.ratioA.se));
    }
    if (m.idig) mc += card(t('m_idig'), pm(m.idig.v, m.idig.se));
    if (m.LD) mc += card(t('m_ld'), pm(m.LD.v, m.LD.seStat) + ' nm', '± ' + f(m.LD.seSys, 1) + ' nm ' + t('sys'), 'Cançado et al. 2011');
    if (m.w2d) mc += card(t('m_w2d'), pm(m.w2d.v, m.w2d.se) + ' cm⁻¹');
    (m.asT || []).forEach(function (q) {
      if (q.weak) { mc += card(t('m_ast', f(q.pos, 1)), '—', t('m_ast_weak', f(q.pos, 1))); return; }
      if (q.bad) { mc += card(t('m_ast', f(q.pos, 1)), '—', t('m_ast_bad', f(q.pos, 1))); return; }
      mc += card(t('m_ast', f(q.pos, 1)), pm(q.T, q.seT, Math.max(0, dec(q.seT))) + ' K', t('m_ast_sub', pm(q.R, q.seR), q.n));
    });
    var kmode = $('o_skew').value, ke = r.skewEst || (kmode === 'ref' && skewInfo ? skewInfo.est : null), kn = r.skewEst ? s.name : (skewInfo ? skewInfo.name : s.name);
    if (r.skew) mc += card(t('m_skew'), (ke && ke.use ? pm(ke.d, ke.se) : f(r.skew, 2)) + ' cm⁻¹', (ke && ke.use ? t('m_skew_sub', f(ke.pos, 1), f(ke.fwhm, 1), esc(kn)) : t('m_skew_man')) + (!r.skewEst && ke && ke.use && isFinite(ke.se) ? t('m_skew_sys', f(Math.abs(ke.k * ke.se), 2)) : ''));
    if (mc) h += '<h3>' + t('h_metrics') + '</h3><div class="metric">' + mc + '</div>';
    if (m.stress && hotT) h += '<p class="note">' + t('n_stressT') + '</p>';
    // bands
    h += '<h3>' + t('h_bands') + '</h3><div class="tw"><table><thead><tr><th>' + t('c_band') + '</th><th>' + t('c_shape') + '</th><th class="n">' + t('c_pos') + '</th><th class="n">' + t('c_h') + '</th><th class="n">' + t('c_w') + '</th><th class="n">' + t('c_gl') + '</th><th class="n">' + t('c_a') + '</th><th class="n">' + t('c_tau') + '</th><th class="n">' + t('c_q') + '</th><th></th></tr></thead><tbody>';
    r.bands.forEach(function (b, k) {
      h += '<tr><td>' + bH(b) + '</td><td>' + shapeSel(b, k) + '</td><td class="n">' + pm(b.pos, b.sePos) + '</td><td class="n">' + pm(b.height, b.seHeight, Math.max(0, dec(b.seHeight))) + '</td>'
        + '<td class="n">' + pm(b.fwhm, b.seFwhm) + '</td><td class="n">' + (isFinite(b.gammaL) && b.type !== 'G' ? pm(b.gammaL, b.seGammaL) : '—') + '</td>'
        + '<td class="n">' + (isFinite(b.area) ? pm(b.area, b.seArea, Math.max(0, dec(b.seArea))) : '—') + '</td><td class="n">' + tauCell(b) + '</td>'
        + '<td class="n">' + (b.type === 'B' ? pm(b.q, b.seQ) : '—') + '</td>'
        + '<td><button type="button" class="x rm" data-k="' + k + '" aria-label="' + t('del') + ' ' + esc(bandName(b)) + '" title="' + t('del') + '">×</button></td></tr>';
    });
    h += '</tbody></table></div><p class="note">' + t('n_tau') + '</p>';
    if (r.bands.some(function (b) { return b.added; })) h += '<p class="note">' + t('n_added') + '</p>';
    // edit
    h += '<h3>' + t('h_edit') + '</h3>' + (s.peaks ? '<p class="note">' + t('n_manual') + '</p>' : '')
      + '<div class="edit noprint"><label class="f"><span>' + t('e_pos') + '</span><input id="e_pos" dir="ltr" type="text" inputmode="decimal" autocomplete="off"></label>'
      + '<label class="f"><span>' + t('e_shape') + '</span><select id="e_shape"><option value="">' + t('o_auto') + '</option>' + ['L', 'V', 'G', 'B'].map(function (ty) { return '<option value="' + ty + '">' + shName(ty) + '</option>'; }).join('') + '</select></label>'
      + '<button type="button" id="e_add">' + t('b_add') + '</button>' + (s.peaks ? '<button type="button" class="sec" id="e_auto">' + t('b_auto') + '</button>' : '') + '</div>';
    // ratio tool
    if (r.bands.length >= 2) {
      var opt = function (sel) { return r.bands.map(function (b, k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(bandName(b)) + ' (' + f(b.pos, 1) + ')</option>'; }).join(''); };
      var sb = r.bands.slice().map(function (b, k) { return [b.height, k]; }).sort(function (p, q) { return q[0] - p[0]; });
      h += '<h3>' + t('h_ratio') + '</h3><div class="edit noprint"><label class="f"><span>' + t('r_a') + '</span><select id="r_a">' + opt(sb[1][1]) + '</select></label>'
        + '<label class="f"><span>' + t('r_b') + '</span><select id="r_b">' + opt(sb[0][1]) + '</select></label>'
        + '<label class="f"><span>' + t('r_kind') + '</span><select id="r_k"><option value="height">' + t('r_h') + '</option><option value="area">' + t('r_ar') + '</option></select></label></div>'
        + '<div class="metric" id="r_out"></div><p class="note">' + t('r_note') + '</p>';
    }
    // quality
    h += '<h3>' + t('h_quality') + '</h3><div class="tw"><table><tbody>';
    r.groups.forEach(function (gr) {
      h += '<tr><th colspan="2">' + t('q_group', f(gr.a, 0), f(gr.b, 0)) + '</th></tr><tr><td>' + t('q_s') + '</td><td class="n">' + g3(gr.s) + ' / ' + g3(r.noise) + '</td></tr><tr><td>' + t('q_iter') + '</td><td class="n">' + gr.r.iter + '</td></tr>';
    });
    h += '<tr><td>' + t('q_L') + '</td><td><span class="n">' + r.baseL + ' cm⁻¹</span>' + (r.baseAuto ? ' <span class="note">(' + t('q_auto') + ')</span>' : '') + '</td></tr></tbody></table></div>';
    box.innerHTML = h;
    ratioOut();
  }
  function ratioOut() {
    var s = active(), o = $('r_out'); if (!o || !s || !s.res) return;
    var r = s.res, a = r.bands[+$('r_a').value], b = r.bands[+$('r_b').value], k = $('r_k').value;
    if (!a || !b || a === b) { o.innerHTML = ''; return; }
    var q = R.ratio(r.groups, a, b, k);
    o.innerHTML = card(L2(esc(bandName(a)) + ' / ' + esc(bandName(b))) + ' · ' + t(k === 'area' ? 'r_ar' : 'r_h'), isFinite(q.v) ? pm(q.v, q.se) : '—');
  }
  function bandsAsPeaks(r, skip) {
    return r.bands.filter(function (b, k) { return k !== skip; }).map(function (b) { return { c: b.pos, w: b.fwhm, type: b.type, name: b.name }; });
  }
  $('p_res').addEventListener('change', function (e) {
    var s = active(); if (!s || !s.res) return;
    if (/^r_/.test(e.target.id)) { ratioOut(); return; }
    if (e.target.classList.contains('shp')) { var p = bandsAsPeaks(s.res, -1); p[+e.target.dataset.k].type = e.target.value; s.peaks = p; reanalyseActive(); }
  });
  $('p_res').addEventListener('click', function (e) {
    var s = active(); if (!s || !s.res) return;
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('rm')) { s.peaks = bandsAsPeaks(s.res, +b.dataset.k); if (!s.peaks.length) s.peaks = null; reanalyseActive(); }
    else if (b.id === 'e_add') {
      var c = num($('e_pos').value); if (!isFinite(c) || c < s.res.x[0] || c > s.res.x[s.res.x.length - 1]) { $('e_pos').focus(); return; }
      s.peaks = bandsAsPeaks(s.res, -1).concat([{ c: c, type: $('e_shape').value || null }]); reanalyseActive();
    } else if (b.id === 'e_auto') { s.peaks = null; reanalyseActive(); }
  });

  // ------------------------------------------------------------------ peak shifts between samples
  var cmpCache = null;
  function renderCmp() {
    var box = $('p_cmp'), list = samples.map(function (s) { return s.res; }), ri = -1;
    samples.forEach(function (s, i) { if (s.id === refId) ri = i; });
    cmpCache = null;
    if (samples.filter(function (s) { return s.res; }).length < 2 || ri < 0 || !list[ri]) { box.innerHTML = '<div class="empty">' + t('cmp_need') + '</div>'; return; }
    var ref = list[ri], c = R.compare(list, ri, { cal: num($('o_cal').value) || 0, strainK: ref.opts.strainK, strainRef: ref.opts.strainRef });
    cmpCache = { ref: samples[ri], rows: c };
    var h = '<p class="note">' + t('cmp_note') + '</p>';
    c.forEach(function (q) {
      var S = samples[q.idx], dT = isFinite(S.T) && isFinite(samples[ri].T) && Math.abs(S.T - samples[ri].T) > 5;
      if (dT) q.rows.forEach(function (w) { w.stress = null; });
      h += '<h3>' + t('cmp_vs', esc(S.name), esc(samples[ri].name)) + '</h3><div class="tw"><table><thead><tr><th>' + t('c_band') + '</th><th class="n">' + t('c_ref') + '</th><th class="n">' + t('c_smp') + '</th><th class="n">' + t('c_dw') + '</th><th>' + t('c_sig') + '</th><th class="n">' + t('c_dg') + '</th><th class="n">' + t('c_ar') + '</th><th class="n">' + t('c_st') + '</th></tr></thead><tbody>';
      q.rows.forEach(function (w) {
        h += '<tr><td>' + bH(w.ref) + '</td><td class="n">' + pm(w.ref.pos, w.ref.sePos) + '</td><td class="n">' + pm(w.smp.pos, w.smp.sePos) + '</td><td class="n">' + pm(w.dw, w.se) + '</td>'
          + '<td>' + (w.sig ? '<span class="sig">' + t('sig_y') + '</span>' : '<span class="nsig">' + t('sig_n') + '</span>') + '</td>'
          + '<td class="n">' + pm(w.dG, w.seG) + '</td><td class="n">' + (w.area ? pm(w.area.v, w.area.se) : '—') + '</td><td class="n">' + (w.stress ? pm(w.stress.v, w.stress.se, Math.max(0, dec(w.stress.se))) : '—') + '</td></tr>';
      });
      h += '</tbody></table></div>' + (dT ? '<p class="note">' + t('cmp_dT') + '</p>' : '');
      var chip = function (b) { return '<span class="chip">' + bH(b) + ' <span class="n">' + f(b.pos, 1) + '</span></span>'; };
      if (q.added.length) h += '<p class="note">' + t('cmp_new') + '</p><div class="chips">' + q.added.map(chip).join('') + '</div>';
      if (q.lost.length) h += '<p class="note">' + t('cmp_lost') + '</p><div class="chips">' + q.lost.map(chip).join('') + '</div>';
    });
    box.innerHTML = h;
  }

  // ------------------------------------------------------------------ temperature dependence
  var tmpCache = null;
  function xyPlot(W, pts, key, sek, curves, ylab) {
    var narrow = W < 520, fs = narrow ? 11 : 12, H = narrow ? 220 : 260, L = narrow ? 56 : 66, Rr = 12, T = 12, B = 40;
    var xs = pts.map(function (p) { return p.T; }), ys = [];
    pts.forEach(function (p) { ys.push(p[key] - (p[sek] || 0), p[key] + (p[sek] || 0)); });
    curves.forEach(function (c) { c.y.forEach(function (v) { if (isFinite(v)) ys.push(v); }); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), px = (x1 - x0) * 0.06 || 10; x0 -= px; x1 += px;
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), py = (y1 - y0) * 0.1 || 1; y0 -= py; y1 += py;
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - Rr); }, Y = function (v) { return T + (H - T - B) - (v - y0) / (y1 - y0) * (H - T - B); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="' + esc(ylab) + ' vs T"><rect width="' + W + '" height="' + H + '" fill="#fff"/>';
    nice(y0, y1, 4).forEach(function (v) { s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#EEF3F8"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" fill="#4B5B6E" font-size="' + fs + '" font-family="' + MONO + '">' + (+v.toPrecision(6)) + '</text>'; });
    nice(x0, x1, narrow ? 4 : 6).forEach(function (v) { s += '<line x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + (H - B) + '" y2="' + (H - B + 5) + '" stroke="#4A73A6"/><text x="' + X(v).toFixed(1) + '" y="' + (H - B + 18) + '" text-anchor="middle" fill="#4B5B6E" font-size="' + fs + '" font-family="' + MONO + '">' + (+v.toPrecision(5)) + '</text>'; });
    s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="#4A73A6"/><line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#4A73A6"/>';
    s += '<text x="' + ((L + W - Rr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" fill="#05264B" font-size="' + fs + '" font-family="' + MONO + '">T (K)</text>';
    s += '<text x="12" y="' + ((H - B + T) / 2) + '" text-anchor="middle" fill="#05264B" font-size="' + fs + '" font-family="' + MONO + '" transform="rotate(-90 12 ' + ((H - B + T) / 2) + ')">' + esc(ylab) + '</text>';
    curves.forEach(function (c) { var d = ''; c.x.forEach(function (x, j) { if (isFinite(c.y[j])) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(c.y[j]).toFixed(1); }); s += '<path d="' + d + '" fill="none" stroke="' + c.c + '" stroke-width="1.6" stroke-dasharray="' + (c.dash || '') + '"/>'; });
    pts.forEach(function (p) { var e = p[sek] || 0; s += '<line x1="' + X(p.T).toFixed(1) + '" x2="' + X(p.T).toFixed(1) + '" y1="' + Y(p[key] - e).toFixed(1) + '" y2="' + Y(p[key] + e).toFixed(1) + '" stroke="#05264B"/><circle cx="' + X(p.T).toFixed(1) + '" cy="' + Y(p[key]).toFixed(1) + '" r="3.5" fill="#05264B"/>'; });
    return s + '</svg>';
  }
  function renderTemp() {
    var box = $('p_temp'), list = samples.map(function (s) { return s.res; }), temps = samples.map(function (s) { return s.T; });
    tmpCache = null;
    var ts = R.tempSeries(list, temps);
    if (!ts || !ts.length) { box.innerHTML = '<div class="empty">' + t('tmp_need') + '</div>'; return; }
    tmpCache = ts;
    var h = '<div class="note">' + t('tmp_note') + '</div><div class="tw"><table><thead><tr><th>' + t('c_band') + '</th><th class="n">' + t('c_n') + '</th><th class="n">' + t('c_dwdt') + '</th><th class="n">' + t('c_dgdt') + '</th><th class="n">' + t('c_w0') + '</th><th class="n">' + t('c_C') + '</th><th class="n">' + t('c_G0') + '</th><th class="n">' + t('c_A') + '</th></tr></thead><tbody>';
    ts.forEach(function (c) {
      h += '<tr><td>' + L2(esc(c.name || f(c.pos0, 0))) + '</td><td class="n">' + c.pts.length + '</td><td class="n">' + pm(c.lw.b, c.lw.seb) + '</td><td class="n">' + pm(c.lg.b, c.lg.seb) + '</td>'
        + '<td class="n">' + (c.an ? pm(c.an.w0, c.an.seW0) : '—') + '</td><td class="n">' + (c.an ? pm(c.an.C, c.an.seC) : '—') + '</td>'
        + '<td class="n">' + (c.anG ? pm(c.anG.G0, c.anG.seG0) : '—') + '</td><td class="n">' + (c.anG ? pm(c.anG.A, c.anG.seA) : '—') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    if (tmpPick >= ts.length) tmpPick = 0;
    h += '<div class="edit noprint"><label class="f"><span>' + t('tmp_pick') + '</span><select id="tmp_pick">' + ts.map(function (c, i) { return '<option value="' + i + '"' + (i === tmpPick ? ' selected' : '') + '>' + esc(c.name || f(c.pos0, 0)) + ' (' + f(c.pos0, 1) + ')</option>'; }).join('') + '</select></label></div>';
    var c = ts[tmpPick], W = Math.max(280, Math.round(box.clientWidth - 34) || 600), Tmin = c.pts[0].T, Tmax = c.pts[c.pts.length - 1].T, TT = [];
    for (var k = 0; k <= 80; k++) TT.push(Tmin + (Tmax - Tmin) * k / 80);
    var cw = [{ x: TT, y: TT.map(function (x) { return c.lw.a + c.lw.b * x; }), c: '#6CBADD', dash: '6 4' }], cg = [{ x: TT, y: TT.map(function (x) { return c.lg.a + c.lg.b * x; }), c: '#6CBADD', dash: '6 4' }];
    if (c.an) cw.push({ x: TT, y: TT.map(function (x) { return c.an.w0 + c.an.C * R.bose2(c.an.w0, x); }), c: '#4A73A6' });
    if (c.anG) cg.push({ x: TT, y: TT.map(function (x) { return c.anG.G0 + c.anG.A * R.bose2(c.an.w0, x); }), c: '#4A73A6' });
    var lg = '<div class="legend"><span><svg width="28" height="8" aria-hidden="true"><line x1="0" x2="28" y1="4" y2="4" stroke="#6CBADD" stroke-width="2" stroke-dasharray="6 4"/></svg>' + t('tmp_lin') + '</span>' + (c.an ? '<span><svg width="28" height="8" aria-hidden="true"><line x1="0" x2="28" y1="4" y2="4" stroke="#4A73A6" stroke-width="2"/></svg>' + t('tmp_an') + '</span>' : '') + '</div>';
    h += '<div class="tplot">' + xyPlot(W, c.pts, 'w', 'se', cw, 'ω (cm⁻¹)') + '</div><div class="tplot">' + xyPlot(W, c.pts, 'G', 'seG', cg, 'Γ (cm⁻¹)') + lg + '</div>';
    box.innerHTML = h;
  }
  $('p_temp').addEventListener('change', function (e) { if (e.target.id === 'tmp_pick') { tmpPick = +e.target.value; renderTemp(); postH(); } });

  // ------------------------------------------------------------------ warnings
  function flagText(x) {
    switch (x.k) {
      case 'misfit': return t('f_misfit', f(x.v[0], 0), f(x.v[1], 0), f(x.ratio, 1));
      case 'bound': return t('f_bound', f(x.v, 1));
      case 'bigoffset': return t('w_bigoffset', f(x.v, 1));
      case 'spike': return t('w_spike', L2(x.v.map(function (v) { return f(v, 0); }).join('، ')));
    }
    return TX[LANG]['f_' + x.k] ? t('f_' + x.k) : t('w_' + x.k);
  }
  function renderWarn() {
    var h = '';
    samples.forEach(function (s) {
      var list = s.err ? [errText(s.err)] : (s.res ? s.res.warnings.concat(s.res.flags).map(flagText) : []), kmode = $('o_skew').value;
      if (s.res) {
        var ke = s.res.skewEst || (kmode === 'ref' && s.id === refId && skewInfo ? skewInfo.est : null);
        if (kmode === 'each' || (kmode === 'ref' && s.id === refId)) {
          if (!ke) list.push(t('w_skewnone', esc(s.name)));
          else if (!ke.use) list.push(t('w_skew0', f(ke.d, 2), esc(s.name)));
          else if (ke.atEdge) list.push(t('w_skewedge'));
        }
        if (kmode === 'off' && s.res.flags.some(function (x) { return x.k === 'misfit'; })) list.push(t('w_skewhint'));
      }
      h += '<h3>' + esc(s.name) + '</h3>' + (list.length ? list.map(function (x) { return '<div class="warn">' + x + '</div>'; }).join('') : '<p class="ok">' + t('w_none') + '</p>');
    });
    $('p_warn').innerHTML = h || '<div class="empty">' + t('none') + '</div>';
  }

  // ------------------------------------------------------------------ method and references
  function ref(a, doi) { return a + ' <a href="https://doi.org/' + doi + '" target="_blank" rel="noopener">https://doi.org/' + doi + '</a>'; }
  var REFS = [
    ref('Baek, S.-J., Park, A., Ahn, Y.-J., &amp; Choo, J. (2015). Baseline correction using asymmetrically reweighted penalized least squares smoothing. <i>Analyst, 140</i>(1), 250–257.', '10.1039/C4AN01061B'),
    ref('Balkanski, M., Wallis, R. F., &amp; Haro, E. (1983). Anharmonic effects in light scattering due to optical phonons in silicon. <i>Physical Review B, 28</i>(4), 1928–1934.', '10.1103/PhysRevB.28.1928'),
    ref('Bustarret, E., Hachicha, M. A., &amp; Brunel, M. (1988). Experimental determination of the nanocrystalline volume fraction in silicon thin films from Raman spectroscopy. <i>Applied Physics Letters, 52</i>(20), 1675–1677.', '10.1063/1.99054'),
    ref('Cançado, L. G., Jorio, A., Martins Ferreira, E. H., Stavale, F., Achete, C. A., Capaz, R. B., Moutinho, M. V. O., Lombardo, A., Kulmala, T. S., &amp; Ferrari, A. C. (2011). Quantifying defects in graphene via Raman spectroscopy at different excitation energies. <i>Nano Letters, 11</i>(8), 3190–3196.', '10.1021/nl201432g'),
    ref('De Wolf, I. (1996). Micro-Raman spectroscopy to study local mechanical stress in silicon integrated circuits. <i>Semiconductor Science and Technology, 11</i>(2), 139–154.', '10.1088/0268-1242/11/2/001'),
    ref('Fano, U. (1961). Effects of configuration interaction on intensities and phase shifts. <i>Physical Review, 124</i>(6), 1866–1878.', '10.1103/PhysRev.124.1866'),
    ref('Klemens, P. G. (1966). Anharmonic decay of optical phonons. <i>Physical Review, 148</i>(2), 845–848.', '10.1103/PhysRev.148.845'),
    ref('Lee, C., Yan, H., Brus, L. E., Heinz, T. F., Hone, J., &amp; Ryu, S. (2010). Anomalous lattice vibrations of single- and few-layer MoS<sub>2</sub>. <i>ACS Nano, 4</i>(5), 2695–2700.', '10.1021/nn1003937'),
    ref('MacKinnon, J. G., &amp; White, H. (1985). Some heteroskedasticity-consistent covariance matrix estimators with improved finite sample properties. <i>Journal of Econometrics, 29</i>(3), 305–325.', '10.1016/0304-4076(85)90158-7'),
    ref('Nakashima, S., &amp; Harima, H. (1997). Raman investigation of SiC polytypes. <i>Physica Status Solidi (a), 162</i>(1), 39–64.', '10.1002/1521-396X(199707)162:1&lt;39::AID-PSSA39&gt;3.0.CO;2-L'),
    ref('Olivero, J. J., &amp; Longbothum, R. L. (1977). Empirical fits to the Voigt line width: A brief review. <i>Journal of Quantitative Spectroscopy and Radiative Transfer, 17</i>(2), 233–236.', '10.1016/0022-4073(77)90161-3'),
    ref('Weideman, J. A. C. (1994). Computation of the complex error function. <i>SIAM Journal on Numerical Analysis, 31</i>(5), 1497–1518.', '10.1137/0731077')
  ];
  var METHOD = {
    ar: '<h3>الخطوات</h3><ol class="steps">'
      + '<li><b>المحور.</b> الملف بطول موجي مطلق يُحوَّل إلى إزاحة رامان:<div class="eq">Δν̃ (cm⁻¹) = 10⁷/λ₀ − 10⁷/λ</div>وإذا أدخلت قمة السيليكون المقيسة أُزيح المحور كله بفرقها عن 520.7 cm⁻¹. تبقى الإزاحات السالبة (جهة ضد ستوكس) لحساب درجة الحرارة، ويبدأ تحليل القمم من «أقل إزاحة تُحلل» لتجنب ذيل خط رايلي.</li>'
      + '<li><b>الخط الأساسي.</b> طريقة arPLS (Baek وآخرون 2015): تنعيم Whittaker بأوزان تُخفَّض تلقائيًا للنقاط الواقعة فوق الخط، فيمر تحت القمم. طوله L يحدد صلابته، وλ = (L/2πΔ)⁴ حيث Δ خطوة البيانات، فلا تتغير النتيجة بكثافة النقاط. بعد أول ملاءمة يُعاد حساب الخط على الطيف ناقص ذيول القمم ثم تُعاد الملاءمة.</li>'
      + '<li><b>إيجاد القمم.</b> كل قمة يزيد بروزها على خمسة أضعاف الضجيج، والضجيج يُقدَّر من الانحراف المطلق الوسيط للفروق الثانية. القمة التي يحملها أقل من ثلاث نقاط تُعد شعاعًا كونيًا وتُستبعد. لكل قمة نافذة ±4Γ، وتُلاءم القمم معًا مع حد خطي محلي حين تتداخل فعلًا (<bdi dir="ltr">|Δω| &lt; 2(Γ₁ + Γ₂)</bdi>)، وتُقص نافذة كل مجموعة عند منتصف المسافة إلى المجموعة المجاورة. القمة الأعرض من ربع طول الخط الأساسي لا تُميَّز عن انحناء الخط فلا تُلاءم قمةً.</li>'
      + '<li><b>الأشكال.</b> لورنتزي للفونون المتجانس، وغاوسي للقمم العريضة غير المتجانسة (مثل السيليكون غير المتبلور)، وفوكت حين يُدخل عرض الجهاز: التفاف لورنتزي ذاتي عرضه Γ<sub>L</sub> مع غاوسي عرضه عرض الجهاز، يُحسب بدالة Faddeeva (Weideman 1994)، وعرضه الكلي من علاقة Olivero وLongbothum (1977). وشكل فانو للمواد المشوبة بكثافة (Fano 1961):<div class="eq">I(ω) = I₀ (1 + qu)² / (1 + u²),   u = 2(ω − ω₀)/Γ</div>وخط كثير من المطيافات غير متماثل: ذيله في جهة الأعداد الموجية الأقل أطول. والشكل المتماثل يقسم القمة الواحدة عندها إلى قمتين أو يزيح مركزها نحو الذيل. خيار «التواء خط الجهاز» يمد الجهة المنخفضة من كل قمة بالمعامل 1 + δ/Γ والجهة المرتفعة بالمعامل 1 − δ/Γ، حيث δ فرق نصفي العرض بين الجهتين:<div class="eq">δ = HWHM<sub>low</sub> − HWHM<sub>high</sub></div>فيبقى العرض الكلي والارتفاع والمساحة بصيغها المتماثلة، ويصبح الموضع قمة الخط، ويضعف الأثر في القمم العريضة كما في التفاف قمة مع دالة جهاز ضيقة. تُقدَّر δ من أقوى قمة ضيقة بالبحث عن القيمة التي تصغّر مجموع مربعات البواقي، ولا تُعتمد إلا إذا خفّضت BIC بأكثر من 10، وخطؤها من انحناء ذلك المجموع. والأفضل تقديرها من خط مرجعي مفرد (رقاقة سيليكون أو ألماس) مقيس بالإعدادات نفسها، لأن كتفًا حقيقيًا على القمة قد يُقرأ التواءً.</li>'
      + '<li><b>الملاءمة والأخطاء.</b> Levenberg–Marquardt على البيانات دون تنعيم. ضجيج أجهزة رامان ضجيج عدّ يكبر مع الشدة، فالخطأ المعياري يُحسب بمصفوفة التغاير المتينة (sandwich، الصيغة HC3 عند MacKinnon وWhite 1985): A⁻¹[Σ rₖ²/(1 − hₖ)² JₖJₖᵀ]A⁻¹ حيث A = JᵀJ وhₖ ثقل النقطة، فلا يصغر خطأ القمم القوية دون حق. وللمقادير المشتقة (المساحة والنسب والفرق بين موضعين) بطريقة دلتا مع التغاير. تُحذف القمة التي يقل ارتفاعها عن ثلاثة أضعاف خطئه، وتُبقى قمة البواقي إذا خفّضت BIC بأكثر من 10.</li>'
      + '<li><b>عمر الفونون.</b> من العرض الذاتي اللورنتزي:<div class="eq">τ = 1/(2πcΓ<sub>L</sub>) = 5.309 ps / Γ<sub>L</sub>(cm⁻¹)</div>والعرض المقيس يشمل عرض الجهاز، فدون إدخاله تكون τ حدًا أدنى.</li>'
      + '<li><b>الانزياح بين العينات.</b> تُطابق قمم كل عينة مع قمم المرجع، ويُحسب Δω مع خطئه، ويُعد معنويًا إذا زاد على ثلاثة أضعاف الخطأ. القمم التي لا مقابل لها تُعرض أنماطًا جديدة أو غائبة. والإجهاد σ = K(ω − ω₀)، وللسيليكون K ≈ −500 MPa لكل cm⁻¹ لإجهاد أحادي المحور (De Wolf 1996)؛ تختلف القيمة بين المصادر (نحو −435 إلى −500) وباتجاه الإجهاد، فهي قابلة للتعديل.</li>'
      + '<li><b>الحرارة.</b> خط مستقيم لـ dω/dT وdΓ/dT بأوزان 1/SE² لنقاطه، ويُضرب الخطأ في max(1, √(χ²/(n − 2))) فلا يقل عن الخطأ المنقول من النقاط، ونموذج التفكك إلى فونونين (Balkanski وآخرون 1983؛ Klemens 1966):<div class="eq">ω(T) = ω₀ + C[1 + 2/(eˣ − 1)],   Γ(T) = Γ₀ + A[1 + 2/(eˣ − 1)],   x = hcω₀/2kT</div>ومن نسبة ضد ستوكس إلى ستوكس لقمة واحدة:<div class="eq">I<sub>AS</sub>/I<sub>S</sub> = [(ν<sub>L</sub> + ω)/(ν<sub>L</sub> − ω)]ⁿ exp(−hcω/kT)</div>بـ n = 3 لكاشف يعد الفوتونات وn = 4 لكاشف طاقة. يفترض هذا استجابة طيفية مستوية أو مصححة.</li>'
      + '<li><b>مقادير خاصة بمواد.</b> السيليكون دقيق التبلور: X<sub>c</sub> = (A<sub>520</sub> + A<sub>510</sub>)/(A<sub>520</sub> + A<sub>510</sub> + y A<sub>480</sub>) (Bustarret وآخرون 1988). MoS₂: الفرق ω(A<sub>1g</sub>) − ω(E¹<sub>2g</sub>) نحو 18.8 و21.7 و23.3 cm⁻¹ لطبقة وطبقتين وثلاث (Lee وآخرون 2010). الجرافين: L<sub>D</sub>² = 1.8×10⁻⁹ λ⁴ (I<sub>D</sub>/I<sub>G</sub>)⁻¹ (Cançado وآخرون 2011). مواضع الأنماط في قائمة المادة تقريبية لدرجة حرارة الغرفة وتُستعمل للتسمية فقط؛ كل رقم معروض يأتي من الملاءمة.</li></ol>'
      + '<p class="note">التحقق من الأداة: طابق الخط الأساسي تنفيذًا مستقلًا بـ SciPy، وطابق شكل فوكت الدالة scipy.special.voigt_profile بفرق نسبي أقل من 10⁻¹³، وطابقت ملاءمة الأشكال الأربعة وأخطاؤها scipy.optimize.curve_fit بفرق أقل من جزء من مليون من الخطأ المعياري. وفي اختبارات مونت كارلو على مئات الأطياف المعلومة القيم، بضجيج أبيض وضجيج عدّ، احتوى المجال ± الخطأ المعياري القيمة الصحيحة في 68 إلى 80 ٪ من المرات (المتوقع 68 ٪؛ الصيغة المتينة محافظة قليلًا)، وفي مقارنة عينات متطابقة لم يُحكم بانزياح معنوي إلا نادرًا. واستُعيدت درجة الحرارة من نسبة ضد ستوكس، ومعاملات النموذج اللاتوافقي، وعدد طبقات MoS₂، ونسبة التبلور، ومعامل فانو، ضمن أخطائها. وعلى أطياف خام منشورة لخمس مواد (Si، والألماس، وMoS₂، و6H-SiC، وZnO؛ قاعدة RRUFF، ليزر 532 nm) سمّت الأداة الأنماط وصنّفت MoS₂ كتلةً (Δω ≈ 25.4)، ومع خيار التواء خط الجهاز جاءت كل قمة رئيسية مفردة، ووقعت المواضع ضمن 1 cm⁻¹ من القيم المنشورة.</p>'
      + '<h3>المراجع</h3>',
    en: '<h3>Steps</h3><ol class="steps">'
      + '<li><b>Axis.</b> A file in absolute wavelength is converted to Raman shift:<div class="eq">Δν̃ (cm⁻¹) = 10⁷/λ₀ − 10⁷/λ</div>If you enter the measured silicon peak, the whole axis is shifted by its difference from 520.7 cm⁻¹. Negative (anti-Stokes) shifts are kept for the temperature, and the band analysis starts at the “lowest shift analysed” to avoid the Rayleigh tail.</li>'
      + '<li><b>Baseline.</b> arPLS (Baek et al. 2015): Whittaker smoothing with weights lowered automatically for points above the line, so it passes under the bands. Its length L sets its stiffness, with λ = (L/2πΔ)⁴ and Δ the data step, so the result does not depend on point density. After a first fit the baseline is recomputed on the spectrum minus the band tails and the fit is repeated.</li>'
      + '<li><b>Finding bands.</b> Every maximum whose prominence exceeds five times the noise, the noise being estimated from the median absolute deviation of second differences. A maximum carried by fewer than three points is a cosmic ray and is excluded. Each band gets a window of ±4Γ; bands are fitted together, with a local linear term, when they really overlap (|Δω| &lt; 2(Γ₁ + Γ₂)), and the window of each group is clipped at the midpoint to the neighbouring group. A band broader than a quarter of the baseline length cannot be told apart from baseline curvature and is not fitted as a band.</li>'
      + '<li><b>Shapes.</b> Lorentzian for a homogeneous phonon, Gaussian for broad inhomogeneous bands (such as amorphous silicon), and Voigt when the instrument width is entered: an intrinsic Lorentzian of width Γ<sub>L</sub> convolved with a Gaussian of the instrument width, computed with the Faddeeva function (Weideman 1994), its total width from Olivero and Longbothum (1977). A Fano shape for heavily doped materials (Fano 1961):<div class="eq">I(ω) = I₀ (1 + qu)² / (1 + u²),   u = 2(ω − ω₀)/Γ</div>The line of many spectrometers is asymmetric, with a longer tail on the low-wavenumber side; a symmetric shape then splits one band into two or pulls its centre towards the tail. The option “Instrument line skew” stretches the low side of every band by 1 + δ/Γ and the high side by 1 − δ/Γ, where δ is the difference between the two half widths:<div class="eq">δ = HWHM<sub>low</sub> − HWHM<sub>high</sub></div>The total width, height and area keep their symmetric formulas, the position becomes the line maximum, and the effect fades for broad bands, as for a band convolved with a narrow instrument function. δ is estimated on the strongest narrow line by searching for the value that minimises the sum of squared residuals; it is kept only if it lowers the BIC by more than 10, and its error comes from the curvature of that sum. It is best estimated on a single reference line (Si wafer or diamond) recorded with the same settings, since a real shoulder on the line could be read as skew.</li>'
      + '<li><b>Fit and errors.</b> Levenberg–Marquardt on unsmoothed data. Raman detectors have counting noise that grows with intensity, so the standard errors come from the robust (sandwich) covariance in the HC3 form of MacKinnon and White (1985): A⁻¹[Σ rₖ²/(1 − hₖ)² JₖJₖᵀ]A⁻¹ with A = JᵀJ and hₖ the leverage of point k, which keeps the errors of strong bands from being understated. For derived quantities (area, ratios, difference of two positions) by the delta method with the covariance. A band whose height is under three times its error is removed, and a band found in the residuals is kept if it lowers the BIC by more than 10.</li>'
      + '<li><b>Phonon lifetime.</b> From the intrinsic Lorentzian width:<div class="eq">τ = 1/(2πcΓ<sub>L</sub>) = 5.309 ps / Γ<sub>L</sub>(cm⁻¹)</div>The measured width includes the instrument width, so without entering it τ is a lower bound.</li>'
      + '<li><b>Shifts between samples.</b> The bands of each sample are matched to those of the reference; Δω and its error are computed, and the shift is significant when it exceeds three times the error. Bands without a match are listed as new or absent modes. Stress σ = K(ω − ω₀); for silicon K ≈ −500 MPa per cm⁻¹ for uniaxial stress (De Wolf 1996). The value varies between sources (about −435 to −500) and with the stress direction, so it is editable.</li>'
      + '<li><b>Temperature.</b> A straight line for dω/dT and dΓ/dT, weighted by 1/SE² of its points, with the error multiplied by max(1, √(χ²/(n − 2))) so it is never smaller than the error propagated from the points, and the two-phonon decay model (Balkanski et al. 1983; Klemens 1966):<div class="eq">ω(T) = ω₀ + C[1 + 2/(eˣ − 1)],   Γ(T) = Γ₀ + A[1 + 2/(eˣ − 1)],   x = hcω₀/2kT</div>From the anti-Stokes to Stokes ratio of one band:<div class="eq">I<sub>AS</sub>/I<sub>S</sub> = [(ν<sub>L</sub> + ω)/(ν<sub>L</sub> − ω)]ⁿ exp(−hcω/kT)</div>with n = 3 for a photon-counting detector and n = 4 for an energy detector. This assumes a flat or corrected spectral response.</li>'
      + '<li><b>Material-specific quantities.</b> Microcrystalline silicon: X<sub>c</sub> = (A<sub>520</sub> + A<sub>510</sub>)/(A<sub>520</sub> + A<sub>510</sub> + y A<sub>480</sub>) (Bustarret et al. 1988). MoS₂: ω(A<sub>1g</sub>) − ω(E¹<sub>2g</sub>) is about 18.8, 21.7 and 23.3 cm⁻¹ for one, two and three layers (Lee et al. 2010). Graphene: L<sub>D</sub>² = 1.8×10⁻⁹ λ⁴ (I<sub>D</sub>/I<sub>G</sub>)⁻¹ (Cançado et al. 2011). The mode positions in the material list are approximate room-temperature values used for naming only; every number shown comes from the fit.</li></ol>'
      + '<p class="note">How the tool was checked: the baseline matched an independent SciPy implementation, the Voigt profile matched scipy.special.voigt_profile to a relative difference below 10⁻¹³, and the fits of all four shapes and their errors matched scipy.optimize.curve_fit to better than one millionth of the standard error. In Monte Carlo tests on hundreds of spectra with known values, with white and counting noise, the ± standard-error interval contained the true value 68 to 80 % of the time (68 % expected; the robust form is slightly conservative), and comparing identical samples rarely gave a significant shift. The anti-Stokes temperature, the anharmonic parameters, the MoS₂ layer number, the crystalline fraction and the Fano parameter were all recovered within their errors. On published raw spectra of five materials (Si, diamond, MoS₂, 6H-SiC and ZnO; RRUFF database, 532 nm laser) the tool named the modes and read MoS₂ as bulk (Δω ≈ 25.4); with the instrument line skew option every main band came out single, with positions within 1 cm⁻¹ of the published values.</p>'
      + '<h3>References</h3>'
  };
  function renderMethod() { $('p_method').innerHTML = METHOD[LANG] + '<ol class="refs">' + REFS.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ol>'; }

  // ------------------------------------------------------------------ exports
  function download(name, text, type) {
    var b = new Blob([text], { type: type }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvq(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function g6(v) { return v == null || !isFinite(v) ? '' : (+v).toPrecision(6); }
  function csv(rows) { return rows.map(function (r) { return r.map(csvq).join(','); }).join('\n'); }
  var SHN = { L: 'Lorentzian', V: 'Voigt', G: 'Gaussian', B: 'Fano' };
  $('csv1').onclick = function () {
    var rows = [['sample', 'T_K', 'band', 'shape', 'position_cm-1', 'se', 'height', 'se', 'FWHM_cm-1', 'se', 'GammaL_cm-1', 'se', 'area', 'se', 'tau_ps', 'se', 'q', 'se', 'instrument_FWHM']];
    var met = [['sample', 'quantity', 'value', 'se', 'note']];
    samples.filter(function (s) { return s.res; }).forEach(function (s) {
      var r = s.res, m = r.metrics;
      r.bands.forEach(function (b) { rows.push([s.name, isFinite(s.T) ? s.T : '', bandName(b), SHN[b.type], g6(b.pos), g6(b.sePos), g6(b.height), g6(b.seHeight), g6(b.fwhm), g6(b.seFwhm), b.type === 'G' ? '' : g6(b.gammaL), b.type === 'G' ? '' : g6(b.seGammaL), g6(b.area), g6(b.seArea), g6(b.tau), g6(b.seTau), g6(b.q), g6(b.seQ), b.type === 'V' ? g6(b.gw) : '']); });
      if (m.stress) met.push([s.name, 'stress_MPa', g6(m.stress.v), g6(m.stress.se), 'K=' + m.stress.K + ' w0=' + m.stress.ref]);
      if (m.xc) met.push([s.name, 'crystalline_fraction', g6(m.xc.v), g6(m.xc.se), 'y=' + m.xc.y]);
      if (m.mos2) met.push([s.name, 'MoS2_dw_cm-1', g6(m.mos2.dw), g6(m.mos2.se), 'layers ' + m.mos2.layers]);
      if (m.idig) met.push([s.name, 'ID/IG', g6(m.idig.v), g6(m.idig.se), '']);
      if (m.LD) met.push([s.name, 'L_D_nm', g6(m.LD.v), g6(m.LD.seStat), 'sys ' + g6(m.LD.seSys)]);
      (m.asT || []).forEach(function (q) { if (isFinite(q.T)) met.push([s.name, 'T_antiStokes_K@' + f(q.pos, 1), g6(q.T), g6(q.seT), 'R=' + g6(q.R) + ' n=' + q.n]); });
      r.warnings.concat(r.flags).forEach(function (x) { met.push([s.name, 'warning', x.k, '', '']); });
    });
    download('raman-results.csv', '﻿' + csv(rows) + '\n\n' + csv(met), 'text/csv');
  };
  $('csv2').onclick = function () {
    var s = active(); if (!s || !s.res) return;
    var r = s.res, cv = R.curve(r, r.x), head = ['shift_cm-1', 'raw', 'baseline', 'raw_minus_baseline', 'fit_total'];
    r.bands.forEach(function (b) { head.push('band_' + bandName(b)); });
    var rows = [head];
    r.x.forEach(function (x, i) { var row = [x.toFixed(3), g6(r.y[i]), g6(r.base[i]), g6(r.yb[i]), g6(cv.total[i])]; r.bands.forEach(function (b, k) { row.push(g6(cv.bands[k][i])); }); rows.push(row); });
    download('raman-fit-' + s.name.replace(/[^\w؀-ۿ-]+/g, '_') + '.csv', '﻿' + csv(rows), 'text/csv');
  };
  $('csv3').onclick = function () {
    renderCmp(); renderTemp();
    var out = [['shifts vs reference', cmpCache ? cmpCache.ref.name : ''], ['sample', 'band', 'ref_cm-1', 'sample_cm-1', 'dw_cm-1', 'se', 'significant', 'dGamma_cm-1', 'se', 'area_ratio', 'se', 'stress_MPa', 'se']];
    (cmpCache ? cmpCache.rows : []).forEach(function (q) { var S = samples[q.idx]; q.rows.forEach(function (w) { out.push([S.name, bandName(w.ref), g6(w.ref.pos), g6(w.smp.pos), g6(w.dw), g6(w.se), w.sig ? 'yes' : 'no', g6(w.dG), g6(w.seG), w.area ? g6(w.area.v) : '', w.area ? g6(w.area.se) : '', w.stress ? g6(w.stress.v) : '', w.stress ? g6(w.stress.se) : '']); }); q.added.forEach(function (b) { out.push([S.name, 'new mode', '', g6(b.pos)]); }); q.lost.forEach(function (b) { out.push([S.name, 'absent mode', g6(b.pos), '']); }); });
    out.push([], ['temperature series'], ['band', 'points', 'dw/dT', 'se', 'dGamma/dT', 'se', 'w0', 'se', 'C', 'se', 'Gamma0', 'se', 'A', 'se']);
    (tmpCache || []).forEach(function (c) { out.push([c.name || f(c.pos0, 0), c.pts.length, g6(c.lw.b), g6(c.lw.seb), g6(c.lg.b), g6(c.lg.seb), c.an ? g6(c.an.w0) : '', c.an ? g6(c.an.seW0) : '', c.an ? g6(c.an.C) : '', c.an ? g6(c.an.seC) : '', c.anG ? g6(c.anG.G0) : '', c.anG ? g6(c.anG.seG0) : '', c.anG ? g6(c.anG.A) : '', c.anG ? g6(c.anG.seA) : '']); });
    (tmpCache || []).forEach(function (c) { out.push([], ['points', c.name || f(c.pos0, 0)], ['T_K', 'w_cm-1', 'se', 'Gamma_cm-1', 'se']); c.pts.forEach(function (p) { out.push([p.T, g6(p.w), g6(p.se), g6(p.G), g6(p.seG)]); }); });
    download('raman-shifts-temperature.csv', '﻿' + csv(out), 'text/csv');
  };
  function svgText() { var s = new XMLSerializer().serializeToString($('plot')); if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="' + NS + '"'); return s; }
  $('svgdl').onclick = function () { download('raman-plot.svg', svgText(), 'image/svg+xml'); };
  $('png').onclick = function () {
    var svg = $('plot'), vb = svg.getAttribute('viewBox').split(' ').map(Number), sc = 3, img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = vb[2] * sc; c.height = vb[3] * sc;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'raman-plot.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText());
  };
  $('print').onclick = function () { window.print(); };

  // ------------------------------------------------------------------ wiring
  function syncBoxes() {
    var p = R.PRESETS[$('o_preset').value] || {};
    $('fanobox').hidden = !p.main; $('ybox').hidden = p.id !== 'si';
    $('lasotherbox').hidden = $('o_laser').value !== 'other';
    $('skewbox').hidden = $('o_skew').value !== 'man';
    $('o_K').placeholder = p.strainK != null ? String(p.strainK) : '—';
    $('o_w0').placeholder = p.strainRef != null ? String(p.strainRef) : '—';
    $('o_baseL').placeholder = LANG === 'ar' ? 'تلقائي' : 'auto';
    $('o_instr').placeholder = LANG === 'ar' ? 'غير محدد' : 'not set';
  }
  function light() { drawPlot(); renderRes(); renderCmp(); renderTemp(); renderWarn(); renderMethod(); postH(); }
  function update() {
    $('main').hidden = !samples.length;
    if (!samples.length) { $('status').textContent = ''; return; }
    analyseAll(function () { renderSamples(); light(); });
  }
  $('o_preset').addEventListener('change', function () { syncBoxes(); update(); });
  $('o_laser').addEventListener('change', function () { syncBoxes(); update(); });
  $('o_skew').addEventListener('change', function () { syncBoxes(); update(); });
  $('o_skew_v').addEventListener('change', update);
  ['o_laser_other', 'o_shape', 'o_instr', 'o_wmin', 'o_baseL', 'o_si', 'o_K', 'o_w0', 'o_asn', 'o_y', 'o_fano', 'o_base'].forEach(function (id) { $(id).addEventListener('change', update); });
  $('o_cal').addEventListener('change', function () { renderCmp(); postH(); });
  ['o_view', 'o_from', 'o_to'].forEach(function (id) { $(id).addEventListener('change', drawPlot); });
  var drop = $('drop');
  drop.addEventListener('click', function () { $('file').click(); });
  drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } });
  drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); readFiles(e.dataTransfer.files); });
  $('file').addEventListener('change', function () { readFiles(this.files); this.value = ''; });
  $('demo1').addEventListener('click', function () { demo(1); });
  $('demo2').addEventListener('click', function () { demo(2); });
  $('demo3').addEventListener('click', function () { demo(3); });
  $('clear').addEventListener('click', function () { resetAll(); $('readlog').innerHTML = ''; update(); });
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    Array.prototype.forEach.call($('tabs').children, function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); $(x.dataset.p).hidden = x !== b; });
    if (b.dataset.p === 'p_temp') renderTemp();
    postH();
  });
  function applyLang() {
    document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (n) { n.innerHTML = t(n.getAttribute('data-t')); });
    $('lang').textContent = LANG === 'ar' ? 'English' : 'العربية';
    document.title = t('title') + ' | ' + (LANG === 'ar' ? 'معامل الفيزياء' : 'Physics Labs');
    $('ver').textContent = R.VERSION; syncBoxes();
    if (demoOn) { demo(demoOn); return; }
    if (samples.length) { renderSamples(); light(); }
  }
  $('lang').addEventListener('click', function () { LANG = LANG === 'ar' ? 'en' : 'ar'; applyLang(); });
  var rw = 0; window.addEventListener('resize', function () { var w = $('plotbox').clientWidth; if (Math.abs(w - rw) > 4) { rw = w; drawPlot(); if (!$('p_temp').hidden) renderTemp(); } });
  window.PLRamanApp = {
    samples: function () { return samples; }, demo: demo, update: update,
    readText: function (name, text, T) { var p = R.parse(text, name); p.series.forEach(function (s) { addSample(p.series.length > 1 ? s.label : name, p.x, s.y, p.guess.xUnit, name, T); }); update(); },
    setActive: function (i) { activeId = samples[i].id; renderSamples(); light(); }, setRef: function (i) { refId = samples[i].id; renderSamples(); renderCmp(); }
  };
  // embedded in an article: report the page height so the iframe can fit it
  var lastH = 0;
  function postH() { var w = document.querySelector('.wrap') || document.body, h = Math.ceil(w.getBoundingClientRect().bottom + (window.scrollY || 0) + 16); if (Math.abs(h - lastH) > 2 && window.parent !== window) { lastH = h; try { window.parent.postMessage({ plraman: h }, '*'); } catch (e) {} } }
  if (window.ResizeObserver) new ResizeObserver(postH).observe(document.querySelector('.wrap') || document.body); else setInterval(postH, 800);
  window.addEventListener('load', postH);
  applyLang();
})();
