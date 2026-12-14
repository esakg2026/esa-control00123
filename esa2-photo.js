/* ESA Control 2.0 · Этап 8: «Фото рабочего дня».
   Собирается из кусков работы по таймеру (S.work) и подписей пробелов (mk). Время — Бишкек (UTC+6).
   Норма: будни 8 часов, рабочий день 9:00–18:00. Кусок, остановленный системой, в «Записано» не входит. */
(function () {
  'use strict';
  const FROM = '2026-12-14', H = 36e5, p2 = (n) => String(n).padStart(2, '0');
  const MK = { lunch: 'Обед', call: 'Звонки и переписка', meet: 'Совещание', wait: 'Ждал документы', other: 'Другое' };
  const GC = { 'Сбор и первичка': '#2b7fd9', 'Банк, касса, платежи': '#14a8b8', 'Налоги и отчётность': '#e07b29', 'ЗП, кадры, соцфонд': '#8b5bd6', 'Закрытие 1С': '#1f9d55', 'Контроль и аудит': '#d4a017', 'Счет / АВР': '#c2306b', 'Спецпроцедуры': '#4d7c0f' };
  const XC = ['#b45309', '#0e7490', '#7c3aed', '#be185d', '#3f6212', '#9a3412'];
  const NOG = 'Без группы', col = (g) => (g == NOG ? '#94a3b8' : GC[g] || XC[[...g].reduce((a, c) => a + c.charCodeAt(0), 0) % XC.length]);
  const d0 = (d) => Date.parse(d + 'T00:00:00Z') - BK, addD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const wd = (d) => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7, today = () => bkDay(NOW());   // 0 — понедельник
  const WN = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'], WF = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
  const hm = (m) => tmHM(m), du = (s) => tmDur(s), dm = (d) => d.slice(8, 10) + '.' + d.slice(5, 7);
  const boss = () => ME == null || S.role == 'chief' || S.rr == 'aud';
  const st = document.createElement('style');
  st.textContent = `
  .fdk{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}.fdk .c b{display:block;font-size:24px;margin:2px 0}.fdk .c span{color:var(--mu);font-size:13px}
  .fdg{display:grid;grid-template-columns:minmax(0,2fr) minmax(250px,1fr);gap:14px;align-items:start}.fdg>*{min-width:0}
  .fdb{position:relative;height:34px;border-radius:8px;background:repeating-linear-gradient(45deg,transparent 0 5px,color-mix(in srgb,var(--mu) 22%,transparent) 5px 7px);border:1px solid var(--bd);overflow:hidden}.fdb.s{height:16px;border-radius:5px;min-width:220px}
  .fdb i{position:absolute;top:0;bottom:0;min-width:1px}.fdx{position:relative;height:16px;font-size:11px;color:var(--mu)}.fdx span{position:absolute;transform:translateX(-50%)}
  .fdr{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:10px;padding:9px 4px;border-bottom:1px solid var(--bd);align-items:center}.fdr.g{background:var(--soft);border-radius:8px;padding:8px;margin:4px 0;border:0}
  .fdl{display:flex;gap:8px 14px;flex-wrap:wrap;font-size:12px;color:var(--mu);margin-top:8px}.fdl i,.fdw i.q{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px}
  .fdw div.r{display:flex;justify-content:space-between;gap:10px;padding:5px 0}.fdw .m{height:5px;border-radius:3px;background:var(--soft);overflow:hidden}.fdw .m u{display:block;height:100%}
  .fdh{display:inline-block;width:20px;height:20px;border-radius:4px;border:1px solid var(--bd);margin-right:3px;vertical-align:middle}
  @media(max-width:900px){.fdk{grid-template-columns:1fr 1fr}.fdg{grid-template-columns:1fr}.fdr{grid-template-columns:84px minmax(0,1fr)}.fdr>:last-child{grid-column:2}}`;
  document.head.appendChild(st);

  /* ---------- Данные ---------- */
  let IX = null;   // сотрудник|день → куски; строится заново при каждой отрисовке
  function index() {
    IX = { P: {}, M: {} };
    wkPieces((w, x) => x[3] != 2).forEach((x) => { const k = x.emp + '|' + x.d; (IX.P[k] = IX.P[k] || []).push(x); });
    S.tasks.forEach((t) => { if (!t.run) return; const n = NOW(), c = capT(t.run), d = bkDay(t.run), k = t.emp + '|' + d; (IX.P[k] = IX.P[k] || []).push({ emp: t.emp, d, tid: t.id, a: t.run, b: Math.min(n, c), f: n >= c ? 1 : 0, live: n < c, cl: t.cl, t: t.t }); });
    (S.work || []).forEach((w) => { if (w.by == w.emp) (w.mk || []).forEach((m) => { const k = w.emp + '|' + w.d; (IX.M[k] = IX.M[k] || []).push({ a: m[0], b: m[1], k: m[2] }); }); });
  }
  const grp = (x) => { const t = S.tasks.find((q) => q.id == x.tid), b = (S.bp || []).find((q) => (t && t.bp ? q.id == t.bp : q.n == x.t)); return ((b && b.gr) || '').replace('отчетность', 'отчётность') || NOG; };
  const extra = (x) => { const t = S.tasks.find((q) => q.id == x.tid); return !!t && t.per == 'Разово'; };
  const cut = (L, R) => { let o = L; R.forEach((r) => { o = o.flatMap((g) => (r.b <= g.a || r.a >= g.b ? [g] : [{ a: g.a, b: r.a }, { a: r.b, b: g.b }].filter((z) => z.b > z.a))); }); return o; };
  const sum = (L) => L.reduce((a, x) => a + (x.b - x.a) / 1000, 0);
  function normOf(e, d) {
    const n = NOW(), t = today(); if (d > t || d < FROM || wd(d) > 4) return 0;
    if (e.hd && d < e.hd) return 0; if (e.fd && d > e.fd) return 0; if (e.off && !e.fd) return 0;
    if (d < t) return 28800; return Math.max(0, Math.min(1, (n - d0(d) - 9 * H) / (9 * H))) * 28800;
  }
  function day(e, d) {
    const k = e.id + '|' + d, P = (IX.P[k] || []).slice().sort((a, b) => a.a - b.a), z = d0(d), w0 = z + 9 * H, w1 = z + 18 * H, lim = d == today() ? Math.min(w1, NOW()) : w1;
    const mk = cut2(IX.M[k] || [], P), M = mk.filter((m) => m.k != 'lunch'), rec = sum(P.filter((x) => x.f != 1)), oth = sum(M), lun = sum(mk.filter((m) => m.k == 'lunch')), norm = normOf(e, d);
    let gaps = [];
    if (P.length || (wd(d) < 5 && norm)) {
      const last = P[P.length - 1], lo = wd(d) < 5 ? w0 : P.length ? Math.max(w0, P[0].a) : w0, hi = last && last.f == 1 ? Math.min(lim, last.a) : wd(d) < 5 ? lim : last ? Math.min(lim, last.b) : w0;
      if (hi > lo) gaps = cut(cut([{ a: lo, b: hi }], P), mk).filter((g) => g.b - g.a >= 3e5);
    }
    return { e, d, P, mk, gaps, rec, oth, lun, norm, un: Math.max(0, norm - rec - oth), sh: norm ? Math.round(((rec + oth) / norm) * 100) : null, forgot: P.some((x) => x.f == 1) };
  }
  function cut2(M, P) { return M.flatMap((m) => cut([{ a: m.a, b: m.b }], P).map((g) => ({ ...g, k: m.k }))).sort((a, b) => a.a - b.a); }
  const tot = (D) => { const n = D.reduce((a, x) => a + x.norm, 0), r = D.reduce((a, x) => a + x.rec, 0), o = D.reduce((a, x) => a + x.oth, 0); return { norm: n, rec: r, oth: o, un: D.reduce((a, x) => a + x.un, 0), sh: n ? Math.round(((r + o) / n) * 100) : null, days: D.filter((x) => x.P.length).length }; };
  const team = () => { const A = S.emps.filter((e) => !(e.off && !(S.work || []).some((w) => w.emp == e.id))); if (ME == null || S.rr == 'aud') return A; const c = new Set(S.tasks.filter((t) => t.st != 'done' && myCl(t.cl)).map((t) => t.emp)); return A.filter((e) => e.id == ME || (c.has(e.id) && e.r != 'chief')); };

  /* ---------- Состояние ---------- */
  let TAB = 'team', WHO = null, PER = 'd', DAY = null, USR = null;
  window.fdGo = (o) => { if ('tab' in o) { TAB = o.tab; WHO = null; } if ('who' in o) WHO = o.who; if ('per' in o) PER = o.per; if ('day' in o) DAY = o.day; go(); };
  window.fdMv = (n) => { if (PER == 'm') { const ym = ymAdd(DAY.slice(0, 7), n); DAY = ym + '-01'; } else DAY = addD(DAY, n * (PER == 'w' ? 7 : 1)); if (DAY > today()) DAY = today(); go(); };
  window.fdMy = () => { TAB = 'me'; WHO = null; PER = 'd'; DAY = today(); S.view = 'fd'; go(); };
  const range = () => { let a, b; if (PER == 'd') return [DAY]; if (PER == 'w') { a = addD(DAY, -wd(DAY)); b = addD(a, 6); } else { a = DAY.slice(0, 8) + '01'; b = addD(ymAdd(DAY.slice(0, 7), 1) + '-01', -1); } const L = []; for (let d = a; d <= b && d <= today(); d = addD(d, 1)) L.push(d); return L; };

  /* Подписать пробел: только свой день */
  window.fdMk = function (a, b, k) {
    const d = bkDay(a), mine = (S.work || []).filter((w) => w.emp == ME && w.by == ME && w.d == d);
    mine.forEach((w) => { if (w.mk) { const n = w.mk.filter((m) => m[1] <= a || m[0] >= b); if (n.length) w.mk = n; else delete w.mk; } });
    if (k) {
      let w = mine[0]; if (!w) { w = { id: nid(S), emp: ME, by: ME, d, dv: 'mk', L: [] }; S.work.push(w); }
      w.mk = (w.mk || []).concat([[Math.round(a), Math.round(b), k]]).sort((x, y) => x[0] - y[0]).slice(0, 100);
    }
    save(); go();
  };

  /* ---------- Рисование ---------- */
  const scale = (D) => { let a = 9, b = 18; D.forEach((x) => x.P.forEach((p) => { const z = d0(x.d); a = Math.min(a, Math.floor((p.a - z) / H)); b = Math.max(b, Math.ceil((p.b - z) / H)); })); return [Math.max(0, a), Math.min(24, b)]; };
  function bar(x, [A, B], small) {
    const z = d0(x.d) + A * H, w = (B - A) * H, pos = (p) => `left:${((p.a - z) / w) * 100}%;width:${Math.max(0.15, ((p.b - p.a) / w) * 100)}%`;
    const m = x.mk.map((g) => `<i style="${pos(g)};background:${g.k == 'lunch' ? 'color-mix(in srgb,var(--mu) 22%,var(--cd))' : 'color-mix(in srgb,var(--mu) 55%,var(--cd))'}" title="${hm(g.a)}–${hm(g.b)} · ${MK[g.k]}"></i>`).join('');
    const p = x.P.map((g) => `<i style="${pos(g)};background:${col(grp(g))};${g.f == 1 ? 'opacity:.3' : ''}" title="${hm(g.a)}–${g.live ? 'сейчас' : hm(g.b)} · ${E(grp(g))} · ${E(cn(g.cl))} · ${E(g.t)}${g.f == 1 ? ' · остановлен системой' : ''}"></i>`).join('');
    return `<div class="fdb ${small ? 's' : ''}">${m}${p}</div>`;
  }
  const axis = ([A, B]) => `<div class="fdx">${Array.from({ length: B - A + 1 }, (_, i) => `<span style="left:${(i / (B - A)) * 100}%">${A + i}</span>`).join('')}</div>`;
  const legend = (D) => { const g = [...new Set(D.flatMap((x) => x.P.map(grp)))]; return `<div class="fdl">${g.map((x) => `<span><i style="background:${col(x)}"></i>${E(x)}</span>`).join('')}<span><i style="background:color-mix(in srgb,var(--mu) 55%,var(--cd))"></i>прочая работа</span><span><i style="background:color-mix(in srgb,var(--mu) 22%,var(--cd))"></i>обед</span><span>штриховка — таймер не шёл</span></div>`; };
  function where(D, clients) {
    const G = {}, C = {}, W = {}; D.forEach((x) => { x.P.forEach((p) => { if (p.f == 1) return; const s = (p.b - p.a) / 1000, g = grp(p); G[g] = (G[g] || 0) + s; C[p.cl] = (C[p.cl] || 0) + s; (W[p.cl] = W[p.cl] || new Set()).add(x.e.id); }); if (x.oth) G['Прочая работа'] = (G['Прочая работа'] || 0) + x.oth; });
    const list = (O, nm, cl, n) => { const L = Object.entries(O).sort((a, b) => b[1] - a[1]), T = L.reduce((a, x) => a + x[1], 0); return L.slice(0, n).map(([k, v]) => `<div class="r"><span>${nm(k)}</span><b>${du(v)}</b></div><div class="m"><u style="width:${(v / T) * 100}%;background:${cl(k)}"></u></div>`).join('') || '<span style="color:var(--mu)">Таймер не включали</span>'; };
    return `<div class="fdw"><div class="c" style="margin-bottom:14px"><h3>${clients ? 'Куда уходит время' : 'На что ушло время'}</h3>${list(G, (k) => `<i class="q" style="background:${k == 'Прочая работа' ? 'var(--mu)' : col(k)}"></i>${E(k)}`, (k) => (k == 'Прочая работа' ? 'var(--mu)' : col(k)), 12)}</div>
      <div class="c"><h3>${clients ? 'Самые тяжёлые клиенты' : 'По клиентам'}</h3>${list(C, (k) => E(cn(+k)) + (clients ? ` <span style="color:var(--mu);font-size:12px">· ${W[k].size} чел.</span>` : ''), () => 'var(--ac)', clients ? 5 : 15)}</div></div>`;
  }
  const kpi = (A) => `<div class="fdk">${A.map((x) => `<div class="c"><span>${x[0]}</span><b>${x[1]}</b><span>${x[2]}</span></div>`).join('')}</div>`;

  function oneDay(e) {
    const x = day(e, DAY), sc = scale([x]), own = ME != null && e.id == ME, P = x.P, now = DAY == today();
    const k = kpi([['Записано по таймеру', du(x.rec), P.length ? `с ${hm(P[0].a)} до ${P[P.length - 1].live ? 'сейчас' : hm(P[P.length - 1].b)}` : 'таймер не включали'], ['Прочая работа', du(x.oth), 'подписанные пробелы'], ['Доля от нормы', x.sh == null ? '—' : x.sh + '%', x.norm ? `из ${du(x.norm)}${now && x.norm < 28800 ? ' к этому часу' : ''}` : 'в этот день нормы нет'], ['Не учтено', du(x.un), x.lun ? 'обед ' + du(x.lun) : 'обед не отмечен']]);
    // лента: куски, подписи, пробелы; быстрые закрытия (до 2 минут) подряд — одной строкой
    const R = P.map((p) => ({ a: p.a, p })).concat(x.mk.map((m) => ({ a: m.a, m })), x.gaps.map((g) => ({ a: g.a, g }))).sort((a, b) => a.a - b.a), out = [];
    const line = (p) => `<div class="fdr"><span class="tm" style="font-size:12px">${hm(p.a)}–${p.live ? 'сейчас' : hm(p.b)}</span><span><b style="cursor:pointer;font-weight:600" onclick="${S.tasks.some((t) => t.id == p.tid) ? `tkCard(${p.tid})` : `toast('Задача вам больше не видна: её передали или удалили')`}">${E(p.t)}</b><br><span style="font-size:12px;color:var(--mu)"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${col(grp(p))}"></i> ${E(grp(p))} · ${E(cn(p.cl))}${extra(p) ? ' · <span class="tg">внеплановая</span>' : ''}${p.f == 1 ? ' · <span class="tg wa">остановлен системой</span>' : ''}</span></span><b style="white-space:nowrap;${p.f == 1 ? 'text-decoration:line-through;color:var(--mu)' : ''}">${du((p.b - p.a) / 1000)}</b></div>`;
    const btns = (g, c) => Object.entries(MK).map(([k2, t]) => `<button class="b s ${c == k2 ? 'p' : ''}" onclick="fdMk(${g.a},${g.b},${c == k2 ? "''" : `'${k2}'`})">${t}</button>`).join(' ');
    for (let i = 0; i < R.length; i++) {
      const q = R[i], short = (r) => r && r.p && !r.p.live && r.p.f != 1 && r.p.b - r.p.a < 12e4;
      if (short(q)) { let j = i; while (short(R[j + 1])) j++; if (j - i >= 2) { const L = R.slice(i, j + 1).map((r) => r.p); out.push(`<details style="border-bottom:1px solid var(--bd);padding:9px 4px"><summary style="cursor:pointer"><span class="tm" style="font-size:12px">${hm(L[0].a)}–${hm(L[L.length - 1].b)}</span> Быстрые закрытия: ${L.length} · ${du(sum(L))}</summary>${L.map(line).join('')}</details>`); i = j; continue; } }
      if (q.p) out.push(line(q.p));
      else if (q.m) out.push(`<div class="fdr g"><span class="tm" style="font-size:12px">${hm(q.m.a)}–${hm(q.m.b)}</span><span>${MK[q.m.k]}${own ? `<details style="display:inline-block;margin-left:8px"><summary style="cursor:pointer;color:var(--ac);font-size:12px">изменить</summary><div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">${btns(q.m, q.m.k)}</div></details>` : ''}</span><b>${du((q.m.b - q.m.a) / 1000)}</b></div>`);
      else out.push(`<div class="fdr g" style="opacity:.95"><span class="tm" style="font-size:12px">${hm(q.g.a)}–${hm(q.g.b)}</span><span style="color:var(--mu)">Не учтено${own ? `<div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">${btns(q.g)}</div>` : ''}</span><b style="color:var(--mu)">${du((q.g.b - q.g.a) / 1000)}</b></div>`);
    }
    return `${DAY < FROM ? '<div class="c" style="margin-bottom:14px">Записи по часам идут с 14 декабря 2026 года. За более ранние дни данных нет.</div>' : ''}${x.forgot ? '<div class="tg wa" style="display:block;white-space:normal;padding:10px;margin-bottom:14px"><b>Таймер забыли выключить.</b> Его остановила система, это время не входит в «Записано».</div>' : ''}${k}
      <div class="c" style="margin-bottom:14px"><h3>День по часам</h3>${bar(x, sc)}${axis(sc)}${legend([x])}</div>
      <div class="fdg"><div class="c"><h3>Лента дня</h3>${out.join('') || '<span style="color:var(--mu)">Записей нет</span>'}</div>${where([x])}</div>`;
  }
  function onePeriod(e) {
    const D = range().map((d) => day(e, d)), t = tot(D), V2 = D.filter((x) => wd(x.d) < 5 || x.P.length).reverse(), sc = scale(D);
    let prev = ''; if (PER == 'm') { const pm = ymAdd(DAY.slice(0, 7), -1); if (pm + '-31' >= FROM) { const L = []; for (let d = pm + '-01'; d.slice(0, 7) == pm; d = addD(d, 1)) L.push(day(e, d)); const q = tot(L); if (q.sh != null) prev = ` · в прошлом месяце ${q.sh}%`; } }
    return `${kpi([['Записано', du(t.rec), t.oth ? 'и прочая работа ' + du(t.oth) : 'по таймеру'], ['Доля от нормы', t.sh == null ? '—' : t.sh + '%', t.norm ? 'из ' + du(t.norm) + prev : 'нормы нет'], ['Не учтено', du(t.un), 'за наступившие будни'], ['В среднем за день', t.days ? du(t.rec / t.days) : '—', `дней с таймером: ${t.days}`]])}
      <div class="fdg"><div class="c tw"><h3>По дням</h3><table><tr><th>День</th><th style="width:45%">${sc[0]}:00–${sc[1]}:00</th><th>Записано</th><th>Доля</th><th>Не учтено</th></tr>${V2.map((x) => `<tr style="cursor:pointer" onclick="fdGo({per:'d',day:'${x.d}'})"><td><b>${dm(x.d)}</b> ${WN[wd(x.d)]}${x.forgot ? ' <span class="tg wa">забыл таймер</span>' : ''}</td><td>${bar(x, sc, 1)}</td><td>${x.rec || x.P.length ? du(x.rec) : '—'}${x.oth ? `<br><span style="font-size:11px;color:var(--mu)">+ ${du(x.oth)}</span>` : ''}</td><td>${x.sh == null ? '—' : x.sh + '%'}</td><td>${x.norm ? du(x.un) : '—'}</td></tr>`).join('') || '<tr><td colspan=5>Данных нет</td></tr>'}</table>${legend(D)}</div>${where(D)}</div>`;
  }
  function teamDay() {
    const D = team().map((e) => day(e, DAY)), A = D.filter((x) => x.P.length).sort((a, b) => b.rec - a.rec), N = D.filter((x) => !x.P.length && !(x.e.fd && x.e.fd < DAY)), sc = scale(A), all = A.reduce((a, x) => a + x.rec, 0), L = A.flatMap((x) => x.P.filter((p) => p.live).map((p) => [x.e, p]));
    return `<div class="fdg"><div><div class="c tw" style="margin-bottom:14px"><h3>Команда <span style="font-weight:400;color:var(--mu);font-size:13px">записали всего ${du(all)}</span></h3><table><tr><th>Сотрудник</th><th style="width:40%">${sc[0]}:00–${sc[1]}:00</th><th>Записано</th><th>Не учтено</th><th>Работа</th></tr>${A.map((x) => `<tr style="cursor:pointer" onclick="fdGo({who:${x.e.id}})"><td><b>${E(x.e.n)}</b>${x.e.id == ME ? ' (я)' : ''}${x.forgot ? '<br><span class="tg wa">забыл таймер</span>' : ''}</td><td>${bar(x, sc, 1)}</td><td>${du(x.rec)}${x.oth ? `<br><span style="font-size:11px;color:var(--mu)">+ ${du(x.oth)}</span>` : ''}</td><td>${x.norm ? du(x.un) : '—'}</td><td style="white-space:nowrap">${hm(x.P[0].a)}–${x.P[x.P.length - 1].live ? 'сейчас' : hm(x.P[x.P.length - 1].b)}</td></tr>`).join('') || `<tr><td colspan=5>${DAY < FROM ? 'Записи по часам идут с 14 декабря 2026 года' : 'В этот день таймер никто не включал'}</td></tr>`}</table>${A.length ? legend(A) : ''}${N.length && DAY >= FROM ? `<p style="color:var(--mu);font-size:13px;margin-top:10px">Таймер не включали: ${N.map((x) => `<span style="cursor:pointer;text-decoration:underline dotted" onclick="fdGo({who:${x.e.id}})">${E(x.e.n)}</span>`).join(', ')}</p>` : ''}</div>
      ${DAY == today() ? `<div class="c"><h3>Сейчас в работе <span class="tg ${L.length ? 'ok' : ''}">${L.length}</span></h3>${L.map(([e, p]) => `<div class="fdr"><span class="tm" style="font-size:12px">с ${hm(p.a)}</span><span><b>${E(e.n)}</b><br><span style="font-size:12px;color:var(--mu)">${E(p.t)} · ${E(cn(p.cl))}</span></span><b>${du((p.b - p.a) / 1000)}</b></div>`).join('') || '<span style="color:var(--mu)">Сейчас таймер ни у кого не идёт</span>'}</div>` : ''}</div>${where(A, 1)}</div>`;
  }
  function teamPer() {
    const R = range(), T = team().map((e) => { const D = R.map((d) => day(e, d)); return { e, D, t: tot(D) }; }), A = T.filter((x) => x.t.days).sort((a, b) => b.t.rec - a.t.rec), N = T.filter((x) => !x.t.days);
    const cell = (x) => { const wk = wd(x.d) > 4, s = x.sh || 0, bg = x.P.length ? (wk ? '#7cc0e8' : s >= 80 ? '#15803d' : s >= 50 ? '#4ade80' : '#bbf7d0') : x.norm ? 'repeating-linear-gradient(45deg,#fdba74 0 3px,transparent 3px 6px)' : 'transparent'; return `<span class="fdh" style="background:${bg}" title="${dm(x.d)} ${WN[wd(x.d)]} · ${x.P.length ? du(x.rec) : 'таймер не включали'}${x.sh != null ? ' · ' + x.sh + '%' : ''}"></span>`; };
    return `<div class="fdg"><div class="c tw"><h3>Команда <span style="font-weight:400;color:var(--mu);font-size:13px">записали всего ${du(A.reduce((a, x) => a + x.t.rec, 0))}</span></h3><table><tr><th>Сотрудник</th><th>Дни</th><th>Записано</th><th>Доля нормы</th><th>Не учтено</th><th>Дней с таймером</th></tr>${A.map((x) => `<tr style="cursor:pointer" onclick="fdGo({who:${x.e.id}})"><td><b>${E(x.e.n)}</b>${x.e.id == ME ? ' (я)' : ''}</td><td style="min-width:${Math.min(R.length, 10) * 23}px">${x.D.map(cell).join('')}</td><td>${du(x.t.rec)}${x.t.oth ? `<br><span style="font-size:11px;color:var(--mu)">+ ${du(x.t.oth)}</span>` : ''}</td><td>${x.t.sh == null ? '—' : x.t.sh + '%'}</td><td>${du(x.t.un)}</td><td>${x.t.days}</td></tr>`).join('') || '<tr><td colspan=6>За этот период таймер никто не включал</td></tr>'}</table><div class="fdl"><span><i style="background:#15803d"></i>от 80% нормы</span><span><i style="background:#4ade80"></i>50–79%</span><span><i style="background:#bbf7d0"></i>меньше половины</span><span><i style="background:#fdba74"></i>будний день без таймера</span><span><i style="background:#7cc0e8"></i>работа в выходной</span></div>${N.length ? `<p style="color:var(--mu);font-size:13px;margin-top:10px">Таймер не включали: ${N.map((x) => E(x.e.n)).join(', ')}</p>` : ''}</div>${where(A.flatMap((x) => x.D), 1)}</div>`;
  }

  NAV.splice(NAV.findIndex((n) => n[0] == 'ck') + 1, 0, ['fd', 'Фото рабочего дня', '◔', 'admin head chief emp']);
  TITLE.fd = 'Фото рабочего дня';
  V.fd = function () {
    if (USR !== LG) { USR = LG; TAB = 'team'; WHO = null; PER = 'd'; DAY = null; }   // вошёл другой человек
    index(); if (!DAY) DAY = today();
    const b = boss(), self = ME != null && S.emps.find((e) => e.id == ME); if (!b || (TAB == 'me' && !self)) TAB = b ? 'team' : 'me';
    const who = TAB == 'me' ? self : WHO != null ? S.emps.find((e) => e.id == WHO) : null, R = range();
    const lbl = PER == 'd' ? `${dm(DAY)}.${DAY.slice(0, 4)}, ${WF[wd(DAY)]}` : PER == 'w' ? `${dm(addD(DAY, -wd(DAY)))} – ${dm(addD(DAY, 6 - wd(DAY)))}` : moN(DAY.slice(0, 7));
    const head = `${b && self ? `<div class="row"><button class="b s ${TAB == 'team' ? 'p' : ''}" onclick="fdGo({tab:'team'})">Команда</button><button class="b s ${TAB == 'me' ? 'p' : ''}" onclick="fdGo({tab:'me'})">Мой день</button></div>` : ''}
      <div class="row" style="align-items:center;margin-bottom:12px">${TAB == 'team' && who ? `<button class="b s" onclick="fdGo({who:null})">← Команда</button><b>${E(who.n)}</b>` : ''}<span style="display:flex;gap:4px">${[['d', 'День'], ['w', 'Неделя'], ['m', 'Месяц']].map((x) => `<button class="b s ${PER == x[0] ? 'p' : ''}" onclick="fdGo({per:'${x[0]}'})">${x[1]}</button>`).join('')}</span><button class="b s" onclick="fdMv(-1)" aria-label="Назад">‹</button><b style="min-width:150px;text-align:center">${lbl}</b><button class="b s" onclick="fdMv(1)" aria-label="Вперёд" ${R[R.length - 1] >= today() ? 'disabled' : ''}>›</button>${DAY != today() ? `<button class="b s" onclick="fdGo({day:'${today()}'})">Сегодня</button>` : ''}</div>`;
    return head + (who ? (PER == 'd' ? oneDay(who) : onePeriod(who)) : PER == 'd' ? teamDay() : teamPer()) + '<p style="color:var(--mu);font-size:12px;margin-top:14px">Пробел в таймере не нарушение: звонки, переписку и обед таймером не отмечают. Праздники считаются обычными будними днями. Видны последние 70 дней.</p>';
  };
  const _go = window.go;
  window.go = function () {
    _go.apply(this, arguments);
    if (ME != null) document.querySelectorAll('#tbar .tm').forEach((e) => { e.style.cursor = 'pointer'; e.title = 'Открыть мой день'; e.onclick = fdMy; });
  };
  setInterval(() => { if (S && S.view == 'fd' && DAY == today() && document.visibilityState != 'hidden' && !document.querySelector('#v details[open]')) softRender(); }, 60000);
  if (typeof S !== 'undefined' && S) { try { go(); } catch (e) { } }
})();
