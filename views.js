/* views.js — screens */
(function () {
  const VO = window.VO;
  const T = (a, e) => VO.T(a, e);
  const esc = VO.esc;

  /* ---------- small pieces ---------- */
  VO.partials = {
    statusBadge(s) {
      const x = VO.STATUS[s] || VO.STATUS.new;
      return `<span class="badge ${x.cls}">${T(x.ar, x.en)}</span>`;
    },
    kindBadge(k) {
      const x = VO.KIND[k] || VO.KIND.demo;
      return `<span class="badge ${x.cls}">${T(x.ar, x.en)}</span>`;
    },
    demoBadge(row) { return row && row.is_demo ? `<span class="badge b-demo">${T('ديمو', 'demo')}</span>` : ''; },
    dueBadge(t) {
      if (!t.due_date) return '';
      const d = VO.daysUntil(t.due_date);
      let cls = 'b-grey', txt = VO.fmtDate(t.due_date);
      if (t.status === 'done') return `<span class="badge b-green">${T('خلصت', 'done')}</span>`;
      if (d < 0) { cls = 'b-red'; txt = T('متأخر ', 'late ') + Math.abs(d) + T(' يوم', 'd'); }
      else if (d === 0) { cls = 'b-amber'; txt = T('النهاردة', 'today'); }
      else if (d === 1) { cls = 'b-amber'; txt = T('بكرة', 'tomorrow'); }
      return `<span class="badge ${cls}">⏱ ${txt}</span>`;
    },
    avatar(p, size) {
      const s = size || 44;
      return `<div class="av" style="width:${s}px;height:${s}px;font-size:${Math.round(s / 2.9)}px;background:${esc(p.color || '#5f6368')}">${esc(VO.initials(p.name))}</div>`;
    },
    taskCard(t, opts) {
      const o = opts || {};
      const p = VO.person(t.owner_id), d = VO.dept(t.dept_id), pr = VO.project(t.project_id);
      const late = t.status !== 'done' && t.due_date && VO.daysUntil(t.due_date) < 0;
      const today = t.status !== 'done' && t.due_date === VO.today();
      return `<div class="task ${late ? 'over' : today ? 'today' : ''}" data-act="task" data-id="${esc(t.id)}">
        <div class="tt">${esc(t.title)} ${VO.partials.demoBadge(t)}</div>
        <div class="meta">
          ${VO.partials.statusBadge(t.status)}
          ${VO.partials.dueBadge(t)}
          ${p ? `<span>👤 ${esc(p.name)}</span>` : ''}
          ${d ? `<span>🏷 ${esc(d.name)}</span>` : ''}
          ${pr ? `<span>📁 ${esc(pr.name)}</span>` : ''}
          ${t.waiting_owner ? `<span class="badge b-violet">${T('مستني قرار المالك', 'waiting on owner')}</span>` : ''}
        </div>
        ${o.showOutput && t.required_output ? `<div class="muted">🎯 ${T('المخرج:', 'Output:')} ${esc(t.required_output)}</div>` : ''}
      </div>`;
    },
    personRow(p) {
      const d = VO.dept(p.dept_id);
      const n = VO.state.tasks.filter((t) => t.owner_id === p.id && t.status !== 'done').length;
      return `<div class="person" data-act="person" data-id="${esc(p.id)}">
        ${VO.partials.avatar(p)}
        <div style="min-width:0;flex:1">
          <div class="nm">${esc(p.name)} ${VO.partials.kindBadge(p.kind)} ${VO.partials.demoBadge(p)}</div>
          <div class="rl">${esc(p.title || '')}${d ? ' · ' + esc(d.name) : ''}</div>
        </div>
        <div style="text-align:center;flex:none">
          <div style="font-weight:900">${n}</div><div class="muted">${T('مهمة', 'tasks')}</div>
        </div>
        <span class="badge ${p.presence === 'present' ? 'b-green' : 'b-grey'}">${p.presence === 'present' ? T('موجود', 'in') : T('غايب', 'away')}</span>
      </div>`;
    }
  };

  VO.views = {};

  /* ---------- عرض مكتب مهم جوه مهم.vip (قراءة فقط) ---------- */
  VO.views.mohim = function () {
    const s = VO.state;
    const open = s.tasks.filter((t) => t.status !== 'done');
    const done = s.tasks.filter((t) => t.status === 'done');
    const people = s.people || [];
    const projects = (s.projects || []).filter((p) => p.status !== 'archived');
    const who = (id) => { const p = VO.person(id); return p ? p.name : '—'; };
    const dept = (id) => { const d = (s.depts || []).find((x) => x.id === id); return d ? d.name : '—'; };
    const chip = (t) => {
      const map = { new: ['b-grey', T('جديد', 'new')], todo: ['b-grey', T('لسه', 'todo')], working: ['b-blue', T('شغال', 'working')], doing: ['b-blue', T('شغال', 'doing')], review: ['b-amber', T('مراجعة', 'review')], blocked: ['b-red', T('واقف', 'blocked')], done: ['b-green', T('خلص', 'done')] };
      const m = map[t.status] || ['b-grey', t.status || '—'];
      return `<span class="badge ${m[0]}">${esc(m[1])}</span>`;
    };
    return `
    <div style="display:flex;align-items:center;gap:10px;margin:6px 0 14px">
      <div class="logo">م</div>
      <div><div style="font-weight:900">${T('مكتب مهم', 'Mahim Office')}</div><div class="muted">${T('من مهم.vip', 'from Mahim.vip')}</div></div>
      <div style="margin-inline-start:auto"><span class="badge b-demo">${T('عرض فقط', 'View only')}</span></div>
    </div>
    <div class="spread" style="margin-bottom:12px">
      <div>
        <div class="h1">${T('مكتب مهم', 'Mahim Office')}</div>
        <p class="sub">${T('نظرة على الشغل الحقيقي للفريق: مين شغال على إيه، وإيه اللي لسه مفتوح. عرض فقط — مفيش تعديل من هنا.', 'A look at the team\'s real work: who is on what and what is still open. View only — nothing is editable here.')}</p>
      </div>
      <span class="badge b-demo">${T('عرض فقط', 'View only')}</span>
    </div>
    <div class="grid g4" style="margin-bottom:14px">
      <div class="card kpi"><div class="muted">${T('أفراد', 'People')}</div><div style="font-weight:900;font-size:22px">${people.length}</div></div>
      <div class="card kpi"><div class="muted">${T('مهام مفتوحة', 'Open tasks')}</div><div style="font-weight:900;font-size:22px">${open.length}</div></div>
      <div class="card kpi"><div class="muted">${T('خلصت', 'Done')}</div><div style="font-weight:900;font-size:22px">${done.length}</div></div>
      <div class="card kpi"><div class="muted">${T('مشاريع', 'Projects')}</div><div style="font-weight:900;font-size:22px">${projects.length}</div></div>
    </div>
    <div class="h1" style="font-size:16px;margin:14px 0 8px">${T('الفريق', 'Team')}</div>
    <div class="grid g3" style="margin-bottom:16px">
      ${people.map((p) => {
        const mine = open.filter((t) => t.owner_id === p.id).length;
        return `<div class="card person"><div class="row" style="gap:10px;align-items:center">
          <span class="dot" style="background:${esc(p.color || '#888')}">${esc(VO.initials(p.name))}</span>
          <div><div style="font-weight:900">${esc(p.name)}</div><div class="muted">${esc(p.title || dept(p.dept_id))}</div></div>
        </div><div class="muted" style="margin-top:6px">${mine} ${T('مهمة مفتوحة', 'open tasks')}</div></div>`;
      }).join('') || `<div class="empty">${T('مفيش أفراد', 'No people yet')}</div>`}
    </div>
    <div class="h1" style="font-size:16px;margin:14px 0 8px">${T('شغل مفتوح', 'Open work')}</div>
    <div class="grid g2">
      ${open.slice(0, 12).map((t) => `<div class="card task"><div class="row" style="justify-content:space-between;gap:8px">
        <b>${esc(t.title)}</b>${chip(t)}</div>
        <div class="muted" style="margin-top:4px">${esc(who(t.owner_id))} · ${esc(dept(t.dept_id))}${t.due_date ? ' · ' + esc(t.due_date) : ''}</div>
        ${t.required_output ? `<div class="muted" style="margin-top:4px">${esc(t.required_output)}</div>` : ''}</div>`).join('') || `<div class="empty">${T('مفيش شغل مفتوح', 'Nothing open')}</div>`}
    </div>
    <p class="muted" style="margin-top:16px">${T('البيانات دي من مكتب مهم الفعلي، ومحدش يقدر يعدّل منها هنا.', 'This data comes from the real Mahim office; nobody can edit it from here.')}</p>`;
  };


  /* ---------- login ---------- */
  VO.views.login = function () {
    const s = VO.state;
    return `<div style="min-height:100vh;display:flex;flex-direction:column"><div class="demo-banner">${T('نسخة تجريبية ببيانات ديمو — مش للبيانات الحقيقية بعد', 'Demo build with sample data — not for real data yet')}</div><div style="flex:1;display:grid;place-items:center;padding:20px">
      <div class="card" style="max-width:430px;width:100%;padding:22px">
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">
          <div class="logo">م</div>
          <div><div style="font-weight:900;font-size:17px">${T('مكتب مهم', 'Mahim Office')}</div>
          <div class="muted">${T('المكتب الافتراضي — دخول بالكود', 'Virtual office — sign in with a code')}</div></div>
        </div>
        ${s.online ? '' : `<div class="banner bad">${T('مفيش اتصال بقاعدة البيانات. اللي هتعدله هيحفظ في المتصفح بس.', 'No database connection. Changes are saved in this browser only.')}</div>`}
        <div class="banner bad">${T('النسخة دي للعرض بس — مفيش دخول ولا تعديل. الدخول الحقيقي هيتفتح بعد ما يبقى فيه تسجيل دخول آمن.', 'View-only demo — no sign-in or editing. Real sign-in opens once secure auth is in place.')}</div>
      </div></div></div>`;
  };

  VO.views.settingsRO = function () {
    const s = VO.state;
    const conn = [
      { n: 'Google Calendar', d: T('قراءة مواعيد الفريق', 'team calendar') },
      { n: 'Gmail', d: T('متابعة الإيميلات', 'email follow-up') },
      { n: 'n8n', d: T('أتمتة الحلقات', 'automation loops') }
    ];
    return `<div class="h1">${T('الإعدادات', 'Settings')}</div>
      <p class="sub">${T('النسخة التجريبية للعرض فقط — مفيش أي تعديل أو حفظ من المتصفح.', 'Demo build is view-only — nothing can be edited or saved from the browser.')}</p>
      <div class="banner ok" style="margin-top:12px">${T('قاعدة البيانات مقفولة للكتابة على السيرفر: القراءة بس متاحة.', 'The database refuses every write at the server; reads only.')}</div>
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>${T('الشركة', 'Company')}</h3>
          <p class="muted">${esc((s.settings && s.settings.company_name) || '')} · ${esc((s.settings && s.settings.company2) || '')}</p>
        </div>
        <div class="card"><h3>${T('التوصيلات', 'Connections')}</h3>
          <div class="grid" style="gap:8px;margin-top:8px">${conn.map((c) => `<div class="spread"><div><b>${c.n}</b><div class="muted">${c.d}</div></div><span class="badge b-grey">${T('غير متوصل', 'Not connected')}</span></div>`).join('')}</div>
        </div>
        <div class="card"><h3>${T('البيانات', 'Data')}</h3>
          <p class="muted">${T('كل الصفوف المعروضة داتا ديمو معلّمة «ديمو». مفيش حذف ولا إضافة من هنا.', 'Every row shown is demo data. Nothing can be added or deleted here.')}</p>
        </div>
      </div>`;
  };

  VO.views.denied = function () {
    return `<div class="card"><h3>${T('مش مسموح', 'Not allowed')}</h3><p class="muted">${T('الصفحة دي للمالك بس.', 'Owner only.')}</p><a class="btn" href="#/office">${T('رجوع للمكتب', 'Back to office')}</a></div>`;
  };

  /* ---------- office ---------- */

  /* ---------- login ---------- */
  VO.views.login = function () {
    const s = VO.state;
    return `<div style="min-height:100vh;display:flex;flex-direction:column"><div class="demo-banner">${T('نسخة تجريبية ببيانات ديمو — مش للبيانات الحقيقية بعد', 'Demo build with sample data — not for real data yet')}</div><div style="flex:1;display:grid;place-items:center;padding:20px">
      <div class="card" style="max-width:430px;width:100%;padding:22px">
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">
          <div class="logo">م</div>
          <div><div style="font-weight:900;font-size:17px">${T('مكتب مهم', 'Mahim Office')}</div>
          <div class="muted">${T('المكتب الافتراضي — دخول بالكود', 'Virtual office — sign in with a code')}</div></div>
        </div>
        ${s.online ? '' : `<div class="banner bad">${T('مفيش اتصال بقاعدة البيانات. اللي هتعدله هيحفظ في المتصفح بس.', 'No database connection. Changes are saved in this browser only.')}</div>`}
        <div class="banner bad">${T('النسخة دي للعرض بس — مفيش دخول ولا تعديل. الدخول الحقيقي هيتفتح بعد ما يبقى فيه تسجيل دخول آمن.', 'View-only demo — no sign-in or editing. Real sign-in opens once secure auth is in place.')}</div>
      </div></div></div>`;
  };

  VO.views.settingsRO = function () {
    const s = VO.state;
    const conn = [
      { n: 'Google Calendar', d: T('قراءة مواعيد الفريق', 'team calendar') },
      { n: 'Gmail', d: T('متابعة الإيميلات', 'email follow-up') },
      { n: 'n8n', d: T('أتمتة الحلقات', 'automation loops') }
    ];
    return `<div class="h1">${T('الإعدادات', 'Settings')}</div>
      <p class="sub">${T('النسخة التجريبية للعرض فقط — مفيش أي تعديل أو حفظ من المتصفح.', 'Demo build is view-only — nothing can be edited or saved from the browser.')}</p>
      <div class="banner ok" style="margin-top:12px">${T('قاعدة البيانات مقفولة للكتابة على السيرفر: القراءة بس متاحة.', 'The database refuses every write at the server; reads only.')}</div>
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>${T('الشركة', 'Company')}</h3>
          <p class="muted">${esc((s.settings && s.settings.company_name) || '')} · ${esc((s.settings && s.settings.company2) || '')}</p>
        </div>
        <div class="card"><h3>${T('التوصيلات', 'Connections')}</h3>
          <div class="grid" style="gap:8px;margin-top:8px">${conn.map((c) => `<div class="spread"><div><b>${c.n}</b><div class="muted">${c.d}</div></div><span class="badge b-grey">${T('غير متوصل', 'Not connected')}</span></div>`).join('')}</div>
        </div>
        <div class="card"><h3>${T('البيانات', 'Data')}</h3>
          <p class="muted">${T('كل الصفوف المعروضة داتا ديمو معلّمة «ديمو». مفيش حذف ولا إضافة من هنا.', 'Every row shown is demo data. Nothing can be added or deleted here.')}</p>
        </div>
      </div>`;
  };

  VO.views.denied = function () {
    return `<div class="card"><h3>${T('مش مسموح', 'Not allowed')}</h3><p class="muted">${T('الصفحة دي للمالك بس.', 'Owner only.')}</p><a class="btn" href="#/office">${T('رجوع للمكتب', 'Back to office')}</a></div>`;
  };

  /* ---------- office ---------- */
  VO.views.office = function () {
    const s = VO.state;
    let mode = '3d';
    try { mode = localStorage.getItem('vo-view') || (window.innerWidth < 860 ? '2d' : '3d'); } catch (e) { mode = window.innerWidth < 860 ? '2d' : '3d'; }
    const b = VO.badges();
    const zones = s.depts.map((d) => {
      const ppl = s.people.filter((p) => p.dept_id === d.id);
      const ts = VO.visibleTasks().filter((t) => t.dept_id === d.id && t.status !== 'done');
      return `<div class="zone" style="border-top-color:${esc(d.color)}" data-act="dept" data-id="${esc(d.id)}">
        <div class="zt">${esc(d.name)}</div>
        <div class="zc">${ppl.length} ${T('عضو', 'people')} · ${ts.length} ${T('مهمة مفتوحة', 'open tasks')}</div>
        <div class="dots">${ppl.map((p) => `<span class="dot" style="background:${esc(p.color)}" title="${esc(p.name)}">${esc(VO.initials(p.name))}</span>`).join('') || '<span class="muted">—</span>'}</div>
      </div>`;
    }).join('');

    return `
    <div class="spread" style="margin-bottom:10px">
      <div><div class="h1">${T('المكتب', 'Office')}</div>
        <p class="sub">${T('دوس على أي شخص أو قسم عشان تتابع شغله وتدير مهامه.', 'Tap a person or a department to follow their work and manage tasks.')}</p></div>
      <div class="seg" data-act="mode">
        <button class="${mode === '3d' ? 'on' : ''}" data-mode="3d">3D</button>
        <button class="${mode === '2d' ? 'on' : ''}" data-mode="2d">2D</button>
      </div>
    </div>
    <div class="row" style="margin-bottom:12px">
      <span class="chip">${T('متأخر', 'Late')}: ${b.over}</span>
      <span class="chip">${T('النهاردة', 'Today')}: ${b.due}</span>
      <span class="chip">${T('مستني قرارك', 'Waiting on you')}: ${b.wait}</span>
      <span class="chip">${s.people.length} ${T('شخص', 'people')}</span>
      <span class="chip">${s.tasks.filter((t) => t.status !== 'done').length} ${T('مهمة مفتوحة', 'open tasks')}</span>
    </div>
    ${mode === '3d' ? `
    <div class="office-shell" id="officeShell">
      <canvas id="scene"></canvas>
      <div class="office-overlay">
        <div class="tl">
          <div class="glass">${T('اسحب للف/Drag to rotate', 'Drag to rotate')} · ${T('دوس على شخص', 'tap a person')}</div>
        </div>
        <div class="tr">
          <button class="glass btnlike" data-act="zoom" data-dir="in">＋</button>
          <button class="glass btnlike" data-act="zoom" data-dir="out">－</button>
          <button class="glass btnlike" data-act="reset3d">⟳</button>
        </div>
        <div class="bl">
          <button class="glass btnlike" data-act="board">🗂 ${T('بورد المهام', 'Task board')}</button>
          <button class="glass btnlike" data-act="today">☀️ ${T('النهاردة', 'Today')}</button>
          ${s.depts.map((d) => `<button class="glass btnlike" data-act="dept" data-id="${esc(d.id)}"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(d.color)}"></span> ${esc(d.name)}</button>`).join('')}
        </div>
      </div>
    </div>` : `
    <div class="card" style="padding:10px"><div class="map2d grid g3">${zones}</div></div>`}
    <div class="card" style="margin-top:12px">
      <div class="spread"><h3 style="margin:0">${T('الفريق', 'Team')}</h3><a class="btn sm" href="#/team">${T('الكل', 'All')}</a></div>
      <div class="grid g2" style="margin-top:10px">${s.people.filter((p) => p.kind !== 'owner').slice(0, 6).map((p) => VO.partials.personRow(p)).join('')}</div>
    </div>`;
  };

  /* ---------- today ---------- */
  VO.views.today = function () {
    const t = VO.today();
    const list = VO.visibleTasks();
    const late = list.filter((x) => x.status !== 'done' && x.due_date && x.due_date < t);
    const due = list.filter((x) => x.status !== 'done' && x.due_date === t);
    const wait = list.filter((x) => x.status !== 'done' && x.waiting_owner);
    const next = list.filter((x) => x.status !== 'done' && x.due_date && x.due_date > t).slice(0, 6);
    const block = (title, arr, cls) => `<div class="card">
      <div class="spread"><h3 style="margin:0">${title}</h3><span class="badge ${cls}">${arr.length}</span></div>
      <div class="grid" style="margin-top:10px;gap:8px">${arr.length ? arr.map((x) => VO.partials.taskCard(x)).join('') : `<div class="empty">${T('مفيش حاجة هنا', 'Nothing here')}</div>`}</div></div>`;
    return `<div class="h1">${T('النهاردة', 'Today')}</div>
      <p class="sub" style="margin-bottom:12px">${VO.fmtDate(t)} · ${T('نظرة سريعة على اللي متأخر واللي مستني قرارك.', 'What is late and what is waiting on you.')}</p>
      <div class="grid g3">
        ${block('<span style="color:#d93025">●</span> ' + T('متأخر', 'Late'), late, 'b-red')}
        ${block('<span style="color:#e37400">●</span> ' + T('مستحق النهاردة', 'Due today'), due, 'b-amber')}
        ${block('<span style="color:#8430ce">●</span> ' + T('مستني قرار المالك', 'Waiting on owner'), wait, 'b-violet')}
      </div>
      <div class="grid" style="margin-top:12px">${block('<span style="color:#1a73e8">●</span> ' + T('اللي جاي', 'Coming up'), next, 'b-grey')}</div>`;
  };

  /* ---------- tasks ---------- */
  VO.views.tasks = function () {
    const s = VO.state;
    const f = s.filters || (s.filters = { dept: '', owner: '', project: '' });
    let list = VO.visibleTasks();
    if (f.dept) list = list.filter((t) => t.dept_id === f.dept);
    if (f.owner) list = list.filter((t) => t.owner_id === f.owner);
    if (f.project) list = list.filter((t) => t.project_id === f.project);
    const cols = ['new', 'working', 'review', 'done'].map((st) => {
      const arr = list.filter((t) => t.status === st);
      return `<div class="col"><h5><span>${T(VO.STATUS[st].ar, VO.STATUS[st].en)}</span><span>${arr.length}</span></h5>
        <div class="stack">${arr.map((t) => VO.partials.taskCard(t)).join('') || `<div class="empty">—</div>`}</div></div>`;
    }).join('');
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
    return `<div class="spread">
      <div><div class="h1">${T('المهام', 'Tasks')}</div><p class="sub">${T('اسحب الشغل بين الحالات من كارت المهمة.', 'Open a card to change status or hand it over.')}</p></div>
      ${VO.isOwner() ? `<button class="btn pri" data-act="newtask">＋ ${T('مهمة', 'Task')}</button>` : ''}
    </div>
    <div class="card" style="margin:12px 0;padding:10px">
      <div class="row">
        <select class="i" style="max-width:200px" data-act="filter" data-k="dept">
          <option value="">${T('كل الأقسام', 'All departments')}</option>
          ${s.depts.map((d) => opt(d.id, d.name, f.dept)).join('')}
        </select>
        <select class="i" style="max-width:200px" data-act="filter" data-k="owner">
          <option value="">${T('كل المسؤولين', 'All owners')}</option>
          ${s.people.map((p) => opt(p.id, p.name, f.owner)).join('')}
        </select>
        <select class="i" style="max-width:200px" data-act="filter" data-k="project">
          <option value="">${T('كل المشاريع', 'All projects')}</option>
          ${s.projects.map((p) => opt(p.id, p.name, f.project)).join('')}
        </select>
      </div>
    </div>
    <div class="kan">${cols}</div>`;
  };

  /* ---------- team ---------- */
  VO.views.team = function () {
    const s = VO.state;
    const groups = [
      { k: 'owner', t: T('المالك', 'Owner') },
      { k: 'ai', t: T('وكلاء AI', 'AI agents') },
      { k: 'human', t: T('موظفين بحساب', 'Team members with accounts') },
      { k: 'demo', t: T('ديمو', 'Demo people') }
    ];
    return `<div class="spread">
      <div><div class="h1">${T('الفريق', 'Team')}</div><p class="sub">${T('كل واحد هنا متعلم عليه: مالك، وكيل AI، موظف بحساب، أو ديمو.', 'Everyone is labelled: owner, AI agent, member with an account, or demo.')}</p></div>
      ${VO.isOwner() ? `<button class="btn pri" data-act="newperson">＋ ${T('عضو', 'Person')}</button>` : ''}
    </div>
    ${groups.map((g) => {
      const arr = s.people.filter((p) => p.kind === g.k);
      if (!arr.length) return '';
      return `<h3 style="margin:16px 0 8px;font-size:14px;color:#5f6368">${g.t} (${arr.length})</h3>
        <div class="grid g2">${arr.map((p) => VO.partials.personRow(p)).join('')}</div>`;
    }).join('')}
    <div class="card" style="margin-top:16px">
      <h3>${T('الأقسام', 'Departments')}</h3>
      <div class="row" style="margin-top:8px">${s.depts.map((d) => `<a class="btn sm" href="#/dept/${esc(d.id)}"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${esc(d.color)}"></span> ${esc(d.name)}</a>`).join('')}</div>
    </div>`;
  };

  /* ---------- person ---------- */
  VO.views.person = function (id) {
    const p = VO.person(id);
    if (!p) return `<div class="empty">${T('مش موجود', 'Not found')}</div>`;
    const d = VO.dept(p.dept_id);
    const mine = VO.state.tasks.filter((t) => t.owner_id === p.id);
    const open = mine.filter((t) => t.status !== 'done');
    const ev = VO.state.events.filter((e) => (e.actor && p.name && e.actor === p.name) || e.to_owner === p.id || e.from_owner === p.id).slice(0, 8);
    const canEdit = VO.isOwner();
    return `<div class="spread"><div class="row">
        ${VO.partials.avatar(p, 60)}
        <div><div class="h1" style="margin:0">${esc(p.name)} ${VO.partials.kindBadge(p.kind)} ${VO.partials.demoBadge(p)}</div>
        <p class="sub">${esc(p.title || '')}${d ? ' · ' + esc(d.name) : ''}</p></div>
      </div>
      <div class="row">
        ${canEdit ? `<button class="btn" data-act="presence" data-id="${esc(p.id)}">${p.presence === 'present' ? T('علّمه غايب', 'Set away') : T('علّمه موجود', 'Set present')}</button>
        <button class="btn" data-act="editperson" data-id="${esc(p.id)}">${T('تعديل', 'Edit')}</button>` : ''}
        <a class="btn" href="#/team">${T('رجوع', 'Back')}</a>
      </div></div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><div class="kpi"><span class="n">${open.length}</span><span class="l">${T('مهام مفتوحة', 'open tasks')}</span></div></div>
      <div class="card"><div class="kpi ok"><span class="n">${mine.filter((t) => t.status === 'done').length}</span><span class="l">${T('خلصت', 'done')}</span></div></div>
      <div class="card"><div class="kpi ${p.presence === 'present' ? 'ok' : ''}"><span class="n">${p.presence === 'present' ? T('موجود', 'In') : T('غايب', 'Away')}</span><span class="l">${T('التواجد (يدوي)', 'presence (manual)')}</span></div></div>
    </div>
    <div class="card" style="margin-top:12px"><h3>${T('المسؤوليات', 'Responsibilities')}</h3><p class="muted">${esc(p.responsibilities || T('مفيش مسؤوليات مسجلة', 'none recorded'))}</p></div>
    <div class="card" style="margin-top:12px"><h3>${T('المهام الحالية', 'Current tasks')}</h3>
      <div class="grid" style="margin-top:8px;gap:8px">${open.length ? open.map((t) => VO.partials.taskCard(t)).join('') : `<div class="empty">${T('مفيش مهام مفتوحة', 'No open tasks')}</div>`}</div></div>
    <div class="card" style="margin-top:12px"><h3>${T('آخر تحديث', 'Last updates')}</h3>
      ${ev.length ? `<div class="grid" style="gap:6px;margin-top:8px">${ev.map((e) => `<div class="muted">• ${esc(e.note || e.kind)} <span style="opacity:.7">— ${VO.fmtTime(e.created_at)}</span></div>`).join('')}</div>` : `<p class="muted">${T('مفيش تحديثات مسجلة', 'No updates recorded')}</p>`}</div>`;
  };

  /* ---------- department ---------- */
  VO.views.dept = function (id) {
    const d = VO.dept(id);
    if (!d) return `<div class="empty">${T('القسم مش موجود', 'Department not found')}</div>`;
    const ppl = VO.state.people.filter((p) => p.dept_id === d.id);
    const ts = VO.visibleTasks().filter((t) => t.dept_id === d.id);
    const open = ts.filter((t) => t.status !== 'done');
    return `<div class="spread"><div>
        <div class="h1" style="margin:0"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${esc(d.color)}"></span> ${esc(d.name)}</div>
        <p class="sub">${ppl.length} ${T('عضو', 'people')} · ${open.length} ${T('مهمة مفتوحة', 'open tasks')}</p></div>
      <div class="row">${VO.isOwner() ? `<button class="btn pri" data-act="newtask" data-dept="${esc(d.id)}">＋ ${T('مهمة للقسم', 'Task for dept')}</button>` : ''}
      <a class="btn" href="#/office">${T('المكتب', 'Office')}</a></div></div>
    <div class="grid g2" style="margin-top:12px">${ppl.map((p) => VO.partials.personRow(p)).join('') || `<div class="empty">${T('مفيش أعضاء', 'No people')}</div>`}</div>
    <div class="card" style="margin-top:12px"><h3>${T('مهام القسم', 'Department tasks')}</h3>
      <div class="grid" style="margin-top:8px;gap:8px">${ts.length ? ts.map((t) => VO.partials.taskCard(t, { showOutput: true })).join('') : `<div class="empty">${T('مفيش مهام', 'No tasks')}</div>`}</div></div>`;
  };

  /* ---------- leads ---------- */
  VO.views.leads = function () {
    const s = VO.state;
    const rows = s.leads.map((l) => {
      const p = VO.person(l.owner_id);
      return `<tr data-act="lead" data-id="${esc(l.id)}" style="cursor:pointer">
        <td><b>${esc(l.name)}</b> ${VO.partials.demoBadge(l)}<div class="muted">${esc(l.company || '')}</div></td>
        <td><span class="badge b-blue">${esc(l.stage || '')}</span></td>
        <td>${VO.fmtDate(l.last_contact)}</td>
        <td>${esc(l.next_step || '')}<div class="muted">${VO.fmtDate(l.next_step_date)}</div></td>
        <td>${l.value ? Number(l.value).toLocaleString('en-US') + ' EGP' : '—'}</td>
        <td>${p ? esc(p.name) : '—'}</td></tr>`;
    }).join('');
    return `<div class="spread"><div><div class="h1">${T('العملاء المحتملون', 'Leads')}</div>
      <p class="sub">${T('المرحلة، آخر تواصل، والخطوة الجاية بتاريخها.', 'Stage, last contact, next step with a date.')}</p></div>
      <button class="btn pri" data-act="newlead">＋ ${T('عميل', 'Lead')}</button></div>
    <div class="card" style="margin-top:12px;overflow:auto">
      <table class="tbl"><thead><tr>
        <th>${T('الاسم', 'Name')}</th><th>${T('المرحلة', 'Stage')}</th><th>${T('آخر تواصل', 'Last contact')}</th>
        <th>${T('الخطوة الجاية', 'Next step')}</th><th>${T('القيمة', 'Value')}</th><th>${T('المسؤول', 'Owner')}</th>
      </tr></thead><tbody>${rows || `<tr><td colspan="6"><div class="empty">${T('مفيش عملاء', 'No leads')}</div></td></tr>`}</tbody></table>
    </div>
    <p class="muted" style="margin-top:10px">${T('السجل ده بيختفي من الناف بار لو مش محتاجه — من الإعدادات.', 'You can hide this section from Settings.')}</p>`;
  };

  /* ---------- client portal ---------- */
  VO.views.client = function () {
    const me = VO.state.me || {};
    const pr = VO.project(me.projectId);
    if (!pr) return `<div class="empty">${T('المشروع مش موجود', 'Project not found')}</div>`;
    const ts = VO.state.tasks.filter((t) => t.project_id === pr.id);
    const done = ts.filter((t) => t.status === 'done');
    return `<div class="h1">${esc(pr.name)}</div>
      <p class="sub">${T('بوابة العميل — بتشوف مشروعك ومخرجاته بس.', 'Client portal — only your project and its outputs.')}</p>
      <div class="grid g3" style="margin-top:12px">
        <div class="card"><div class="kpi"><span class="n">${ts.length}</span><span class="l">${T('بنود الشغل', 'work items')}</span></div></div>
        <div class="card"><div class="kpi ok"><span class="n">${done.length}</span><span class="l">${T('خلصت', 'delivered')}</span></div></div>
        <div class="card"><div class="kpi warn"><span class="n">${ts.length - done.length}</span><span class="l">${T('شغال عليها', 'in progress')}</span></div></div>
      </div>
      <div class="card" style="margin-top:12px"><h3>${T('بنود الشغل والمخرجات', 'Work items and outputs')}</h3>
        <div class="grid" style="gap:8px;margin-top:8px">${ts.map((t) => `<div class="task">
          <div class="tt">${esc(t.title)}</div>
          <div class="meta">${VO.partials.statusBadge(t.status)} ${VO.partials.dueBadge(t)}</div>
          <div class="muted">🎯 ${esc(t.required_output || '—')}</div></div>`).join('') || `<div class="empty">${T('لسه مفيش بنود', 'No items yet')}</div>`}</div></div>
      <button class="btn" style="margin-top:12px" data-act="logout">${T('خروج', 'Sign out')}</button>`;
  };

  /* ---------- settings ---------- */
  VO.views.settings = function () {
    if (VO.READONLY) return VO.views.settingsRO();
    const s = VO.state;
    const demoCount = s.tasks.filter((t) => t.is_demo).length + s.people.filter((p) => p.is_demo).length;
    const conn = [
      { n: 'Google Calendar', d: T('قراءة مواعيد الفريق', 'team calendar'), on: false },
      { n: 'Gmail', d: T('متابعة الإيميلات', 'email follow-up'), on: false },
      { n: 'n8n', d: T('أتمتة الحلقات', 'automation loops'), on: false }
    ];
    return `<div class="h1">${T('الإعدادات', 'Settings')}</div>
      <p class="sub">${T('كل حاجة هنا بتتحفظ في قاعدة البيانات فورًا.', 'Everything here saves to the database immediately.')}</p>
      ${s.online ? `<div class="banner ok" style="margin-top:12px">${T('متوصل بقاعدة البيانات — التعديلات بتتحفظ على السيرفر.', 'Connected to the database — changes save on the server.')}</div>`
        : `<div class="banner bad" style="margin-top:12px">${T('مفيش اتصال بقاعدة البيانات — التعديلات بتتحفظ في المتصفح بس.', 'No database connection — changes are saved in this browser only.')} <span class="muted">${esc(s.error || '')}</span></div>`}
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>${T('الشركة', 'Company')}</h3>
          <label class="f"><span>${T('اسم الشركة', 'Company name')}</span><input class="i" id="co1" value="${esc(s.settings && s.settings.company_name || '')}"></label>
          <label class="f"><span>${T('اسم تاني', 'Second name')}</span><input class="i" id="co2" value="${esc(s.settings && s.settings.company2 || '')}"></label>
          <div class="actions" style="margin-top:10px"><button class="btn pri" data-act="savecompany">${T('حفظ', 'Save')}</button></div>
        </div>
        <div class="card"><h3>${T('الأمان', 'Security')}</h3>
          <p class="muted">${T('كود المالك بيفتح كل حاجة. غيّره من هنا.', 'The owner code unlocks everything. Change it here.')}</p>
          <label class="f"><span>${T('كود جديد', 'New owner code')}</span><input class="i" id="newcode" type="password" placeholder="••••••"></label>
        </div>
        <div class="card"><h3>${T('الأقسام', 'Departments')}</h3>
          <div class="row" style="margin-top:8px">${s.depts.map((d) => `<button class="btn sm" data-act="editdept" data-id="${esc(d.id)}"><span style="width:9px;height:9px;border-radius:50%;background:${esc(d.color)};display:inline-block"></span> ${esc(d.name)}</button>`).join('')}</div>
          <button class="btn sm" style="margin-top:10px" data-act="newdept">＋ ${T('قسم', 'Department')}</button>
        </div>
        <div class="card"><h3>${T('المشاريع والعملاء', 'Projects and clients')}</h3>
          <div class="grid" style="gap:6px;margin-top:8px">${s.projects.map((p) => `<div class="spread"><span>${esc(p.name)} ${VO.partials.demoBadge(p)}</span><button class="btn sm" data-act="editproject" data-id="${esc(p.id)}">${T('كود العميل', 'client code')}</button></div>`).join('')}</div>
          <button class="btn sm" style="margin-top:10px" data-act="newproject">＋ ${T('مشروع', 'Project')}</button>
        </div>
        <div class="card"><h3>${T('التوصيلات', 'Connections')}</h3>
          <div class="grid" style="gap:8px;margin-top:8px">${conn.map((c) => `<div class="spread"><div><b>${c.n}</b><div class="muted">${c.d}</div></div>
            <button class="btn sm" disabled title="${T('مش متوصل', 'Not connected')}">${T('غير متوصل', 'Not connected')}</button></div>`).join('')}</div>
          <p class="muted" style="margin-top:8px">${T('الأزرار دي معطّلة عن قصد: مفيش توصيل حقيقي لسه، والتطبيق مش بيدّعي إنه بيقرأ أو بيبعت.', 'Disabled on purpose: nothing is connected, and the app never claims it read or sent anything.')}</p>
        </div>
        <div class="card"><h3>${T('البيانات', 'Data')}</h3>
          <p class="muted">${T('داتا الديمو:', 'Demo rows:')} ${demoCount}</p>
          <div class="row" style="margin-top:8px">
            <button class="btn" data-act="export">${T('تنزيل نسخة JSON', 'Export JSON')}</button>
            <button class="btn danger" data-act="cleardemo">${T('امسح الداتا الديمو', 'Delete demo data')}</button>
          </div>
          <div class="row" style="margin-top:12px"><button class="btn" data-act="logout">${T('خروج', 'Sign out')}</button></div>
        </div>
      </div>`;
  };
})();
