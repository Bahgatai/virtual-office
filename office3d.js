/* office3d.js — light Three.js office scene (desktop). 2D board is the default on phones. */
(function () {
  const VO = window.VO;
  const O = (VO.Office3D = {});
  let ctx = null;

  const PALETTE = { floor: 0xeef1f6, wall: 0xf7f9fc, desk: 0xd9dee8, dark: 0x9aa3b2 };

  function label(text, color, sub) {
    const c = document.createElement('canvas');
    const dpr = 2;
    c.width = 320 * dpr; c.height = 96 * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = 'rgba(255,255,255,0.94)';
    const r = 18;
    g.beginPath();
    g.moveTo(r, 0); g.lineTo(320 - r, 0); g.quadraticCurveTo(320, 0, 320, r);
    g.lineTo(320, 78 - r); g.quadraticCurveTo(320, 78, 320 - r, 78);
    g.lineTo(r, 78); g.quadraticCurveTo(0, 78, 0, 78 - r);
    g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0);
    g.fill();
    g.fillStyle = color || '#202124';
    g.font = 'bold 30px Cairo, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 160, sub ? 32 : 39);
    if (sub) {
      g.font = '600 20px Cairo, Arial, sans-serif';
      g.fillStyle = '#5f6368';
      g.fillText(sub, 160, 60);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 2;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(3.2, 0.96, 1);
    return spr;
  }

  function floorLabel(text, color, w, h) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 160);
    g.fillStyle = 'rgba(255,255,255,0.82)';
    g.beginPath();
    const r = 26;
    g.moveTo(r, 10); g.lineTo(512 - r, 10); g.quadraticCurveTo(512, 10, 512, 10 + r);
    g.lineTo(512, 150 - r); g.quadraticCurveTo(512, 150, 512 - r, 150);
    g.lineTo(r, 150); g.quadraticCurveTo(0, 150, 0, 150 - r);
    g.lineTo(0, 10 + r); g.quadraticCurveTo(0, 10, r, 10);
    g.fill();
    g.fillStyle = color || '#202124';
    g.font = 'bold 62px Cairo, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 82);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 3.6, h || 1.12), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.PI;
    m.position.y = 0.03;
    return m;
  }

  function makePerson(p) {
    const g = new THREE.Group();
    const col = new THREE.Color(p.color || '#5f6368');
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.95, 12), new THREE.MeshLambertMaterial({ color: col }));
    body.position.y = 0.5;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), new THREE.MeshLambertMaterial({ color: 0xf2d3b6 }));
    head.position.y = 1.16;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 24), new THREE.MeshBasicMaterial({ color: p.presence === 'present' ? 0x188038 : 0xb0b6c0, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    const tag = label(p.name, '#202124');
    tag.position.y = 2.05;
    tag.scale.set(2.0, 0.6, 1);
    g.add(body, head, ring, tag);
    g.traverse((m) => { if (m.isMesh) m.userData = { type: 'person', id: p.id }; });
    g.userData = { type: 'person', id: p.id, baseY: 0, phase: Math.random() * 6.28 };
    return g;
  }

  function makeZone(d, w, h) {
    const g = new THREE.Group();
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, h - 0.4), new THREE.MeshLambertMaterial({ color: new THREE.Color(d.color), transparent: true, opacity: 0.16 }));
    rug.rotation.x = -Math.PI / 2; rug.position.y = 0.01;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.7, h * 0.3), new THREE.MeshLambertMaterial({ color: PALETTE.desk }));
    desk.position.set(0, 0.35, -h * 0.18);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.08, h * 0.32), new THREE.MeshLambertMaterial({ color: 0xc7cedb }));
    top.position.set(0, 0.74, -h * 0.18);
    g.add(rug, desk, top);
    g.traverse((m) => { if (m.isMesh) m.userData = { type: 'dept', id: d.id }; });
    g.userData = { type: 'dept', id: d.id };
    return g;
  }

  O.mount = function (canvas, state, cb) {
    O.destroy();
    const host = canvas.parentElement || canvas;
    const W = host.clientWidth || canvas.clientWidth || 800, H = host.clientHeight || canvas.clientHeight || 500;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0xdfe7f3, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdfe7f3, 40, 90);

    const cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 200);
    const view = { az: Math.PI * 0.02, pol: 0.95, rad: 27, target: new THREE.Vector3(0, 0, -2.6) };
    function placeCam() {
      const r = view.rad, pol = view.pol, az = view.az;
      cam.position.set(
        view.target.x + r * Math.sin(pol) * Math.sin(az),
        view.target.y + r * Math.cos(pol),
        view.target.z + r * Math.sin(pol) * Math.cos(az)
      );
      cam.lookAt(view.target);
    }
    placeCam();

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd7dee9, 0.95));
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(12, 22, 10);
    scene.add(dir);

    const room = new THREE.Group();
    scene.add(room);

    // floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 26), new THREE.MeshLambertMaterial({ color: PALETTE.floor }));
    floor.rotation.x = -Math.PI / 2;
    room.add(floor);

    const grid = new THREE.GridHelper(44, 44, 0xdbe2ec, 0xe6ebf3);
    grid.position.y = 0.005;
    room.add(grid);

    // walls (back + sides, low)
    const wallMat = new THREE.MeshLambertMaterial({ color: PALETTE.wall, side: THREE.DoubleSide });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(42, 8), wallMat);
    back.position.set(0, 4, -13);
    room.add(back);

    // task board on back wall
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 512; boardCanvas.height = 256;
    const bg = boardCanvas.getContext('2d');
    bg.fillStyle = '#ffffff'; bg.fillRect(0, 0, 512, 256);
    bg.fillStyle = '#1a73e8'; bg.fillRect(0, 0, 512, 10);
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 4.75), new THREE.MeshBasicMaterial({ map: boardTex }));
    board.position.set(0, 3.9, -12.85);
    board.userData = { type: 'board' };
    room.add(board);
    O._board = { canvas: boardCanvas, tex: boardTex, ctx: bg };

    // zones
    const depts = state.depts || [];
    const cols = 5, zW = 7.6, zH = 6.4;
    const startX = -((cols - 1) * zW) / 2;
    const zonePos = {};
    depts.forEach((d, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = startX + c * zW, z = -8.4 + r * zH;
      zonePos[d.id] = { x, z };
      const zone = makeZone(d, zW, zH);
      zone.position.set(x, 0, z);
      room.add(zone);
      O._pickables = O._pickables || [];
      zone.traverse((m) => { if (m.isMesh || m.isSprite) O._pickables.push(m); });
    });

    // meeting room
    const meet = new THREE.Group();
    const glass = new THREE.MeshLambertMaterial({ color: 0xcfe6f7, transparent: true, opacity: 0.45 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 3), new THREE.MeshLambertMaterial({ color: 0xc7cedb }));
    table.position.y = 0.95;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.95, 0.3), new THREE.MeshLambertMaterial({ color: PALETTE.dark }));
    leg1.position.set(-2.4, 0.48, 0); const leg2 = leg1.clone(); leg2.position.x = 2.4;
    const wallA = new THREE.Mesh(new THREE.BoxGeometry(8, 2.6, 0.08), glass); wallA.position.set(0, 1.3, 1.7);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 5.4), glass); wallB.position.set(4, 1.3, -0.8);
    const mt = label('قاعة الاجتماعات', '#1a73e8');
    mt.position.set(0, 3.2, 0); mt.scale.set(3.4, 1.0, 1);
    meet.add(table, leg1, leg2, wallA, wallB, mt);
    meet.position.set(0, 0, 4.0);
    meet.traverse((m) => { if (m.isMesh) m.userData = { type: 'meeting' }; });
    room.add(meet);

    // reception
    const rec = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 1.2), new THREE.MeshLambertMaterial({ color: 0xc7cedb }));
    counter.position.set(0, 0.55, 0);
    const rt = label('الاستقبال', '#188038');
    rt.position.set(0, 2.1, 0); rt.scale.set(2.8, 0.84, 1);
    rec.add(counter, rt);
    rec.position.set(-14, 0, 4.0);
    rec.traverse((m) => { if (m.isMesh) m.userData = { type: 'reception' }; });
    room.add(rec);

    // people
    const people = state.people || [];
    const perZone = {};
    people.forEach((p) => { (perZone[p.dept_id] = perZone[p.dept_id] || []).push(p); });
    const avatars = [];
    people.forEach((p) => {
      const zp = zonePos[p.dept_id] || { x: 0, z: 0 };
      const list = perZone[p.dept_id] || [p];
      const idx = list.indexOf(p);
      const perRow = Math.min(list.length, 3);
      const col = idx % 3, row = Math.floor(idx / 3);
      const ax = zp.x + (col - (perRow - 1) / 2) * 1.7;
      const az = zp.z + 1.5 + row * 1.2;
      const av = makePerson(p);
      av.scale.setScalar(1.3);
      av.position.set(ax, 0, az);
      av.rotation.y = Math.PI;
      room.add(av);
      avatars.push(av);
      av.traverse((m) => { if (m.isMesh || m.isSprite) O._pickables.push(m); });
    });

    // picking
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let drag = null;

    function onDown(e) {
      const t = e.touches ? e.touches[0] : e;
      drag = { x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY, moved: 0, t: Date.now(), multi: e.touches ? e.touches.length : 1 };
    }
    function onMove(e) {
      if (!drag) return;
      const t = e.touches ? e.touches[0] : e;
      const dx = t.clientX - drag.lx, dy = t.clientY - drag.ly;
      drag.lx = t.clientX; drag.ly = t.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (e.touches && e.touches.length === 2) {
        const a = e.touches[0], b = e.touches[1];
        const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (drag.pinch) view.rad = clamp(view.rad * (drag.pinch / dist), 16, 60);
        drag.pinch = dist;
        placeCam();
        return;
      }
      if (drag.moved > 6) {
        view.az -= dx * 0.006;
        view.pol = clamp(view.pol - dy * 0.004, 0.35, 1.35);
        placeCam();
      }
    }
    function onUp(e) {
      if (!drag) return;
      const moved = drag.moved, dt = Date.now() - drag.t;
      const d = drag; drag = null;
      if (moved > 8 || dt > 700) return;
      const t = (e.changedTouches && e.changedTouches[0]) || e;
      const rect = canvas.getBoundingClientRect();
      ptr.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((t.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ptr, cam);
      const hits = ray.intersectObjects(O._pickables || [], false);
      if (!hits.length) return;
      const u = hits[0].object.userData || {};
      if (u.type === 'person' && cb.person) cb.person(u.id);
      else if (u.type === 'dept' && cb.dept) cb.dept(u.id);
      else if (u.type === 'board' && cb.board) cb.board();
    }
    function onWheel(e) { e.preventDefault(); view.rad = clamp(view.rad + e.deltaY * 0.02, 16, 60); placeCam(); }

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    function onResize() {
      const w = host.clientWidth || canvas.clientWidth || 800, h = host.clientHeight || canvas.clientHeight || 500;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    const ro = window.ResizeObserver ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(canvas);
    window.addEventListener('resize', onResize);

    // board numbers
    function paintBoard() {
      const b = VO.badges ? VO.badges() : { over: 0, due: 0, wait: 0 };
      const open = (state.tasks || []).filter((t) => t.status !== 'done').length;
      const g = O._board.ctx;
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#1a73e8'; g.fillRect(0, 0, 512, 12);
      g.fillStyle = '#202124'; g.font = 'bold 34px Cairo, Arial'; g.textAlign = 'right';
      g.fillText('بورد المهام', 486, 62);
      g.font = 'bold 26px Cairo, Arial'; g.textAlign = 'center';
      g.fillStyle = '#d93025'; g.fillText(String(b.over), 120, 150);
      g.fillStyle = '#e37400'; g.fillText(String(b.due), 256, 150);
      g.fillStyle = '#8430ce'; g.fillText(String(b.wait), 392, 150);
      g.font = '600 18px Cairo, Arial'; g.fillStyle = '#5f6368';
      g.fillText('متأخر', 120, 185); g.fillText('النهاردة', 256, 185); g.fillText('مستني قرارك', 392, 185);
      g.font = '600 16px Cairo, Arial'; g.fillStyle = '#1a73e8';
      g.fillText(open + ' مهمة مفتوحة', 256, 228);
      O._board.tex.needsUpdate = true;
    }
    paintBoard();

    let raf = 0, t0 = performance.now();
    function loop(now) {
      const t = (now - t0) / 1000;
      avatars.forEach((a) => {
        a.position.y = Math.sin(t * 1.6 + a.userData.phase) * 0.035;
      });
      renderer.render(scene, cam);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    ctx = {
      renderer, scene, cam, view, placeCam, avatars,
      destroy() {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('wheel', onWheel);
        window.removeEventListener('resize', onResize);
        if (ro) ro.disconnect();
        renderer.dispose();
        O._pickables = null;
      }
    };
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  O.destroy = function () { if (ctx) { try { ctx.destroy(); } catch (e) {} ctx = null; } O._pickables = null; };
  O.zoom = function (dir) {
    if (!ctx) return;
    ctx.view.rad = clamp(ctx.view.rad + (dir === 'in' ? -6 : 6), 16, 60);
    ctx.placeCam();
  };
  O.reset = function () {
    if (!ctx) return;
    ctx.view.az = 0.06; ctx.view.pol = 0.95; ctx.view.rad = 27;
    ctx.placeCam();
  };
})();
