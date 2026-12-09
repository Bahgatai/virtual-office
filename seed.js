/* seed.js — demo data for the virtual office.
   Every row created from here is marked is_demo = true, shows a «ديمو» badge in the UI,
   and can be deleted from Settings → البيانات. Nothing here is presented as real work. */
(function () {
  const d = (offset) => {
    const x = new Date();
    x.setDate(x.getDate() + offset);
    return x.toISOString().slice(0, 10);
  };

  const DEPTS = [
    { id: 'dep-admin', name: 'الإدارة', name_en: 'Administration', color: '#1a73e8', sort: 1 },
    { id: 'dep-ops', name: 'العمليات', name_en: 'Operations', color: '#188038', sort: 2 },
    { id: 'dep-delivery', name: 'التسليم والإنتاج', name_en: 'Delivery & Production', color: '#e37400', sort: 3 },
    { id: 'dep-marketing', name: 'التسويق والمبيعات', name_en: 'Marketing & Sales', color: '#d01884', sort: 4 },
    { id: 'dep-support', name: 'خدمة العملاء', name_en: 'Customer Support', color: '#098591', sort: 5 },
    { id: 'dep-legal', name: 'القانوني', name_en: 'Legal', color: '#5f6368', sort: 6 },
    { id: 'dep-finance', name: 'المالية', name_en: 'Finance', color: '#8430ce', sort: 7 },
    { id: 'dep-jobs', name: 'الوظايف', name_en: 'Jobs & Careers', color: '#b06000', sort: 8 },
    { id: 'dep-domains', name: 'الدومينات', name_en: 'Domains', color: '#0b8043', sort: 9 },
    { id: 'dep-product', name: 'المنتجات', name_en: 'Products', color: '#d93025', sort: 10 }
  ];

  const PEOPLE = [
    { id: 'p-owner', name: 'أحمد بهجت', title: 'المالك', dept_id: 'dep-admin', kind: 'owner', presence: 'present', color: '#202124', responsibilities: 'يدير الشركة والصلاحيات ويوافق على القرارات.' },
    { id: 'p-nada', name: 'ندى', title: 'مديرة الفريق / سكرتيرة', dept_id: 'dep-admin', kind: 'ai', presence: 'present', color: '#1a73e8', responsibilities: 'بتوزّع الشغل على الوكلاء وبتتابع التسليم.' },
    { id: 'p-karim', name: 'كريم', title: 'مدير العمليات', dept_id: 'dep-ops', kind: 'ai', presence: 'present', color: '#188038', responsibilities: 'مركز القيادة، اللابتوب، متابعة العمليات اليومية.' },
    { id: 'p-mariam', name: 'مريم', title: 'الذاكرة', dept_id: 'dep-ops', kind: 'ai', presence: 'away', color: '#d93025', responsibilities: 'حفظ وترتيب كل اللي اتقال واتعمل.' },
    { id: 'p-yousef', name: 'يوسف', title: 'الفريلانس والتسليم', dept_id: 'dep-delivery', kind: 'ai', presence: 'present', color: '#1a73e8', responsibilities: 'عروض Mostaql و Truelancer وتسليم الشغل للعملاء.' },
    { id: 'p-salma', name: 'سلمى', title: 'الأفلييت والدروبشيبنج', dept_id: 'dep-marketing', kind: 'ai', presence: 'away', color: '#b06000', responsibilities: 'CJ و JForce و Linqin ومتابعة الأوردرات.' },
    { id: 'p-salwa', name: 'سلوى', title: 'المبيعات وخدمة العملاء', dept_id: 'dep-support', kind: 'ai', presence: 'present', color: '#c2185b', responsibilities: 'متابعة العملاء وتجهيز الردود (بتجهّز وبتقترح بس).' },
    { id: 'p-omar', name: 'عمر', title: 'الإيميلات وردود الشركات', dept_id: 'dep-support', kind: 'ai', presence: 'present', color: '#137333', responsibilities: 'قراءة الإيميلات ومتابعة الردود.' },
    { id: 'p-legal', name: 'المستشار القانوني', title: 'قانون الشركات والعقود', dept_id: 'dep-legal', kind: 'ai', presence: 'away', color: '#5f6368', responsibilities: 'مراجعة أي عقد أو ورقة قبل التوقيع.' },
    { id: 'p-ayman', name: 'أيمن', title: 'المحاسب القانوني', dept_id: 'dep-finance', kind: 'ai', presence: 'present', color: '#8430ce', responsibilities: 'الضرايب والفاتورة الإلكترونية وحسابات الشركة.' },
    { id: 'p-nour', name: 'نور', title: 'الوظايف', dept_id: 'dep-jobs', kind: 'ai', presence: 'present', color: '#d01884', responsibilities: 'التقديم على الوظايف والمتابعة.' },
    { id: 'p-layla', name: 'ليلى', title: 'الدومينات', dept_id: 'dep-domains', kind: 'ai', presence: 'away', color: '#8430ce', responsibilities: 'شراء وتجديد وربط الدومينات.' },
    { id: 'p-hani', name: 'هاني', title: 'الفرص والمسابقات', dept_id: 'dep-product', kind: 'ai', presence: 'present', color: '#e37400', responsibilities: 'الفرص والمسابقات والتمويل.' },
    { id: 'p-adam', name: 'آدم', title: 'القيمة الاستباقية', dept_id: 'dep-product', kind: 'ai', presence: 'away', color: '#098591', responsibilities: 'أفكار الدخل واقتراحات مبادرة.' },
    { id: 'p-demo-sara', name: 'سارة (ديمو)', title: 'منسقة تسويق', dept_id: 'dep-marketing', kind: 'demo', presence: 'away', color: '#9aa0a6', responsibilities: 'حساب ديمو بس، عشان يبان شكل الموظف البشري اللي عنده حساب.' }
  ];

  const PROJECTS = [
    { id: 'pr-mohim', name: 'مهم.vip', client_name: 'داخلي', status: 'active', color: '#1a73e8', client_code: null },
    { id: 'pr-rex', name: 'Rex.Live / EREX', client_name: 'داخلي', status: 'active', color: '#188038', client_code: null },
    { id: 'pr-demo-client', name: 'حملة تسويق لمطور عقاري (ديمو)', client_name: 'عميل ديمو', status: 'active', color: '#e37400', client_code: 'DEMO-2026' }
  ];

  const TASKS = [
    { id: 't1', title: 'مراجعة خطة إطلاق صفحة المكتب الافتراضي', project_id: 'pr-mohim', owner_id: 'p-nada', dept_id: 'dep-admin', due_date: d(-1), status: 'review', priority: 'high', required_output: 'قرار مكتوب: ننشر ولا نأجل', waiting_owner: true },
    { id: 't2', title: 'تجميع بيانات الفريق في قاعدة البيانات', project_id: 'pr-mohim', owner_id: 'p-karim', dept_id: 'dep-ops', due_date: d(0), status: 'working', priority: 'high', required_output: 'جدول أعضاء وأقسام محدّث' },
    { id: 't3', title: 'تسليم أول ٣ صفحات لموقع عميل ديمو', project_id: 'pr-demo-client', owner_id: 'p-yousef', dept_id: 'dep-delivery', due_date: d(0), status: 'working', priority: 'med', required_output: 'روابط الصفحات + مراجعة العميل' },
    { id: 't4', title: 'تجهيز عرض سعر لشركة تطوير عقاري', project_id: 'pr-rex', owner_id: 'p-salwa', dept_id: 'dep-support', due_date: d(2), status: 'new', priority: 'high', required_output: 'عرض PDF بالأسعار' },
    { id: 't5', title: 'متابعة ١٠ إيميلات شركات بدون رد', project_id: 'pr-rex', owner_id: 'p-omar', dept_id: 'dep-support', due_date: d(-2), status: 'working', priority: 'med', required_output: 'قائمة متابعة بتاريخ' },
    { id: 't6', title: 'مراجعة عقد خدمة تسويق قبل التوقيع', project_id: 'pr-rex', owner_id: 'p-legal', dept_id: 'dep-legal', due_date: d(3), status: 'new', priority: 'high', required_output: 'ملاحظات على البنود' },
    { id: 't7', title: 'تجهيز ملف الضريبة الشهري', project_id: 'pr-rex', owner_id: 'p-ayman', dept_id: 'dep-finance', due_date: d(5), status: 'new', priority: 'med', required_output: 'ملف جاهز للتقديم' },
    { id: 't8', title: 'تقديم على ٥٠ وظيفة جديدة', project_id: 'pr-mohim', owner_id: 'p-nour', dept_id: 'dep-jobs', due_date: d(0), status: 'working', priority: 'med', required_output: 'تقرير عدد التقديمات' },
    { id: 't9', title: 'تجديد دومين مهم.vip', project_id: 'pr-mohim', owner_id: 'p-layla', dept_id: 'dep-domains', due_date: d(9), status: 'new', priority: 'low', required_output: 'إيصال التجديد' },
    { id: 't10', title: 'كتابة وصف خدمة «مكتب افتراضي» للعرض', project_id: 'pr-mohim', owner_id: 'p-adam', dept_id: 'dep-product', due_date: d(1), status: 'working', priority: 'med', required_output: 'نص تسويقي قصير' },
    { id: 't11', title: 'مراجعة تصميم كروت الفريق', project_id: 'pr-mohim', owner_id: 'p-hani', dept_id: 'dep-product', due_date: d(-3), status: 'done', priority: 'low', required_output: 'موافقة على التصميم' },
    { id: 't12', title: 'تسليم تقرير الأفلييت الأسبوعي', project_id: 'pr-rex', owner_id: 'p-salma', dept_id: 'dep-marketing', due_date: d(1), status: 'review', priority: 'med', required_output: 'أرقام الأسبوع' },
    { id: 't13', title: 'تحديث قائمة العملاء المحتملين', project_id: 'pr-demo-client', owner_id: 'p-demo-sara', dept_id: 'dep-marketing', due_date: d(4), status: 'new', priority: 'low', required_output: 'قائمة ٢٠ عميل' }
  ];

  const EVENTS = [
    { id: 'e1', task_id: 't1', kind: 'handoff', from_dept: 'dep-ops', to_dept: 'dep-admin', from_owner: 'p-karim', to_owner: 'p-nada', note: 'الخطة جاهزة للمراجعة قبل قرار المالك', actor: 'كريم' },
    { id: 'e2', task_id: 't3', kind: 'handoff', from_dept: 'dep-marketing', to_dept: 'dep-delivery', from_owner: 'p-demo-sara', to_owner: 'p-yousef', note: 'المحتوى اتفق عليه، الدور على التسليم', actor: 'سارة (ديمو)' },
    { id: 'e3', task_id: 't12', kind: 'status', note: 'التقرير اتجهز ومستني مراجعة', actor: 'سلمى' }
  ];

  const LEADS = [
    { id: 'l1', name: 'م. حسن (ديمو)', company: 'شركة تطوير عقاري', stage: 'عرض سعر', last_contact: d(-3), next_step: 'إرسال العرض النهائي', next_step_date: d(1), value: 45000, owner_id: 'p-salwa' },
    { id: 'l2', name: 'أ. منى (ديمو)', company: 'وسيط عقاري', stage: 'تواصل أول', last_contact: d(-6), next_step: 'مكالمة تعريفية', next_step_date: d(2), value: 12000, owner_id: 'p-salwa' },
    { id: 'l3', name: 'كابيتال جروب (ديمو)', company: 'مطور', stage: 'تفاوض', last_contact: d(-1), next_step: 'تعديل النطاق', next_step_date: d(0), value: 90000, owner_id: 'p-owner' },
    { id: 'l4', name: 'استوديو تصميم (ديمو)', company: 'شريك', stage: 'مؤجل', last_contact: d(-20), next_step: 'إعادة تواصل الشهر الجاي', next_step_date: d(14), value: 0, owner_id: 'p-nada' }
  ];

  window.VO_SEED = {
    departments: DEPTS,
    people: PEOPLE,
    projects: PROJECTS,
    tasks: TASKS,
    events: EVENTS,
    leads: LEADS
  };
})();
