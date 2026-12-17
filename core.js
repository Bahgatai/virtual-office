/* core.js — config, state, data layer (Supabase REST), auth, router, shell */
(function () {
  const SB_URL = 'https://vdfjwqpupnvplnszenfn.supabase.co';
  const SB_KEY = 'sb_publishable_XJAjrirx-qzebMEdhkV51w_eX3LBlwG';
  const TABLES = ['vo_settings', 'vo_departments', 'vo_people', 'vo_projects', 'vo_tasks', 'vo_task_events', 'vo_leads'];

  const VO = (window.VO = window.VO || {});
  VO.SB = { url: SB_URL, key: SB_KEY };
  VO.READONLY = true; // demo build: the database refuses every write; the UI offers none
  VO.lang = 'ar';
  VO.state = {
    ready: false, online: true, error: null,
    settings: null, depts: [], people: [], projects: [], tasks: [], events: [], leads: [],
    me: null, route: 'office', sub: null
  };

  /* ---------- helpers ---------- */
  const T = (VO.T = (ar, en) => (VO.lang === 'ar' ? ar : en || ar));
  VO.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  VO.uid = (p) => (p || 'id') + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  VO.today = () => new Date().toLocaleDateString('sv', { timeZone: 'Africa/Cairo' });
  VO.daysUntil = (iso) => {
    if (!iso) return null;
    const a = new Date(VO.today() + 'T00:00:00Z').getTime();
    const b = new Date(String(iso).slice(0, 10) + 'T00:00:00Z').getTime();
    return Math.round((b - a) / 86400000);
  };
  VO.fmtDate = (iso) => {
    if (!iso) return '—';
    const dt = new Date(String(iso).slice(0, 10) + 'T12:00:00Z');
    const loc = VO.lang === 'ar' ? 'ar-EG' : 'en-GB';
    return dt.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  };
  VO.fmtTime = (ts) => {
    if (!ts) return '—';
    const dt = new Date(ts);
    return dt.toLocaleString(VO.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };
  VO.hash = async (s) => {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return 'plain:' + String(s); }
  };
  VO.colorOf = (id) => {
    const p = VO.state.people.find((x) => x.id === id);
    if (p) return p.color || '#5f6368';
    const dp = VO.state.depts.find((x) => x.id === id);
    return dp ? dp.color : '#5f6368';
  };
  VO.person = (id) => VO.state.people.find((x) => x.id === id) || null;
  VO.dept = (id) => VO.state.depts.find((x) => x.id === id) || null;
  VO.project = (id) => VO.state.projects.find((x) => x.id === id) || null;
  VO.initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');

  VO.STATUS = {
    new: { ar: 'جديدة', en: 'New', cls: 'b-grey' },
    working: { ar: 'شغال عليها', en: 'In progress', cls: 'b-blue' },
    review: { ar: 'مستنية مراجعة', en: 'In review', cls: 'b-amber' },
    done: { ar: 'خلصت', en: 'Done', cls: 'b-green' }
  };
  VO.KIND = {
    owner: { ar: 'المالك', en: 'Owner', cls: 'b-violet' },
    human: { ar: 'موظف بحساب', en: 'Team member', cls: 'b-blue' },
    ai: { ar: 'وكيل AI', en: 'AI agent', cls: 'b-green' },
    demo: { ar: 'ديمو', en: 'Demo', cls: 'b-demo' }
  };

  /* ---------- data layer ---------- */
  const H = () => ({ apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' });
  const CACHE = 'vo-cache-v1';

  async function req(path, opts) {
    const r = await fetch(SB_URL + '/rest/v1/' + path, Object.assign({ headers: H() }, opts || {}));
    if (!r.ok) {
      let msg = r.status + ' ' + r.statusText;
      try { const j = await r.json(); msg = j.message || j.hint || msg; } catch (e) {}
      throw new Error(msg);
    }
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }

  VO.db = {
    get: (t, qs) => req(t + '?select=*' + (qs ? '&' + qs : '')),
    insert: (t, rows) => req(t, { method: 'POST', headers: Object.assign(H(), { Prefer: 'return=representation' }), body: JSON.stringify(rows) }),
    patch: (t, id, body) => req(t + '?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: Object.assign(H(), { Prefer: 'return=representation' }), body: JSON.stringify(body) }),
    del: (t, qs) => req(t + '?' + qs, { method: 'DELETE', headers: Object.assign(H(), { Prefer: 'return=minimal' }) })
  };

  function cacheSave() {
    try {
      const s = VO.state;
      localStorage.setItem(CACHE, JSON.stringify({
        settings: s.settings, depts: s.depts, people: s.people, projects: s.projects,
        tasks: s.tasks, events: s.events, leads: s.leads, at: Date.now()
      }));
    } catch (e) {}
  }
  function cacheLoad() {
    try {
      const raw = localStorage.getItem(CACHE);
      if (!raw) return false;
      const c = JSON.parse(raw);
      Object.assign(VO.state, {
        settings: c.settings, depts: c.depts || [], people: c.people || [], projects: c.projects || [],
        tasks: c.tasks || [], events: c.events || [], leads: c.leads || []
      });
      return true;
    } catch (e) { return false; }
  }

  VO.load = async function () {
    const s = VO.state;
    try {
      // كل جدول بيتقرأ لوحده: لو جدول مرفوض (زي الإعدادات بعد تشغيل RLS) الباقي بيكمل عادي
      const safe = async (p) => { try { return await p; } catch (e) { return null; } };
      const [settings, depts, people, projects, tasks, events, leads] = await Promise.all([
        safe(VO.db.get('vo_settings', 'id=eq.1')),
        safe(VO.db.get('vo_departments', 'order=sort.asc')),
        safe(VO.db.get('vo_people', 'order=created_at.asc')),
        safe(VO.db.get('vo_projects', 'order=created_at.asc')),
        safe(VO.db.get('vo_tasks', 'order=created_at.desc')),
        safe(VO.db.get('vo_task_events', 'order=created_at.desc&limit=400')),
        safe(VO.db.get('vo_leads', 'order=created_at.desc'))
      ]);
      if (!settings && !depts && !people && !projects && !tasks) throw new Error('every table refused');
      s.settings = (settings && settings[0]) || { id: 1, company_name: 'مهم.vip', lang: 'ar' };
      s.depts = depts || []; s.people = people || []; s.projects = projects || [];
      s.tasks = tasks || []; s.events = events || []; s.leads = leads || [];
      s.online = true; s.error = null;
      cacheSave();
    } catch (e) {
      s.online = false; s.error = String(e.message || e);
      if (!cacheLoad()) {
        const seed = window.VO_SEED || {};
        s.settings = { id: 1, company_name: 'مهم.vip', company2: 'Rex.Live / EREX', lang: 'ar', demo_seeded: true };
        s.depts = seed.departments || []; s.people = seed.people || []; s.projects = seed.projects || [];
        s.tasks = seed.tasks || []; s.events = seed.events || []; s.leads = seed.leads || [];
      }
    }
    s.ready = true;
  };

  /* seeding: writes the demo rows once, marked is_demo */
  const COLS = {
    vo_departments: ['id', 'name', 'name_en', 'color', 'sort'],
    vo_people: ['id', 'name', 'title', 'dept_id', 'kind', 'presence', 'responsibilities', 'color', 'access_code_hash'],
    vo_projects: ['id', 'name', 'client_name', 'status', 'color', 'client_code_hash'],
    vo_tasks: ['id', 'title', 'project_id', 'owner_id', 'dept_id', 'due_date', 'status', 'priority', 'required_output', 'notes', 'waiting_owner'],
    vo_task_events: ['id', 'task_id', 'kind', 'from_dept', 'to_dept', 'from_owner', 'to_owner', 'note', 'actor'],
    vo_leads: ['id', 'name', 'company', 'stage', 'last_contact', 'next_step', 'next_step_date', 'value', 'owner_id']
  };
  function norm(table, rows, extra) {
    const cols = COLS[table];
    return rows.map((r) => {
      const o = {};
      cols.forEach((c) => { o[c] = r[c] === undefined ? null : r[c]; });
      return Object.assign(o, { is_demo: true }, extra || {});
    });
  }

  VO.seedDemo = async function () {
    const seed = window.VO_SEED;
    const stamp = new Date().toISOString();
    await VO.db.insert('vo_departments', norm('vo_departments', seed.departments));
    await VO.db.insert('vo_people', norm('vo_people', seed.people));
    await VO.db.insert('vo_projects', norm('vo_projects', seed.projects));
    await VO.db.insert('vo_tasks', norm('vo_tasks', seed.tasks, { created_at: stamp, updated_at: stamp }));
    await VO.db.insert('vo_task_events', norm('vo_task_events', seed.events));
    await VO.db.insert('vo_leads', norm('vo_leads', seed.leads));
    await VO.db.patch('vo_settings', 1, { demo_seeded: true });
  };

  VO.clearDemo = async function () {
    for (const t of ['vo_task_events', 'vo_tasks', 'vo_leads', 'vo_people', 'vo_projects', 'vo_departments']) {
      try { await VO.db.del(t, 'is_demo=eq.true'); } catch (e) { console.warn('clear', t, e.message); }
    }
    await VO.db.patch('vo_settings', 1, { demo_seeded: false });
    await VO.load();
  };

  /* ---------- auth ---------- */
  const SESSION = 'vo-session-v1';
  VO.session = function () {
    try { return JSON.parse(localStorage.getItem(SESSION) || 'null'); } catch (e) { return null; }
  };
  VO.setSession = (s) => { try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION); } catch (e) {} };
  VO.logout = function () { VO.setSession(null); location.hash = '#/login'; };

  VO.isOwner = () => !!VO.state.me && VO.state.me.kind === 'owner';
  VO.isClient = () => !!VO.state.me && VO.state.me.kind === 'client';
  VO.myPerson = () => (VO.state.me && VO.state.me.personId ? VO.person(VO.state.me.personId) : null);

  VO.login = async function (code) {
    if (VO.READONLY) return { ok: false, error: VO.T('النسخة التجريبية للعرض فقط', 'Demo build is view-only') };
    const s = VO.state, h = await VO.hash(code.trim());
    // مسار كود المالك اتشال نهائيًا: الكود كان مخزّن ومقروء، ومفيش دخول مالك من غير تسجيل دخول حقيقي
    const p = s.people.find((x) => x.access_code_hash && x.access_code_hash === h);
    if (p) { VO.setSession({ kind: 'member', personId: p.id, name: p.name }); return { ok: true }; }
    const pr = s.projects.find((x) => x.client_code_hash && x.client_code_hash === h);
    if (pr) { VO.setSession({ kind: 'client', projectId: pr.id, name: pr.client_name || pr.name }); return { ok: true }; }
    return { ok: false, error: T('الكود غلط', 'Wrong code') };
  };

  /* ---------- permissions ---------- */
  VO.can = function (what) {
    const me = VO.state.me;
    if (!me) return false;
    if (me.kind === 'viewer') return ['viewOffice', 'viewTeam', 'viewTasks'].includes(what);
    if (me.kind === 'owner') return true;
    if (me.kind === 'client') return false;
    return ['viewOffice', 'viewToday', 'viewTasks', 'editOwnTask', 'viewTeam'].includes(what);
  };
  VO.visibleTasks = function () {
    const me = VO.state.me;
    if (!me) return [];
    if (me.kind === 'viewer') return VO.state.tasks;
    if (me.kind === 'owner') return VO.state.tasks;
    if (me.kind === 'client') return VO.state.tasks.filter((t) => t.project_id === me.projectId);
    const p = VO.myPerson();
    const dept = p && p.dept_id;
    return VO.state.tasks.filter((t) => t.owner_id === me.personId || (dept && t.dept_id === dept));
  };

  /* ---------- router ---------- */
  const ROUTES = { office: 1, today: 1, tasks: 1, team: 1, leads: 1, settings: 1, person: 1, dept: 1, client: 1, login: 1, mohim: 1 };
  VO.go = function (hash) { location.hash = hash; };
  VO.parseHash = function () {
    const raw = (location.hash || '#/office').replace(/^#\/?/, '');
    const [route, sub] = raw.split('/');
    return { route: ROUTES[route] ? route : 'office', sub: sub || null };
  };

  /* ---------- shell ---------- */
  const NAV = [
    { r: 'office', ar: 'المكتب', en: 'Office', ic: '🏢', roles: ['owner', 'member'] },
    { r: 'today', ar: 'النهاردة', en: 'Today', ic: '☀️', roles: ['owner', 'member'] },
    { r: 'tasks', ar: 'المهام', en: 'Tasks', ic: '🗂', roles: ['owner', 'member'] },
    { r: 'team', ar: 'الفريق', en: 'Team', ic: '👥', roles: ['owner', 'member'] },
    { r: 'leads', ar: 'العملاء', en: 'Leads', ic: '📈', roles: ['owner'] },
    { r: 'settings', ar: 'الإعدادات', en: 'Settings', ic: '⚙️', roles: ['owner'] },
    { r: 'client', ar: 'بوابة العميل', en: 'Client portal', ic: '🔑', roles: ['client'] }
  ];
  VO.nav = function () {
    const kind = VO.state.me ? VO.state.me.kind : 'owner';
    return NAV.filter((n) => n.roles.includes(kind));
  };

  VO.badges = function () {
    const s = VO.state, t = VO.today();
    const list = VO.visibleTasks();
    const over = list.filter((x) => x.status !== 'done' && x.due_date && x.due_date < t).length;
    const due = list.filter((x) => x.status !== 'done' && x.due_date === t).length;
    const wait = list.filter((x) => x.waiting_owner && x.status !== 'done').length;
    return { over, due, wait };
  };

  VO.shell = function (body) {
    const s = VO.state, me = s.me, b = VO.badges();
    const nav = VO.nav();
    const navHtml = nav.map((n) => `<a href="#/${n.r}" class="${s.route === n.r ? 'on' : ''}">${n.ic} ${VO.T(n.ar, n.en)}</a>`).join('');
    const tabs = nav.slice(0, 5).map((n) => `<a href="#/${n.r}" class="${s.route === n.r ? 'on' : ''}"><span class="ic">${n.ic}</span>${VO.T(n.ar, n.en)}</a>`).join('');
    const who = me ? (me.kind === 'owner' ? VO.T('المالك', 'Owner') : me.name) : '';
    return `
    <div class="demo-banner">${VO.T('نسخة تجريبية ببيانات ديمو — مش للبيانات الحقيقية بعد', 'Demo build with sample data — not for real data yet')}</div>
    <header class="top">
      <div class="brand">
        <div class="logo">م</div>
        <div>
          <div class="t1">${VO.esc(s.settings && s.settings.company_name || 'مهم.vip')}</div>
          <div class="t2">${VO.T('المكتب الافتراضي', 'Virtual office')}${s.online ? '' : ' · ' + VO.T('وضع محلي', 'local mode')}</div>
        </div>
      </div>
      <nav class="nav">${navHtml}</nav>
      <div class="right">
        ${VO.READONLY ? `<span class="chip warn">${VO.T('عرض فقط', 'view only')}</span>` : ''}
        ${b.over ? `<span class="chip bad">${b.over} ${VO.T('متأخر', 'late')}</span>` : ''}
        ${b.wait ? `<span class="chip warn">${b.wait} ${VO.T('مستني قرارك', 'need you')}</span>` : ''}
        <button class="iconbtn" data-act="lang" title="AR / EN">${VO.lang === 'ar' ? 'EN' : 'ع'}</button>
        ${me && !VO.READONLY ? `<span class="chip on" data-act="logout" title="${VO.T('خروج', 'Sign out')}">${VO.esc(who)} ⎋</span>` : ''}
      </div>
    </header>
    <main class="wrap">${body}</main>
    <nav class="tabs">${tabs}</nav>`;
  };

  VO.render = function () {
    const app = document.getElementById('app');
    if (!VO.state.ready) return;
    const { route, sub } = VO.parseHash();
    VO.state.route = route; VO.state.sub = sub;
    VO.state.me = VO.session();

    // عرض «مكتب مهم» جوه مهم.vip: بيتفتح من غير تسجيل دخول، ومفيش فيه أي تعديل
    if (route === 'mohim' && !VO.state.me) VO.state.me = { kind: 'viewer', name: T('زائر', 'Visitor') };
    if (VO.state.me && VO.state.me.kind === 'viewer' && route !== 'mohim') { location.hash = '#/mohim'; return; }
    if (!VO.state.me && route !== 'login') { location.hash = '#/login'; return; }
    if (route === 'login' && VO.state.me) { location.hash = '#/office'; return; }

    let body;
    if (route === 'login') body = VO.views.login();
    else if (route === 'client') body = VO.views.client();
    else if (route === 'mohim') body = VO.views.mohim();
    else if (route === 'settings' && !VO.isOwner()) body = VO.views.denied();
    else if (route === 'leads' && !VO.isOwner()) body = VO.views.denied();
    else body = (VO.views[route] || VO.views.office)(sub);

    app.innerHTML = (route === 'login' || route === 'mohim') ? body : VO.shell(body);
    if (VO.afterRender) VO.afterRender(route, sub);
  };

  window.addEventListener('hashchange', VO.render);

  VO.boot = async function () {
    try { VO.lang = localStorage.getItem('vo-lang') || 'ar'; } catch (e) {}
    document.documentElement.lang = VO.lang;
    document.documentElement.dir = VO.lang === 'ar' ? 'rtl' : 'ltr';
    await VO.load();
    const s = VO.state;
    if (VO.READONLY) {
      if (!VO.session() || VO.session().kind !== 'owner') VO.setSession({ kind: 'owner', personId: 'p-owner', name: VO.T('زائر (عرض فقط)', 'Viewer (read-only)') });
      const bootEl = document.getElementById('boot');
      if (bootEl) bootEl.classList.add('hide');
      VO.render();
      return;
    }
    // first run on an empty project: create the settings row + demo data
    if (s.online && !s.settings) {
      try {
        await VO.db.insert('vo_settings', [{ id: 1, company_name: 'مهم.vip', company2: 'Rex.Live / EREX', lang: 'ar', demo_seeded: false, layout: {} }]);
        s.settings = { id: 1, company_name: 'مهم.vip', company2: 'Rex.Live / EREX', demo_seeded: false };
      } catch (e) { console.warn('settings seed', e.message); }
    }
    if (s.online && s.settings && !s.settings.demo_seeded) {
      try { await VO.seedDemo(); await VO.load(); } catch (e) { console.warn('demo seed', e.message); }
    }
    const boot = document.getElementById('boot');
    if (boot) boot.classList.add('hide');
    VO.render();
  };
})();
