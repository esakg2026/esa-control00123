/* ESA Control 2.0 · Кабинет сотрудника и главбуха:
   «Микромир» (процент сданного, команда, вклад в недобор, полгода), «Чеклист» (клиенты × задачи),
   «Мои клиенты» с карточкой, задачник: сроки по клиентам, отчётный период, фильтры колонок, история выполненных. */
(function () {
  'use strict';
  const dR = (s) => (s ? String(s).slice(0, 10).split('-').reverse().join('.') : '—');
  const T = (id) => S.tasks.find((x) => x.id == id);
  const days = (d) => Math.max(1, Math.round((Date.parse(TD()) - Date.parse(d)) / 864e5));
  const plur = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y == 1 ? a : y > 1 && y < 5 ? b : c; };
  const COL = ['#2b7fd9', '#0f9d8a', '#d9622b', '#8b5bd6', '#c2306b', '#b58a00', '#4d7c0f', '#64748b'];
  const st = document.createElement('style');
  st.textContent = `
  .mmb{height:14px;border-radius:8px;background:var(--soft);overflow:hidden}.mmb u{display:block;height:100%;border-radius:8px}
  .mm4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.mm4>div{border-radius:10px;padding:10px 12px;border:1px solid var(--bd)}.mm4 b{display:block;font-size:22px}
  .mmg{display:grid;grid-template-columns:minmax(0,2fr) minmax(260px,1fr);gap:14px;margin:14px 0}
  .mmo{display:flex;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;background:var(--soft);margin-bottom:6px;cursor:pointer;width:100%;border:0;text-align:left;color:inherit;font:inherit}
  .mmc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;align-items:end;height:150px}.mmc button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
  .mmc button{padding:0;min-width:0}.mmc i{display:block;width:70%;max-width:44px;border-radius:5px 5px 0 0;min-height:3px}.mmc .on{font-weight:700}
  .mxt{border-collapse:separate;border-spacing:0}.mxt th.r{height:200px;vertical-align:bottom;padding:0;min-width:30px;width:30px;border:0}
  .mxt th.r div{width:30px;transform:translate(12px,-4px) rotate(-55deg);transform-origin:left bottom;white-space:nowrap;font-size:11px;font-weight:500}
  .mxt td{padding:6px 4px;text-align:center}.mxt td:first-child,.mxt th:first-child{position:sticky;left:0;background:var(--cd);text-align:left;min-width:190px;padding-right:12px;z-index:1}
  .dt{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid var(--bd);padding:0;background:none;cursor:pointer;vertical-align:middle}.dt.done{background:var(--ok);border-color:var(--ok)}.dt.rev{background:#2b9fd9;border-color:#2b9fd9}.dt.work{background:#e0a800;border-color:#e0a800}.dt.od{border-color:var(--er)}
  #v .dts summary{cursor:pointer;list-style-position:inside}#v .dts .l{max-height:260px;overflow:auto;margin-top:10px}
  .fnb{border:0;background:none;color:var(--mu);cursor:pointer;padding:0 3px;font-size:11px}.fnb.on{color:var(--ac);font-weight:700}
  #fnp{position:absolute;z-index:60;background:var(--cd);border:1px solid var(--bd);border-radius:10px;padding:10px;width:270px;box-shadow:0 10px 30px rgba(0,0,0,.18)}#fnp .l{max-height:230px;overflow:auto;margin:8px 0}#fnp label{display:flex;gap:8px;padding:3px 0;font-size:13px;font-weight:400}
  @media(max-width:900px){.mmg{grid-template-columns:1fr}.mm4{grid-template-columns:1fr 1fr}}`;
  document.head.appendChild(st);

  /* ---------- Счёт: только плановые задачи; сдал на проверку — значит сдал ---------- */
  const plan = (t) => t.au == null && !t.qa && (t.bp || (t.per && t.per != 'Разово'));
  const sub = (t) => t.st == 'done' || t.st == 'rev';
  function stat(L) {
    const s = L.filter(sub), late = s.filter((t) => t.ok === false).length, o = L.filter(od).length;
    return { n: L.length, s: s.length, ok: s.length - late, late, od: o, fut: L.length - s.length - o, pc: L.length ? Math.floor((s.length / L.length) * 100) : null };
  }
  const clr = (p) => (p == null ? 'var(--mu)' : p >= 80 ? 'var(--ok)' : p >= 50 ? '#c98a00' : 'var(--er)');
  const inM = (L, m) => L.filter((t) => t.due && t.due.slice(0, 7) == m);
  const odRow = (t) => `<button class="mmo" onclick="tkCard(${t.id})"><span><b style="font-weight:600">${E(t.t)}</b><br><span style="color:var(--mu);font-size:12px">${E(cn(t.cl))} · срок ${dR(t.due)}</span></span><b style="color:var(--er);white-space:nowrap">+${days(t.due)} ${plur(days(t.due), 'день', 'дня', 'дней')}</b></button>`;

  let MV = 'team', WHO = null, ALL = false;
  window.mmV = (v) => { MV = v; WHO = null; ALL = false; go(); };
  window.mmW = (id) => { WHO = id; ALL = false; go(); };
  window.mmA = () => { ALL = !ALL; go(); };
  window.mmM = (m) => { S.dm = m; go(); };
  function ring(P, n) {
    const r = 40, c = 2 * Math.PI * r; let o = 0;
    return `<svg viewBox="0 0 100 100" width="120" height="120" role="img" aria-label="Задачи по сотрудникам">${P.map((p, i) => { const l = n ? (p.s.n / n) * c : 0, x = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${COL[i % COL.length]}" stroke-width="13" stroke-dasharray="${l} ${c - l}" stroke-dashoffset="${-o}" transform="rotate(-90 50 50)"/>`; o += l; return x; }).join('')}<text x="50" y="50" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor">${n}</text><text x="50" y="64" text-anchor="middle" font-size="9" fill="currentColor" opacity=".6">${plur(n, 'задача', 'задачи', 'задач')}</text></svg>`;
  }
  const _me = V.me;
  V.me = function () {
    const old = _me.call(V); if (ME == null || (typeof RM == 'function' && RM())) return old;
    const chief = S.role == 'chief', team = chief && MV == 'team', m = DM(), cur = TD().slice(0, 7);
    const base = S.tasks.filter((t) => plan(t) && (team ? myCl(t.cl) : t.emp == ME)), L = inM(base, m), s = stat(L);
    const people = team ? [...new Set(L.map((t) => t.emp))].map((e) => ({ e, s: stat(L.filter((t) => t.emp == e)) })).sort((a, b) => b.s.od - a.s.od || b.s.n - a.s.n) : [];
    if (team && (WHO == null || !people.some((p) => p.e == WHO))) WHO = people.length ? people[0].e : null;
    const O = base.filter((t) => od(t) && (!team || t.emp == WHO)).sort((a, b) => (a.due < b.due ? -1 : 1)), shown = ALL ? O : O.slice(0, 8);
    const ms = []; for (let i = 5; i >= 0; i--) ms.push(ymAdd(cur, -i));
    const head = `<div class="row" style="margin-bottom:10px;align-items:flex-start"><div style="flex:1;min-width:240px"><h3 style="margin:0">${E(en(ME))} · ${E(moN(m))}</h3><span style="color:var(--mu);font-size:13px">${team ? 'Плановые задачи клиентов, которых вы ведёте, кто бы их ни делал.' : 'Плановые задачи, которые делаете вы.'} Опоздание считается по дню сдачи, а не приёмки.</span></div>${MH().replace('class=row', 'class=row style="margin:0"')}</div>
      ${chief ? `<div class="row" style="margin-bottom:12px"><button class="b s ${team ? 'p' : ''}" onclick="mmV('team')">Команда на моих клиентах</button><button class="b s ${team ? '' : 'p'}" onclick="mmV('me')">Мои задачи</button></div>` : ''}`;
    const left = s.n - s.s;
    const sum = `<div class="c"><span style="color:var(--mu)">Сдано</span><div style="display:flex;gap:18px;align-items:center;margin:4px 0 12px"><b style="font-size:38px;color:${clr(s.pc)}">${s.pc == null ? '—' : s.pc + '%'}</b><span>${s.n ? `${s.s} из ${s.n} ${plur(s.n, 'задачи', 'задач', 'задач')}${s.late ? ', из них с опозданием ' + s.late : ''}. ${left ? `Не сдано: ${left}${s.od ? ', из них просрочено ' + s.od : ''}.` : 'Всё сдано.'}${s.fut ? `<br>Ещё можно успеть: ${s.fut} ${plur(s.fut, 'задача', 'задачи', 'задач')}, срок не наступил.` : ''}` : 'В этом месяце плановых задач нет.'}</span></div>
      <div class="mmb"><u style="width:${s.pc || 0}%;background:${clr(s.pc)}"></u></div>
      <div class="mm4">${[['В срок', s.ok, 'var(--ok)'], ['Сдано с опозданием', s.late, '#c98a00'], ['Просрочено', s.od, 'var(--er)'], ['Срок не наступил', s.fut, 'inherit']].map((x) => `<div><span style="color:var(--mu);font-size:13px">${x[0]}</span><b style="color:${x[2]}">${x[1]}</b></div>`).join('')}</div></div>`;
    const odB = (t) => `<div class="c"><h3>Просрочено сейчас${t ? ': ' + E(t) : ''} <span class="tg ${O.length ? 'er' : 'ok'}">${O.length}</span></h3>${shown.map(odRow).join('') || '<span style="color:var(--mu)">Просрочек нет</span>'}${O.length > 8 ? `<button class="b s" onclick="mmA()">${ALL ? 'Свернуть' : 'Показать все ' + O.length}</button>` : ''}</div>`;
    const mid = team ? `<div class="mmg"><div class="c tw"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${ring(people, s.n)}<div style="flex:1;min-width:200px"><h3 style="margin:0 0 4px">Команда на моих клиентах</h3><span style="color:var(--mu);font-size:13px">Нажмите на человека: справа появятся его просрочки.</span></div></div>
      <table style="margin-top:10px"><tr><th>Сотрудник</th><th>Задач</th><th>В срок</th><th>Поздно</th><th>Просрочено</th><th>%</th><th title="Сколько процентов команды забрали просрочки человека">Вклад в недобор</th></tr>${people.map((p, i) => { const w = s.n ? (p.s.od / s.n) * 100 : 0; return `<tr style="cursor:pointer;${p.e == WHO ? 'background:var(--soft)' : ''}" onclick="mmW(${p.e})"><td><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${COL[i % COL.length]}"></span> <b>${E(en(p.e))}</b>${p.e == ME ? ' (я)' : ''}</td><td>${p.s.n}</td><td>${p.s.ok}</td><td>${p.s.late}</td><td><b>${p.s.od}</b></td><td><b style="color:${clr(p.s.pc)}">${p.s.pc}%</b></td><td style="color:${w ? 'var(--er)' : 'var(--mu)'};white-space:nowrap">${w ? '−' + w.toFixed(1).replace('.', ',') + ' п.п.' : '0'}</td></tr>`; }).join('') || '<tr><td colspan=7>В этом месяце плановых задач нет</td></tr>'}</table></div>${odB(WHO != null ? en(WHO) : '')}</div>` : `<div style="margin:14px 0">${odB('')}</div>`;
    const bars = `<div class="c" style="margin-bottom:14px"><h3>${team ? 'Мои клиенты по месяцам' : 'Как менялось по месяцам'}</h3><div class="mmc">${ms.map((x) => { const q = stat(inM(base, x)), p = q.pc; return `<button onclick="mmM('${x}')" class="${x == m ? 'on' : ''}" title="${q.n ? q.s + ' из ' + q.n : 'нет задач'}"><span style="color:${clr(p)}">${p == null ? '—' : p + '%'}</span><i style="height:${p == null ? 3 : Math.max(3, p * 0.95)}px;background:${p == null ? 'var(--bd)' : clr(p)}"></i><span>${E(moN(x, 1)).slice(0, 3)}</span></button>`; }).join('')}</div><span style="color:var(--mu);font-size:12px">Нажмите на столбик, чтобы открыть месяц.${m == cur ? ' Текущий месяц ещё идёт, процент растёт по мере сдачи.' : ''}</span></div>`;
    const i = old.indexOf("<div class='gr g2'>");
    return head + sum + mid + bars + (i > 0 ? old.slice(i) : '');
  };

  /* ---------- Чеклист: клиенты × задачи ---------- */
  const grOf = (t) => { const b = (S.bp || []).find((x) => (t.bp ? x.id == t.bp : x.n == t.t)); return (b && b.gr) || ''; };
  const stOf = (t) => (t.st == 'done' ? 'done' : t.st == 'rev' ? 'rev' : t.run || t.st == 'work' ? 'work' : 'new');
  let CKV = 'm', CKG = '', CKP = '';
  window.ckSet = (k, v) => { if (k == 'v') CKV = v; else if (k == 'g') CKG = v; else CKP = v; go(); };
  const _ck = V.ck;
  V.ck = function () {
    const tabs = `<div class="row" style="margin-bottom:12px"><button class="b s ${CKV == 'm' ? 'p' : ''}" onclick="ckSet('v','m')">Таблица: клиенты и задачи</button><button class="b s ${CKV == 'd' ? 'p' : ''}" onclick="ckSet('v','d')">Ближайшие дни</button></div>`;
    if (CKV == 'd') return tabs + _ck.call(V);
    const m = DM(), L0 = vis().filter((t) => plan(t) && t.due && t.due.slice(0, 7) == m), grs = [...new Set(L0.map(grOf).filter(Boolean))].sort(), pers = [...new Set(L0.map((t) => t.per).filter(Boolean))].sort();
    const L = L0.filter((t) => (!CKG || grOf(t) == CKG) && (!CKP || t.per == CKP)), cols = [...new Set(L.map((t) => t.t))].sort((a, b) => a.localeCompare(b)), cls = [...new Set(L.map((t) => t.cl))].map((id) => [id, cn(id)]).sort((a, b) => a[1].localeCompare(b[1])), map = {};
    L.forEach((t) => { const k = t.cl + '|' + t.t; (map[k] = map[k] || []).push(t); });
    const W = { new: 0, work: 1, rev: 2, done: 3 }, NM = { new: 'не начата', work: 'в работе', rev: 'на проверке', done: 'выполнена' };
    const cell = (cl, c) => { const A = map[cl + '|' + c]; if (!A) return '<td style="color:var(--mu)">·</td>'; const t = A.slice().sort((a, b) => W[stOf(a)] - W[stOf(b)])[0], s = stOf(t); return `<td><button class="dt ${s} ${od(t) ? 'od' : ''}" onclick="tkCard(${t.id})" title="${E(c)} · ${NM[s]}${od(t) ? ', просрочена' : ''} · срок ${dR(t.due)} · ${E(en(t.emp))}${A.length > 1 ? ' · всего ' + A.length : ''}" aria-label="${E(c)}: ${NM[s]}"></button></td>`; };
    return `${tabs}${MH()}<div class="c"><div class="row" style="align-items:center;margin-bottom:8px">${[['done', 'выполнено'], ['rev', 'на проверке'], ['work', 'в работе'], ['new', 'не начато'], ['new od', 'просрочено']].map((x) => `<span><span class="dt ${x[0]}" style="cursor:default"></span> ${x[1]}</span>`).join('')}${grs.length ? `<select onchange="ckSet('g',this.value)" aria-label="Группа"><option value="">Все группы</option>${grs.map((g) => `<option ${g == CKG ? 'selected' : ''}>${E(g)}</option>`).join('')}</select>` : ''}<select onchange="ckSet('p',this.value)" aria-label="Периодичность"><option value="">Любая периодичность</option>${pers.map((g) => `<option ${g == CKP ? 'selected' : ''}>${E(g)}</option>`).join('')}</select><span style="margin-left:auto;color:var(--mu)">клиентов ${cls.length} · сдано ${L.filter(sub).length} из ${L.length}</span></div>
      ${L.length ? `<div class="tw"><table class="mxt"><tr><th style="vertical-align:bottom">Компания</th>${cols.map((c) => `<th class="r" title="${E(c)}"><div>${E(c.length > 32 ? c.slice(0, 31) + '…' : c)}</div></th>`).join('')}<th style="width:100%;min-width:130px"></th></tr>${cls.map(([id, n]) => `<tr><td><b style="font-weight:600">${E(n)}</b></td>${cols.map((c) => cell(id, c)).join('')}<td></td></tr>`).join('')}</table></div>` : '<p style="color:var(--mu)">За этот месяц плановых задач нет.</p>'}</div>`;
  };

  /* ---------- Мои клиенты ---------- */
  let MQ = '', MS = '', MR = '';
  window.mcF = (k, v, e) => { if (k == 'q') MQ = v; else if (k == 's') MS = v; else MR = v; go(); if (e) { const x = document.getElementById('mc_q'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } } };
  V.mc = function () {
    const CS = (window.ESA2 || {}).CSTAT || {}, cs = (c) => c.stt || (c.act === 0 ? 'p' : 'a'), A = CL(); if (!A.length) return '<div class="c">Клиентов пока нет: руководитель назначит вам задания.</div>';
    const q = MQ.toLowerCase(), L = A.filter((c) => (!q || (c.n + ' ' + (c.inn || '')).toLowerCase().includes(q)) && (!MS || cs(c) == MS) && (!MR || c.reg == MR)).sort((a, b) => a.n.localeCompare(b.n)), mine = (c) => S.rr == 'chief' && c.ch == ME;
    return `<div class="row"><input id="mc_q" placeholder="🔎 Поиск по названию, ИНН" value="${E(MQ)}" oninput="clearTimeout(window.__mcT);const v=this.value;window.__mcT=setTimeout(()=>mcF('q',v,1),250)" style="flex:1;min-width:200px"><select onchange="mcF('s',this.value)" aria-label="Статус"><option value="">Статус: все</option>${Object.entries(CS).map(([k, t]) => `<option value="${k}" ${k == MS ? 'selected' : ''}>${t}</option>`).join('')}</select><select onchange="mcF('r',this.value)" aria-label="Режим"><option value="">СНО: все</option>${[...new Set(A.map((c) => c.reg).filter(Boolean))].sort().map((r) => `<option ${r == MR ? 'selected' : ''}>${E(r)}</option>`).join('')}</select><span style="color:var(--mu)">${L.length} из ${A.length}</span></div>
      <div class="c tw"><table><tr><th>Клиент</th><th>ИНН</th><th>Режим</th><th>Статус</th><th>Открыто задач</th><th>Просрочено</th><th>Время, ч</th><th></th></tr>${L.map((c) => { const X = vis().filter((t) => t.cl == c.id), o = X.filter(od).length, s = cs(c); return `<tr><td><b style="cursor:pointer" onclick="cc(${c.id})">${E(c.n)}</b>${mine(c) ? '' : S.rr == 'chief' ? ' <span class="tg">ведёт другой главбух</span>' : ''}</td><td class="tm">${E(c.inn || '')}</td><td>${c.reg ? `<span class="tg">${E(c.reg)}</span>` : '—'}</td><td><span class="tg ${s == 'a' ? 'ok' : s == 'z' ? 'er' : 'wa'}">${E(CS[s] || '')}</span></td><td>${X.filter((t) => t.st != 'done').length} из ${X.length}</td><td>${o ? `<span class="tg er">${o}</span>` : '0'}</td><td class="tm">${(X.reduce((a, t) => a + spent(t), 0) / 3600).toFixed(1)}</td><td style="white-space:nowrap"><button class="b s" onclick="cc(${c.id})">Карточка</button>${mine(c) && SYNC.cfg ? ` <button class="b s p" onclick="smOpen(${c.id})">Смета</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan=8>Никого не найдено</td></tr>'}</table></div>`;
  };

  /* ---------- Задачник: сроки по клиентам, история выполненных ---------- */
  const PRD = (t) => {
    const y = +t.due.slice(0, 4), m = +t.due.slice(5, 7);
    if (t.per == 'Ежемесячно') return 'за ' + moN(ymAdd(t.due.slice(0, 7), -1), 1);
    if (t.per == 'Ежеквартально') { const q = Math.ceil(m / 3) - 1; return q ? `за ${['I', 'II', 'III'][q - 1]} кв. ${y}` : `за IV кв. ${y - 1}`; }
    if (t.per == 'Ежегодно') return 'за ' + (y - 1) + ' год';
    return '';
  };
  let DOP = false, HP = 'all', HD = false;
  window.dtsT = (e) => { DOP = e.open; };
  window.hisF = (k, v) => { if (k == 'p') HP = v; else HD = v; go(); };
  const _tk = V.tk;
  V.tk = function () {
    let h = _tk.call(V);
    const A = vis().filter((t) => !sub(t)), O = A.filter(od).sort((a, b) => (a.due < b.due ? -1 : 1)), D = A.filter((t) => t.due == TD());
    const li = (t) => `<button class="mmo" onclick="tkCard(${t.id})"><span><b style="font-weight:600">${E(t.t)}</b><br><span style="color:var(--mu);font-size:12px">${E(cn(t.cl))}${S.role != 'acc' ? ' · ' + E(en(t.emp)) : ''}</span></span><span style="text-align:right;white-space:nowrap;color:${od(t) ? 'var(--er)' : '#c98a00'}"><b>${dR(t.due).slice(0, 5)}</b><br><span style="font-size:12px">${od(t) ? `просрочено на ${days(t.due)} ${plur(days(t.due), 'день', 'дня', 'дней')}` : 'сегодня'}</span></span></button>`;
    const all = vis(), N = 50, o50 = O.slice(0, N), d50 = D.slice(0, N);
    h = h.replace(/<div class="c" style="margin-bottom:14px">Сроки по клиентам:[\s\S]*?<\/div>/, `<details class="c dts" style="margin-bottom:14px" ${DOP ? 'open' : ''} ontoggle="dtsT(this)"><summary><b>Сроки по клиентам</b> <span class="tg er">просрочено ${O.length}</span> <span class="tg wa">сегодня ${D.length}</span> <span class="tg ok">выполнено ${all.filter((t) => t.st == 'done').length} из ${all.length}</span></summary><div class="l">${d50.length ? '<b style="color:#c98a00">Сегодня</b>' + d50.map(li).join('') : ''}${o50.length ? '<b style="color:var(--er)">Просрочено</b>' + o50.map(li).join('') : ''}${!O.length && !D.length ? 'Просрочек нет, на сегодня задач нет.' : O.length > N || D.length > N ? `<span style="color:var(--mu)">Показаны первые ${N}. Остальные — в таблице ниже, фильтр «Просроченные».</span>` : ''}</div></details>`);
    if (S.tf == 'done') h = h.replace('<div class="c tw"><table>', `<div class="row"><span style="color:var(--mu)">Когда сдана:</span>${[['all', 'Всё'], ['d', 'Сегодня'], ['w', 'Неделя'], ['m', 'Месяц']].map((x) => `<button class="b s ${HP == x[0] ? 'p' : ''}" onclick="hisF('p','${x[0]}')">${x[1]}</button>`).join('')}<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${HD ? 'checked' : ''} onchange="hisF('d',this.checked)"> Только с документом</label></div><div class="c tw"><table>`);
    return h;
  };

  /* ---------- Фильтры в заголовках колонок задачника ---------- */
  const FN = { 0: [(t) => t.t, 'Задача'], 1: [(t) => cn(t.cl), 'Компания'], 2: [(t) => t.per || '—', 'Период'], 4: [(t) => en(t.emp), 'Исполнитель'] };
  let FV = {}, ROWS = [];
  const pass = (t, skip) => Object.entries(FV).every(([k, v]) => k == skip || !v || !v.size || v.has(FN[k][0](t)));
  function applyF() {
    let n = 0; const his = S.tf == 'done', from = HP == 'd' ? TD() : HP == 'w' ? iso(-6) : HP == 'm' ? iso(-30) : '';
    ROWS.forEach(([tr, t]) => { const ok = pass(t) && (!his || ((!from || (t.dd || '') >= from) && (!HD || (typeof dList == 'function' && dList(t.id).length)))); tr.style.display = ok ? '' : 'none'; if (ok) n++; });
    const c = document.getElementById('fn_c'); if (c) c.textContent = n < ROWS.length ? 'показано ' + n + ' из ' + ROWS.length : '';
    const r = document.getElementById('fn_r'); if (r) r.style.display = Object.values(FV).some((v) => v && v.size) ? '' : 'none';
    document.querySelectorAll('.fnb').forEach((b) => b.classList.toggle('on', !!(FV[b.dataset.k] && FV[b.dataset.k].size)));
  }
  window.fnClr = () => { FV = {}; applyF(); };
  window.fnOpen = function (b) {
    const was = document.getElementById('fnp'); if (was) { was.remove(); if (was.dataset.k == b.dataset.k) return; }
    const k = b.dataset.k, f = FN[k][0], cnt = {}; ROWS.forEach(([, t]) => { if (pass(t, k)) { const v = f(t); cnt[v] = (cnt[v] || 0) + 1; } });
    const R = b.getBoundingClientRect(), p = document.createElement('div'); p.id = 'fnp'; p.dataset.k = k;
    p.style.left = Math.max(8, Math.min(R.left, innerWidth - 285)) + scrollX + 'px'; p.style.top = R.bottom + scrollY + 4 + 'px';
    const vals = Object.keys(cnt).sort((a, z) => a.localeCompare(z));
    p.innerHTML = `<input placeholder="Найти значение…" style="width:100%" aria-label="Найти значение"><div class="l">${vals.map((v, i) => `<label><input type="checkbox" data-i="${i}" ${FV[k] && FV[k].has(v) ? 'checked' : ''}> <span style="flex:1">${E(v)}</span><span style="color:var(--mu)">${cnt[v]}</span></label>`).join('')}</div><div class="row" style="margin:0"><button class="b s" data-a="x">Сбросить</button><button class="b s p" data-a="ok">Готово</button></div>`;
    document.body.appendChild(p); const q = p.querySelector('input'); q.focus();
    q.oninput = () => p.querySelectorAll('label').forEach((l) => { l.style.display = l.textContent.toLowerCase().includes(q.value.toLowerCase()) ? '' : 'none'; });
    p.onchange = (e) => { if (e.target.dataset.i == null) return; const s = (FV[k] = FV[k] || new Set()), v = vals[+e.target.dataset.i]; if (e.target.checked) s.add(v); else s.delete(v); applyF(); };
    p.onclick = (e) => { const a = e.target.dataset.a; if (a == 'x') { delete FV[k]; applyF(); } if (a) p.remove(); };
  };
  document.addEventListener('mousedown', (e) => { const p = document.getElementById('fnp'); if (p && !p.contains(e.target) && !(e.target.classList && e.target.classList.contains('fnb'))) p.remove(); });
  document.addEventListener('keydown', (e) => { if (e.key == 'Escape') { const p = document.getElementById('fnp'); if (p) p.remove(); } if (e.key == '/' && S && S.view == 'tk' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { const q = document.getElementById('sq_tq'); if (q) { e.preventDefault(); q.focus(); } } });
  const _go = window.go;
  window.go = function () {
    _go.apply(this, arguments);
    const p = document.getElementById('fnp'); if (p) p.remove(); ROWS = [];
    if (!S || S.view != 'tk' || S.tf == 'gave' || S.tf == 'tome') return;
    try {
      document.querySelectorAll('#v td[data-t]').forEach((td) => {
        const tr = td.closest('tr'), t = T(+td.dataset.t); if (!tr || !t || tr.cells.length < 7) return; ROWS.push([tr, t]);
        const x = PRD(t); if (x) tr.cells[2].insertAdjacentHTML('beforeend', `<div style="font-size:11px;color:var(--mu);white-space:nowrap">${E(x)}</div>`);
      });
      const tb = ROWS.length && ROWS[0][0].closest('table'); if (!tb) return;
      const hd = tb.rows[0]; Object.keys(FN).forEach((k) => { const c = hd.cells[k]; if (c) c.insertAdjacentHTML('beforeend', `<button class="fnb" data-k="${k}" onclick="fnOpen(this)" title="Фильтр: ${FN[k][1]}" aria-label="Фильтр: ${FN[k][1]}">▼</button>`); });
      tb.insertAdjacentHTML('beforebegin', '<div style="display:flex;gap:10px;align-items:center"><span id="fn_c" style="color:var(--mu);font-size:13px"></span><button id="fn_r" class="b s" onclick="fnClr()" style="display:none">Сбросить фильтры колонок</button></div>');
      applyF();
    } catch (e) { }
  };
  if (typeof S !== 'undefined' && S) { try { go(); } catch (e) { } }
})();
