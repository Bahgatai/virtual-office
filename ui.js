/* ui.js — actions, sheets, modals */
(function () {
  const VO = window.VO;
  const T = (a, e) => VO.T(a, e);
  const esc = VO.esc;
  const $ = (s) => document.querySelector(s);

  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.hidden = true), ms || 2400);
  }
  VO.toast = toast;

  function modal(html) {
    const m = $('#modal');
    m.innerHTML = `<div class="box">${html}</div>`;
    m.hidden = false;
    m.onclick = (e) => { if (e.target === m) closeModal(); };
  }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
  VO.closeModal = closeModal;
  function confirmBox(title, text, okLabel, onOk) {
    modal(`<h3>${esc(title)}</h3><p class="muted">${esc(text)}</p>
      <div class="actions"><button class="btn pri" id="okbtn">${esc(okLabel)}</button><button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
    $('#okbtn').onclick = async () => { closeModal(); await onOk(); };
  }

  const sheet = (html) => {
    const s = $('#sheet');
    s.innerHTML = `<button class="iconbtn close" data-act="closesheet">✕</button>${html}`;
    s.hidden = false;
  };
  function closeSheet() { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }

  /* ---------- data helpers ---------- */
  async function patch(table, id, body) {
    const s = VO.state;
    const arr = s[tableKey(table)];
    const i = arr.findIndex((x) => x.id === id);
    if (i >= 0) Object.assign(arr[i], body);
    if (s.online) {
      try { await VO.db.patch(table, id, body); } catch (e) { toast(T('مشكلة في الحفظ: ', 'Save failed: ') + e.message, 4000); }
    }
    VO.render();
  }
  async function insert(table, row) {
    const s = VO.state;
    if (s.online) {
      try {
        const out = await VO.db.insert(table, [row]);
        if (out && out[0]) row = out[0];
      } catch (e) { toast(T('مشكلة في الحفظ: ', 'Save failed: ') + e.message, 4000); }
    }
    s[tableKey(table)].unshift(row);
    VO.render();
    return row;
  }
  async function remove(table, id) {
    const s = VO.state;
    s[tableKey(table)] = s[tableKey(table)].filter((x) => x.id !== id);
    if (s.online) { try { await VO.db.del(table, 'id=eq.' + encodeURIComponent(id)); } catch (e) { toast(T('مشكلة في الحذف: ', 'Delete failed: ') + e.message, 4000); } }
    VO.render();
  }
  function tableKey(t) {
    return { vo_departments: 'depts', vo_people: 'people', vo_projects: 'projects', vo_tasks: 'tasks', vo_task_events: 'events', vo_leads: 'leads', vo_settings: 'settings' }[t];
  }

  function logEvent(ev) {
    const row = Object.assign({ id: VO.uid('ev'), created_at: new Date().toISOString(), is_demo: false }, ev);
    VO.state.events.unshift(row);
    if (VO.state.online) VO.db.insert('vo_task_events', [row]).catch((e) => console.warn(e.message));
  }

  /* ---------- task sheet ---------- */
  function openTask(id) {
    const t = VO.state.tasks.find((x) => x.id === id);
    if (!t) return;
    const p = VO.person(t.owner_id), d = VO.dept(t.dept_id), pr = VO.project(t.project_id);
    const evs = VO.state.events.filter((e) => e.task_id === t.id);
    const peopleOpts = (cur) => VO.state.people.map((x) => `<option value="${esc(x.id)}" ${cur === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const deptOpts = (cur) => VO.state.depts.map((x) => `<option value="${esc(x.id)}" ${cur === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    sheet(`
      <h3 style="margin:0 0 4px;font-size:17px">${esc(t.title)}</h3>
      <div class="row" style="margin:6px 0 10px">${VO.partials.statusBadge(t.status)} ${VO.partials.dueBadge(t)} ${VO.partials.demoBadge(t)}</div>
      <div class="card tight" style="background:#fafbfc">
        <div class="muted">${T('المسؤول', 'Owner')}: <b>${esc(p ? p.name : '—')}</b> · ${T('القسم', 'Dept')}: <b>${esc(d ? d.name : '—')}</b> · ${T('المشروع', 'Project')}: <b>${esc(pr ? pr.name : '—')}</b></div>
        <div class="muted" style="margin-top:4px">${T('الاستحقاق', 'Due')}: <b>${VO.fmtDate(t.due_date)}</b></div>
        <div class="muted" style="margin-top:4px">${T('المخرج المطلوب', 'Required output')}: ${esc(t.required_output || '—')}</div>
        ${t.notes ? `<div class="muted" style="margin-top:4px">${T('ملاحظات', 'Notes')}: ${esc(t.notes)}</div>` : ''}
      </div>
      <div style="margin-top:14px"><b style="font-size:13px">${T('الحالة', 'Status')}</b>
        <div class="row" style="margin-top:6px">${['new', 'working', 'review', 'done'].map((st) => `<button class="btn sm ${t.status === st ? 'pri' : ''}" data-act="setstatus" data-id="${esc(t.id)}" data-st="${st}">${T(VO.STATUS[st].ar, VO.STATUS[st].en)}</button>`).join('')}</div>
      </div>
      <div style="margin-top:14px"><b style="font-size:13px">${T('تحويل لقسم تاني', 'Hand over to another department')}</b>
        <div class="frow">
          <label class="f"><span>${T('القسم الجديد', 'New department')}</span><select class="i" id="td">${deptOpts(t.dept_id)}</select></label>
          <label class="f"><span>${T('اللي هيمسكها', 'Next owner')}</span><select class="i" id="tp">${peopleOpts(t.owner_id)}</select></label>
        </div>
        <label class="f"><span>${T('سلّم إيه؟', 'What is handed over?')}</span><input class="i" id="tnote" placeholder="${T('مثال: المحتوى جاهز، الدور على التصميم', 'e.g. content ready, design next')}"></label>
        <div class="actions" style="margin-top:10px"><button class="btn grn" data-act="handoff" data-id="${esc(t.id)}">${T('سلّم', 'Hand over')}</button></div>
      </div>
      <div style="margin-top:16px"><b style="font-size:13px">${T('سجل الحركة', 'History')}</b>
        <div class="grid" style="gap:6px;margin-top:6px">${evs.length ? evs.map((e) => `<div class="muted">• <b>${esc(e.actor || '—')}</b> ${e.kind === 'handoff' ? T('سلّم', 'handed over') + ' ' + esc((VO.dept(e.from_dept) || {}).name || '') + ' → ' + esc((VO.dept(e.to_dept) || {}).name || '') : T('حدّث الحالة', 'updated status')} ${e.note ? '· ' + esc(e.note) : ''} <span style="opacity:.7">— ${VO.fmtTime(e.created_at)}</span></div>`).join('') : `<div class="muted">${T('مفيش حركة مسجلة', 'No history yet')}</div>`}</div>
      </div>
      ${VO.isOwner() ? `<div class="row" style="margin-top:16px"><button class="btn" data-act="edittask" data-id="${esc(t.id)}">${T('تعديل', 'Edit')}</button>
        <button class="btn danger" data-act="deltask" data-id="${esc(t.id)}">${T('حذف', 'Delete')}</button></div>` : ''}
    `);
  }

  /* ---------- forms ---------- */
  function taskForm(t, presetDept) {
    const s = VO.state;
    const isNew = !t;
    t = t || { id: VO.uid('t'), title: '', project_id: s.projects[0] && s.projects[0].id, owner_id: s.people[0] && s.people[0].id, dept_id: presetDept || (s.depts[0] && s.depts[0].id), due_date: VO.today(), status: 'new', priority: 'med', required_output: '', waiting_owner: false };
    modal(`<h3>${isNew ? T('مهمة جديدة', 'New task') : T('تعديل المهمة', 'Edit task')}</h3>
      <label class="f"><span>${T('العنوان', 'Title')}</span><input class="i" id="ftitle" value="${esc(t.title)}"></label>
      <div class="frow">
        <label class="f"><span>${T('المشروع', 'Project')}</span><select class="i" id="fproj">${s.projects.map((p) => `<option value="${esc(p.id)}" ${t.project_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="f"><span>${T('القسم', 'Department')}</span><select class="i" id="fdept">${s.depts.map((d) => `<option value="${esc(d.id)}" ${t.dept_id === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
      </div>
      <div class="frow">
        <label class="f"><span>${T('المسؤول عن التسليم', 'Accountable owner')}</span><select class="i" id="fowner">${s.people.map((p) => `<option value="${esc(p.id)}" ${t.owner_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="f"><span>${T('تاريخ الاستحقاق', 'Due date')}</span><input class="i" id="fdue" type="date" value="${esc(t.due_date || '')}"></label>
      </div>
      <div class="frow">
        <label class="f"><span>${T('الحالة', 'Status')}</span><select class="i" id="fstatus">${Object.keys(VO.STATUS).map((k) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${T(VO.STATUS[k].ar, VO.STATUS[k].en)}</option>`).join('')}</select></label>
        <label class="f"><span>${T('الأولوية', 'Priority')}</span><select class="i" id="fpri">${[['high', T('عالية', 'High')], ['med', T('متوسطة', 'Medium')], ['low', T('منخفضة', 'Low')]].map(([k, l]) => `<option value="${k}" ${t.priority === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <label class="f"><span>${T('المخرج المطلوب', 'Required output')}</span><input class="i" id="fout" value="${esc(t.required_output || '')}"></label>
      <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="fwait" ${t.waiting_owner ? 'checked' : ''}> <span style="margin:0">${T('مستني قرار المالك', 'Waiting on owner decision')}</span></label>
      <div class="actions"><button class="btn pri" data-act="savetask" data-id="${esc(t.id)}" data-new="${isNew ? 1 : 0}">${T('حفظ', 'Save')}</button><button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
  }

  function personForm(p) {
    const s = VO.state;
    const isNew = !p;
    p = p || { id: VO.uid('p'), name: '', title: '', dept_id: s.depts[0] && s.depts[0].id, kind: 'human', presence: 'away', color: '#1a73e8', responsibilities: '' };
    modal(`<h3>${isNew ? T('عضو جديد', 'New person') : T('تعديل العضو', 'Edit person')}</h3>
      <div class="frow">
        <label class="f"><span>${T('الاسم', 'Name')}</span><input class="i" id="pn" value="${esc(p.name)}"></label>
        <label class="f"><span>${T('المسمى', 'Title')}</span><input class="i" id="pt" value="${esc(p.title || '')}"></label>
      </div>
      <div class="frow">
        <label class="f"><span>${T('القسم', 'Department')}</span><select class="i" id="pd">${s.depts.map((d) => `<option value="${esc(d.id)}" ${p.dept_id === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
        <label class="f"><span>${T('النوع', 'Type')}</span><select class="i" id="pk">
          ${[['human', T('موظف بحساب', 'Member with account')], ['ai', T('وكيل AI', 'AI agent')], ['demo', T('ديمو', 'Demo')]].map(([k, l]) => `<option value="${k}" ${p.kind === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select></label>
      </div>
      <label class="f"><span>${T('المسؤوليات', 'Responsibilities')}</span><textarea class="i" id="pr">${esc(p.responsibilities || '')}</textarea></label>
      <label class="f"><span>${T('اللون', 'Colour')}</span><input class="i" id="pc" type="color" value="${esc(p.color || '#1a73e8')}" style="height:44px;padding:4px"></label>
      <label class="f"><span>${T('كود دخول العضو (اختياري)', 'Member access code (optional)')}</span><input class="i" id="pcode" placeholder="${T('سيبه فاضي لو مش عايز كود', 'leave empty for no code')}"></label>
      <div class="actions"><button class="btn pri" data-act="saveperson" data-id="${esc(p.id)}" data-new="${isNew ? 1 : 0}">${T('حفظ', 'Save')}</button>
        ${!isNew ? `<button class="btn danger" data-act="delperson" data-id="${esc(p.id)}">${T('حذف', 'Delete')}</button>` : ''}
        <button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
  }

  function deptForm(d) {
    const isNew = !d;
    d = d || { id: VO.uid('dep'), name: '', name_en: '', color: '#1a73e8' };
    modal(`<h3>${isNew ? T('قسم جديد', 'New department') : T('تعديل القسم', 'Edit department')}</h3>
      <div class="frow">
        <label class="f"><span>${T('الاسم', 'Name')}</span><input class="i" id="dn" value="${esc(d.name)}"></label>
        <label class="f"><span>${T('الاسم بالإنجليزي', 'English name')}</span><input class="i" id="dne" value="${esc(d.name_en || '')}"></label>
      </div>
      <label class="f"><span>${T('اللون', 'Colour')}</span><input class="i" id="dc" type="color" value="${esc(d.color)}" style="height:44px;padding:4px"></label>
      <div class="actions"><button class="btn pri" data-act="savedept" data-id="${esc(d.id)}" data-new="${isNew ? 1 : 0}">${T('حفظ', 'Save')}</button>
        ${!isNew ? `<button class="btn danger" data-act="deldept" data-id="${esc(d.id)}">${T('حذف', 'Delete')}</button>` : ''}
        <button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
  }

  function projectForm(p) {
    const isNew = !p;
    p = p || { id: VO.uid('pr'), name: '', client_name: '', status: 'active', color: '#1a73e8', client_code_hash: null };
    modal(`<h3>${isNew ? T('مشروع جديد', 'New project') : T('تعديل المشروع', 'Edit project')}</h3>
      <label class="f"><span>${T('اسم المشروع', 'Project name')}</span><input class="i" id="prn" value="${esc(p.name)}"></label>
      <label class="f"><span>${T('اسم العميل', 'Client name')}</span><input class="i" id="prc" value="${esc(p.client_name || '')}"></label>
      <label class="f"><span>${T('كود بوابة العميل', 'Client portal code')}</span><input class="i" id="prk" placeholder="${T('كود بيدخل بيه العميل يشوف مشروعه', 'code the client uses to see their project')}"></label>
      <div class="actions"><button class="btn pri" data-act="saveproject" data-id="${esc(p.id)}" data-new="${isNew ? 1 : 0}">${T('حفظ', 'Save')}</button><button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
  }

  function leadForm(l) {
    const s = VO.state;
    const isNew = !l;
    l = l || { id: VO.uid('l'), name: '', company: '', stage: 'تواصل أول', last_contact: VO.today(), next_step: '', next_step_date: VO.today(), value: 0, owner_id: s.people[0] && s.people[0].id };
    modal(`<h3>${isNew ? T('عميل محتمل جديد', 'New lead') : T('تعديل العميل', 'Edit lead')}</h3>
      <div class="frow">
        <label class="f"><span>${T('الاسم', 'Name')}</span><input class="i" id="ln" value="${esc(l.name)}"></label>
        <label class="f"><span>${T('الشركة', 'Company')}</span><input class="i" id="lc" value="${esc(l.company || '')}"></label>
      </div>
      <div class="frow">
        <label class="f"><span>${T('المرحلة', 'Stage')}</span><input class="i" id="ls" value="${esc(l.stage || '')}" list="stages">
          <datalist id="stages"><option value="تواصل أول"><option value="عرض سعر"><option value="تفاوض"><option value="اتفقنا"><option value="مؤجل"></datalist></label>
        <label class="f"><span>${T('القيمة المتوقعة', 'Expected value')}</span><input class="i" id="lv" type="number" value="${esc(l.value || 0)}"></label>
      </div>
      <div class="frow">
        <label class="f"><span>${T('آخر تواصل', 'Last contact')}</span><input class="i" id="ll" type="date" value="${esc(l.last_contact || '')}"></label>
        <label class="f"><span>${T('تاريخ الخطوة الجاية', 'Next step date')}</span><input class="i" id="ld" type="date" value="${esc(l.next_step_date || '')}"></label>
      </div>
      <label class="f"><span>${T('الخطوة الجاية', 'Next step')}</span><input class="i" id="lnx" value="${esc(l.next_step || '')}"></label>
      <label class="f"><span>${T('المسؤول', 'Owner')}</span><select class="i" id="lo">${s.people.map((p) => `<option value="${esc(p.id)}" ${l.owner_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <div class="actions"><button class="btn pri" data-act="savelead" data-id="${esc(l.id)}" data-new="${isNew ? 1 : 0}">${T('حفظ', 'Save')}</button>
        ${!isNew ? `<button class="btn danger" data-act="dellead" data-id="${esc(l.id)}">${T('حذف', 'Delete')}</button>` : ''}
        <button class="btn" data-act="closemodal">${T('إلغاء', 'Cancel')}</button></div>`);
  }

  /* ---------- click router ---------- */
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const id = el.dataset.id;
    const s = VO.state;

    // READONLY_BLOCK: this build never writes
    const WRITE_ACTS = ['setstatus', 'handoff', 'savetask', 'saveperson', 'delperson', 'savedept', 'deldept',
      'saveproject', 'savelead', 'dellead', 'savecompany', 'changecode', 'cleardemo', 'presence',
      'newtask', 'newperson', 'newdept', 'newproject', 'newlead', 'edittask', 'editperson', 'editdept',
      'editproject', 'setowner', 'login', 'logout'];
    if (VO.READONLY && WRITE_ACTS.includes(act)) {
      return toast(T('النسخة التجريبية للعرض فقط — التعديل مقفول', 'Demo build is view-only'), 2600);
    }
    if (act === 'closemodal') return closeModal();
    if (act === 'closesheet') return closeSheet();
    if (act === 'lang') {
      VO.lang = VO.lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem('vo-lang', VO.lang);
      document.documentElement.lang = VO.lang;
      document.documentElement.dir = VO.lang === 'ar' ? 'rtl' : 'ltr';
      return VO.render();
    }
    if (act === 'login') {
      const v = ($('#code') || {}).value || '';
      const r = await VO.login(v);
      if (!r.ok) return toast(r.error);
      closeSheet(); return VO.render();
    }
    if (act === 'setowner') {
      const a = ($('#ownercode') || {}).value || '', b = ($('#ownercode2') || {}).value || '';
      if (a.length < 6) return toast(T('الكود ٦ حروف على الأقل', 'At least 6 characters'));
      if (a !== b) return toast(T('الكودين مش زي بعض', 'Codes do not match'));
      if (!s.online) {
        s.settings.owner_code_hash = await VO.hash(a);
        VO.setSession({ kind: 'owner', personId: 'p-owner', name: T('المالك', 'Owner') });
        return VO.render();
      }
      await VO.setOwnerCode(a);
      return VO.render();
    }
    if (act === 'logout') { closeSheet(); return VO.logout(); }
    if (act === 'mode') {
      const m = el.dataset.mode;
      localStorage.setItem('vo-view', m);
      if (VO.Office3D) VO.Office3D.destroy();
      return VO.render();
    }
    if (act === 'zoom') return VO.Office3D && VO.Office3D.zoom(el.dataset.dir);
    if (act === 'reset3d') return VO.Office3D && VO.Office3D.reset();
    if (act === 'board') { location.hash = '#/tasks'; return; }
    if (act === 'today') { location.hash = '#/today'; return; }
    if (act === 'person') { location.hash = '#/person/' + id; return; }
    if (act === 'dept') { location.hash = '#/dept/' + id; return; }
    if (act === 'task') return openTask(id);
    if (act === 'newtask') return taskForm(null, el.dataset.dept);
    if (act === 'edittask') { const t = s.tasks.find((x) => x.id === id); return taskForm(t); }
    if (act === 'deltask') return confirmBox(T('حذف المهمة', 'Delete task'), T('مش هترجع تاني.', 'This cannot be undone.'), T('احذف', 'Delete'), async () => { closeSheet(); await remove('vo_tasks', id); });
    if (act === 'newperson') return personForm(null);
    if (act === 'editperson') { const p = VO.person(id); return personForm(p); }
    if (act === 'presence') {
      const p = VO.person(id);
      return patch('vo_people', id, { presence: p.presence === 'present' ? 'away' : 'present' });
    }
    if (act === 'newdept') return deptForm(null);
    if (act === 'editdept') { const d = VO.dept(id); return deptForm(d); }
    if (act === 'newproject') return projectForm(null);
    if (act === 'editproject') { const p = VO.project(id); return projectForm(p); }
    if (act === 'newlead') return leadForm(null);
    if (act === 'lead') { const l = s.leads.find((x) => x.id === id); return leadForm(l); }
    if (act === 'closemodal') return closeModal();

    if (act === 'setstatus') {
      const st = el.dataset.st;
      await patch('vo_tasks', id, { status: st, updated_at: new Date().toISOString() });
      logEvent({ task_id: id, kind: 'status', note: (VO.STATUS[st] || {}).ar, actor: (s.me || {}).name || '' });
      closeSheet(); return;
    }
    if (act === 'handoff') {
      const t = s.tasks.find((x) => x.id === id);
      const nd = $('#td').value, np = $('#tp').value, note = $('#tnote').value.trim();
      const fromDept = t.dept_id, fromOwner = t.owner_id;
      await patch('vo_tasks', id, { dept_id: nd, owner_id: np, status: t.status === 'done' ? 'working' : t.status, updated_at: new Date().toISOString() });
      logEvent({ task_id: id, kind: 'handoff', from_dept: fromDept, to_dept: nd, from_owner: fromOwner, to_owner: np, note: note || '', actor: (s.me || {}).name || '' });
      closeSheet();
      return toast(T('اتسجل التحويل', 'Handover recorded'));
    }
    if (act === 'savetask') {
      const isNew = el.dataset.new === '1';
      const body = {
        title: $('#ftitle').value.trim(), project_id: $('#fproj').value, dept_id: $('#fdept').value,
        owner_id: $('#fowner').value, due_date: $('#fdue').value || null, status: $('#fstatus').value,
        priority: $('#fpri').value, required_output: $('#fout').value.trim(), waiting_owner: $('#fwait').checked,
        updated_at: new Date().toISOString()
      };
      if (!body.title) return toast(T('اكتب عنوان', 'Title required'));
      closeModal();
      if (isNew) { await insert('vo_tasks', Object.assign({ id, created_at: new Date().toISOString(), is_demo: false }, body)); logEvent({ task_id: id, kind: 'created', note: body.title, actor: (s.me || {}).name || '' }); }
      else await patch('vo_tasks', id, body);
      return;
    }
    if (act === 'saveperson') {
      const isNew = el.dataset.new === '1';
      const body = { name: $('#pn').value.trim(), title: $('#pt').value.trim(), dept_id: $('#pd').value, kind: $('#pk').value, responsibilities: $('#pr').value.trim(), color: $('#pc').value, updated_at: new Date().toISOString() };
      if (!body.name) return toast(T('اكتب الاسم', 'Name required'));
      const code = $('#pcode').value.trim();
      if (code) body.access_code_hash = await VO.hash(code);
      closeModal();
      if (isNew) await insert('vo_people', Object.assign({ id, presence: 'away', created_at: new Date().toISOString(), is_demo: false }, body));
      else await patch('vo_people', id, body);
      return;
    }
    if (act === 'delperson') return confirmBox(T('حذف العضو', 'Delete person'), T('مهامه هتفضل موجودة بدون مسؤول.', 'Their tasks stay, unassigned.'), T('احذف', 'Delete'), async () => { closeModal(); await remove('vo_people', id); });
    if (act === 'savedept') {
      const isNew = el.dataset.new === '1';
      const body = { name: $('#dn').value.trim(), name_en: $('#dne').value.trim(), color: $('#dc').value, sort: s.depts.length + 1 };
      if (!body.name) return toast(T('اكتب الاسم', 'Name required'));
      closeModal();
      if (isNew) await insert('vo_departments', Object.assign({ id, created_at: new Date().toISOString(), is_demo: false }, body));
      else await patch('vo_departments', id, body);
      return;
    }
    if (act === 'deldept') return confirmBox(T('حذف القسم', 'Delete department'), T('الأعضاء والمهام هيفضلوا بدون قسم.', 'People and tasks stay, unassigned.'), T('احذف', 'Delete'), async () => { closeModal(); await remove('vo_departments', id); });
    if (act === 'saveproject') {
      const isNew = el.dataset.new === '1';
      const body = { name: $('#prn').value.trim(), client_name: $('#prc').value.trim(), status: 'active', color: '#1a73e8' };
      if (!body.name) return toast(T('اكتب الاسم', 'Name required'));
      const code = $('#prk').value.trim();
      if (code) body.client_code_hash = await VO.hash(code);
      closeModal();
      if (isNew) await insert('vo_projects', Object.assign({ id, created_at: new Date().toISOString(), is_demo: false }, body));
      else await patch('vo_projects', id, body);
      return;
    }
    if (act === 'savelead') {
      const isNew = el.dataset.new === '1';
      const body = { name: $('#ln').value.trim(), company: $('#lc').value.trim(), stage: $('#ls').value.trim(), value: Number($('#lv').value) || 0, last_contact: $('#ll').value || null, next_step: $('#lnx').value.trim(), next_step_date: $('#ld').value || null, owner_id: $('#lo').value };
      if (!body.name) return toast(T('اكتب الاسم', 'Name required'));
      closeModal();
      if (isNew) await insert('vo_leads', Object.assign({ id, created_at: new Date().toISOString(), is_demo: false }, body));
      else await patch('vo_leads', id, body);
      return;
    }
    if (act === 'dellead') return confirmBox(T('حذف العميل', 'Delete lead'), '', T('احذف', 'Delete'), async () => { closeModal(); await remove('vo_leads', id); });
    if (act === 'savecompany') {
      const body = { company_name: $('#co1').value.trim(), company2: $('#co2').value.trim() };
      Object.assign(s.settings, body);
      if (s.online) { try { await VO.db.patch('vo_settings', 1, body); } catch (err) { toast(err.message); } }
      return toast(T('اتحفظ', 'Saved'));
    }
    if (act === 'changecode') {
      const v = $('#newcode').value.trim();
      if (v.length < 6) return toast(T('الكود ٦ حروف على الأقل', 'At least 6 characters'));
      const h = await VO.hash(v);
      if (s.online) { try { await VO.db.patch('vo_settings', 1, { owner_code_hash: h }); } catch (err) { toast(err.message); } }
      s.settings.owner_code_hash = h;
      return toast(T('اتغير', 'Changed'));
    }
    if (act === 'export') {
      const blob = new Blob([JSON.stringify({
        exported_at: new Date().toISOString(), settings: s.settings, departments: s.depts, people: s.people,
        projects: s.projects, tasks: s.tasks, events: s.events, leads: s.leads
      }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'office-export-' + VO.today() + '.json';
      a.click();
      return;
    }
    if (act === 'cleardemo') {
      return confirmBox(T('مسح داتا الديمو', 'Delete demo data'), T('هيتشال كل اللي متعلّم «ديمو» (أعضاء، مهام، عملاء، مشاريع). مش هيتشال أي حاجة أنت ضفتها.', 'Removes every row marked demo. Anything you added stays.'), T('امسح', 'Delete'), async () => {
        if (s.online) await VO.clearDemo();
        else {
          s.tasks = s.tasks.filter((x) => !x.is_demo); s.people = s.people.filter((x) => !x.is_demo);
          s.leads = s.leads.filter((x) => !x.is_demo); s.projects = s.projects.filter((x) => !x.is_demo);
          s.depts = s.depts.filter((x) => !x.is_demo);
          VO.render();
        }
        toast(T('اتمسحت', 'Deleted'));
      });
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-act="filter"]');
    if (!el) return;
    VO.state.filters = VO.state.filters || {};
    VO.state.filters[el.dataset.k] = el.value;
    VO.render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target && e.target.id === 'code') { const b = document.querySelector('[data-act="login"]'); if (b) b.click(); }
  });

  /* ---------- after render ---------- */
  const RO_STRIP = ['[data-act="newtask"]', '[data-act="newperson"]', '[data-act="newdept"]',
    '[data-act="newproject"]', '[data-act="newlead"]', '[data-act="presence"]', '[data-act="editperson"]',
    '[data-act="editdept"]', '[data-act="editproject"]', '[data-act="setstatus"]', '[data-act="handoff"]',
    '[data-act="edittask"]', '[data-act="deltask"]', '[data-act="delperson"]', '[data-act="deldept"]',
    '[data-act="dellead"]', '[data-act="savecompany"]', '[data-act="changecode"]', '[data-act="cleardemo"]',
    '[data-act="logout"]'];

  function stripWrites() {
    if (!VO.READONLY) return;
    document.querySelectorAll(RO_STRIP.join(',')).forEach((el) => el.remove());
    document.querySelectorAll('[data-act="lead"]').forEach((el) => { el.removeAttribute('data-act'); el.style.cursor = 'default'; });
  }

  VO.afterRender = function (route) {
    stripWrites();
    const canvas = document.getElementById('scene');
    if (route === 'office' && canvas && VO.Office3D) {
      try { VO.Office3D.mount(canvas, VO.state, { person: (id) => (location.hash = '#/person/' + id), dept: (id) => (location.hash = '#/dept/' + id), board: () => (location.hash = '#/tasks') }); }
      catch (err) { console.warn('3d', err); }
    } else if (VO.Office3D) VO.Office3D.destroy();
  };

  window.addEventListener('DOMContentLoaded', () => VO.boot());
  if (document.readyState !== 'loading') VO.boot();
})();
