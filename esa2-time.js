/* ESA Control 2.0 · Этап 7: таймер.
   Ядро (запись кусков работы, вечерняя пауза, передача времени) — в index.html: tOwn, spent, tmStop, tkMove, tmSettle, wkAdd.
   Здесь — то, что видно на экране: «До вас», история работы по задаче, переданные задачи. */
(function () {
  'use strict';
  const p2 = (n) => String(n).padStart(2, '0');
  const hm = (ms) => { const d = new Date(ms + BK); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
  const dm = (ms) => bkDay(ms).split('-').reverse().slice(0, 2).join('.');
  const dur = (s) => { s = Math.round(s); if (s < 60) return s + ' сек'; const m = Math.round(s / 60); return m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч ' + p2(m % 60) + ' мин'; };
  window.tmDur = dur; window.tmHM = hm;

  /* Все куски работы без повторов: один и тот же кусок могли записать два устройства */
  window.wkPieces = function (test) {
    const seen = new Set(), L = [];
    (S.work || []).forEach((w) => (w.L || []).forEach((x) => {
      const k = w.emp + ':' + x[0] + ':' + x[1] + ':' + x[3]; if (seen.has(k) || (test && !test(w, x))) return;
      seen.add(k); L.push({ emp: w.emp, d: w.d, tid: x[0], a: x[1], b: x[2], f: x[3], cl: x[4], t: x[5], to: x[6], s: x[7] });
    }));
    return L.sort((a, b) => a.a - b.a);
  };

  /* Карточка задачи: кто работал раньше */
  window.tkPrev = function (t) {
    const L = t.pv || []; if (!L.length) return '';
    return `<div class="kv"><span>${t.emp == ME ? 'До вас' : 'До передачи'}</span><b>${L.map((x) => E(x.n || en(x.e)) + ' · ' + dur(x.s)).join('<br>')}</b></div><div class="kv"><span>Всего по задаче</span><b>${dur(spent(t))}</b></div>`;
  };
  /* Карточка задачи: когда работали */
  window.tkHist = function (t) {
    const L = wkPieces((w, x) => x[0] == t.id); if (!L.length) return '';
    const R = L.slice(-12).reverse();
    return `<div class="sec"><div class="st">Когда работали${L.length > 12 ? ' · последние 12 из ' + L.length : ''}</div><div class="sb"><div class="full">${R.map((x) => `<div style="padding:3px 0">${dm(x.a)} · ${x.f == 2 ? `${hm(x.a)} · задача передана: ${E(en(x.emp))} → ${E(x.to || '')}` : `${hm(x.a)}–${hm(x.b)} · ${dur((x.b - x.a) / 1000)} · ${E(en(x.emp))}${x.f == 1 ? ' <span class="tg wa">остановлен системой</span>' : ''}`}</div>`).join('')}</div></div></div>`;
  };

  /* Задачи, которые у сотрудника забрали: время остаётся за ним */
  function given() {
    const m = new Map(); if (ME == null) return [];
    (S.work || []).forEach((w) => { if (w.emp == ME) (w.L || []).forEach((x) => { if (x[3] == 2) { const o = m.get(x[0]); if (!o || o[1] < x[1]) m.set(x[0], x); } }); });
    return [...m.values()].filter((x) => !S.tasks.some((t) => t.id == x[0] && t.emp == ME)).sort((a, b) => b[1] - a[1]);
  }
  /* без задач, которые сотрудник видит и сам (время там уже учтено в t.pv) */
  window.tkGiven = () => given().filter((x) => !S.tasks.some((t) => t.id == x[0]));
  const _tk = V.tk;
  V.tk = function () {
    let h = _tk.call(V);
    if (S.tf != 'done' || ME == null) return h;
    const L = given(); if (!L.length) return h;
    return h + `<div class="c tw" style="margin-top:14px"><h3>Переданы другим <span class="tg">${L.length}</span></h3><p style="color:var(--mu);margin-bottom:8px">Вы начали эти задачи, потом их передали. Ваше время остаётся за вами.</p><table><tr><th>Задача</th><th>Компания</th><th>Передана</th><th>Ваше время</th></tr>${L.slice(0, 50).map((x) => `<tr style="color:var(--mu)"><td>${E(x[5])}</td><td>${E(cn(x[4]))}</td><td><span class="tg">передана → ${E(x[6] || '')}</span> ${dm(x[1])}</td><td class="tm">${fmt(x[7] || 0)}</td></tr>`).join('')}</table></div>`;
  };
  if (typeof S !== 'undefined' && S) { try { go(); } catch (e) { } }
})();
