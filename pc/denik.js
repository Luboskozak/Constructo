/* Constructo 5.55: Stavební deník podle zákona (§ 166 zák. 283/2021 Sb., příloha č. 12 vyhl. 131/2024 Sb.) – window.CXDenik.
   Jedna stavba = jeden deník pro všechny firmy. Záznamy píší všichni jako dřív (Deník → Nový záznam). Tady jsou:
   - Úvodní listy (část A přílohy 12) – vyplní se samy z údajů stavby, firem a rolí, doplní se jen chybějící,
   - Denní listy (části B a C) – jeden den = jeden list s pořadovým číslem; pracovníci z Docházky, počasí, práce, dodávky,
     mechanizace, prašnost, přístupnost, další záznamy. Uzavřením se list i jeho záznamy zamknou (nejde přepsat ani smazat),
     oprava = nový záznam „Oprava k …“. Každý uzavřený list nese otisk SHA-256 obsahu i předchozího listu (řetěz – změna se pozná).
   - Podpis: v aplikaci (prostý) a kvalifikovaný – Stáhnout PDF k podpisu → podepsat v Adobe Readeru certifikátem PostSignum
     (Česká pošta) nebo autorizačním razítkem ČKAIT s časovým razítkem → Nahrát podepsané PDF (uloží se na Disk Google).
   Data: listy jsou záznamy D.diary s kind 'denlist' (synchronizují se jako všechny záznamy – skript Google se nemění),
   úvodní údaje v D.project.denikUvod. */
(function () {
  'use strict';
  let H = null;
  const S = {tab: 'listy', den: '', uvodEd: false};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const $ = (s, el) => (el || document).querySelector(s);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const isZapis = e => e && !e.kind;
  const D = () => H.data();
  const listy = () => D().diary.filter(e => e.kind === 'denlist');
  const uzavrene = () => listy().filter(l => l.stav === 'uzavren').sort((a, b) => (a.cislo || 0) - (b.cislo || 0));
  const listDne = d => listy().find(l => l.date === d);
  const fmt = d => H.fmtDY(d);
  const kdyCas = a => a ? new Date(a).toLocaleString('cs-CZ', {day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '';
  const DOW = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = dt => dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  const addD = (s, n) => { const x = pd(s); x.setDate(x.getDate() + n); return iso(x); };
  const dalsiPracovni = s => { let x = addD(s, 1); while ([0, 6].includes(pd(x).getDay())) x = addD(x, 1); return x; };

  // ---------- zámek: záznam je zamčený, když je v uzavřeném listu ----------
  function zamek(e) {
    if (!e || !isZapis(e)) return null;
    for (const l of uzavrene()) if ((l.zaznamy || []).some(z => z.id === e.id)) return l;
    return null;
  }
  // záznamy, které patří do listu dne d: ten den + dřívější, které ještě v žádném uzavřeném listu nejsou (dodatečné)
  // 5.57: do deníku patří jen zvláštní zápisy podle zákona (B.2: převzetí, zakrytí, TDS, vícepráce, škody…), opravy a záznamy
  // napsané přímo v Deníku. Úkoly, zprávy a Denní záznamy z Managementu se do denního listu nepropisují.
  const B2_ZAKON = new Set(['predani', 'preruseni', 'poddod', 'bozp', 'zkouska', 'zakryti', 'zmena', 'viceprace', 'prejimka', 'skoda', 'vady', 'kontrola', 'opravaz']);
  const doListu = e => isZapis(e) && (B2_ZAKON.has(e.typ) || !!e.oprava || (!!e.denik && e.akce !== 'ukol'));
  function zaznamyListu(d) {
    const v = new Set(); uzavrene().forEach(l => (l.zaznamy || []).forEach(z => v.add(z.id)));
    return D().diary.filter(e => doListu(e) && !v.has(e.id) && (e.date || '') <= d).sort((a, b) => ((a.date || '') + (a.at || '')).localeCompare((b.date || '') + (b.at || '')));
  }

  // ---------- otisk SHA-256 (kanonický JSON se seřazenými klíči) ----------
  const kanon = x => Array.isArray(x) ? '[' + x.map(kanon).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).filter(k => x[k] !== undefined && k !== '_ts').sort().map(k => JSON.stringify(k) + ':' + kanon(x[k])).join(',') + '}' : JSON.stringify(x === undefined ? null : x);
  async function sha(s) { const b = await crypto.subtle.digest('SHA-256', typeof s === 'string' ? new TextEncoder().encode(s) : s); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const obsahListu = l => ({stavba: l.stavba, cislo: l.cislo, date: l.date, lide: l.lide, pocasi: l.pocasi, stavSt: l.stavSt, prace: l.prace, cinnosti: l.cinnosti, souhrnGD: l.souhrnGD, dodavky: l.dodavky, stroje: l.stroje, prasnost: l.prasnost, pristupnost: l.pristupnost, zaznamy: l.zaznamy, uzavrel: l.uzavrel, uzavrenAt: l.uzavrenAt, prevHash: l.prevHash || ''});
  const snimek = e => ({id: e.id, date: e.date, at: e.at, by: e.by || e.owner || '', strana: e.strana || '', typ: e.typ || 'prace', text: e.text || '', komu: e.komu || [], mista: (e.mista || (e.misto ? [e.misto] : [])).map(m => [m.room, m.fname].filter(Boolean).join(' · ')), att: (e.att || []).map(a => a.id || a.url || '').filter(Boolean), oprava: e.oprava || '', editedAt: e.editedAt || ''});

  // ---------- druhy záznamů podle přílohy 12, část B.2 ----------
  const DRUHY_B2 = {predani: 'a) předání a převzetí staveniště', preruseni: 'b) zahájení, přerušení a obnovení prací', poddod: 'c) nástup a ukončení poddodavatelů', bozp: 'd–e) školení a opatření BOZP, PO, ŽP', zkouska: 'l) kontroly, zkoušky a měření', zakryti: 'm) souhlas se zakrytím prací', zmena: 'n) změny a odchylky od dokumentace', viceprace: 'o) vícepráce, překážky, skutečnosti pro smlouvu', prejimka: 'p, r) přejímky prací a díla', skoda: 'q) škody, havárie, úrazy', vady: 's) odstranění vad a nedodělků', kontrola: 't) kontrolní prohlídky, TDS', problem: 'problém na stavbě', info: 'informace'};

  // ---------- počasí (Open-Meteo, zdarma, bez klíče) podle polohy stavby ----------
  const WMO = {0: 'jasno', 1: 'skoro jasno', 2: 'polojasno', 3: 'zataženo', 45: 'mlha', 48: 'mlha s námrazou', 51: 'slabé mrholení', 53: 'mrholení', 55: 'silné mrholení', 61: 'slabý déšť', 63: 'déšť', 65: 'silný déšť', 66: 'mrznoucí déšť', 67: 'mrznoucí déšť', 71: 'slabé sněžení', 73: 'sněžení', 75: 'silné sněžení', 77: 'sněhová zrna', 80: 'přeháňky', 81: 'přeháňky', 82: 'silné přeháňky', 85: 'sněhové přeháňky', 86: 'sněhové přeháňky', 95: 'bouřka', 96: 'bouřka s kroupami', 99: 'bouřka s kroupami'};
  async function polohaStavby() {
    const p = H.projekt(); if (p.gps && typeof p.gps.lat === 'number') return p.gps;
    const a = [p.ulice, [p.psc, p.mesto].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    if (a) { try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=cz&q=' + encodeURIComponent(a)); const j = await r.json(); if (j && j[0]) return {lat: +j[0].lat, lng: +j[0].lon}; } catch (e) {} }
    return {lat: 50.0873, lng: 14.4323};   // Hybernská 8, Praha 1
  }
  async function nactiPocasi(d) {
    const g = await polohaStavby(), dnes = iso(new Date());
    const base = d < addD(dnes, -60) ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
    const u = base + '?latitude=' + g.lat.toFixed(4) + '&longitude=' + g.lng.toFixed(4) + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&hourly=temperature_2m,weather_code&timezone=Europe%2FPrague&start_date=' + d + '&end_date=' + d;
    const j = await (await fetch(u)).json(), dd = j.daily || {}, hh = j.hourly || {};
    if (!dd.time || !dd.time.length) throw new Error('Počasí pro tento den není k dispozici.');
    const t = i => hh.temperature_2m && hh.temperature_2m[i] != null ? Math.round(hh.temperature_2m[i]) : null;
    return {popis: WMO[dd.weather_code[0]] || '', rano: t(7), poledne: t(12), vecer: t(17), min: Math.round(dd.temperature_2m_min[0]), max: Math.round(dd.temperature_2m_max[0]), srazky: Math.round((dd.precipitation_sum[0] || 0) * 10) / 10, vitr: Math.round(dd.wind_speed_10m_max[0] || 0), zdroj: 'Open-Meteo', auto: true, den: d, at: new Date().toISOString()};
  }
  const pocasiTxt = p => p ? [p.popis, p.rano != null ? `ráno ${p.rano} °C` : '', p.poledne != null ? `poledne ${p.poledne} °C` : '', p.vecer != null ? `večer ${p.vecer} °C` : '', p.srazky ? `srážky ${String(p.srazky).replace('.', ',')} mm` : 'bez srážek', p.vitr != null ? `vítr do ${p.vitr} km/h` : ''].filter(Boolean).join(', ') + (p.rucne ? '' : '') : '';

  // ---------- list dne (rozpracovaný se ukládá průběžně) ----------
  function zalozList(d) {
    let l = listDne(d);
    if (!l) { l = {id: 'dl-' + d + '-' + uid(), kind: 'denlist', date: d, stav: 'otevren', lide: [], pocasi: null, stavSt: '', prace: '', dodavky: '', stroje: '', prasnost: {ano: false, text: ''}, pristupnost: {ano: false, text: ''}, podpisy: []}; D().diary.push(l); }
    return l;
  }
  const lzePsat = () => !H.ro() && H.pise();
  const lzeUzavrit = () => !H.ro() && (H.vedeni() || H.adm());

  // 5.55: počasí se do listu zapisuje SAMO (Open-Meteo podle adresy stavby) – při otevření dne, v přehledu a při uzavření;
  // dnešní den se obnovuje, dokud není uzavřený (nejvýš jednou za hodinu). Ručně napsané počasí se nepřepisuje.
  const pocChybi = new Set();
  function pocTreba(d) {
    const dnes = iso(new Date()); if (!d || d > dnes || H.ro() || !lzePsat() || pocChybi.has(d)) return false;
    const l = listDne(d); if (l && l.stav === 'uzavren') return false;
    if (l && l.pocasi && l.pocasi.rucne) return false;
    if (!l || !l.pocasi) return true;
    return d === dnes && (!l.pocasi.at || Date.now() - new Date(l.pocasi.at).getTime() > 3600e3);
  }
  async function autoPocasi(d) {
    if (!pocTreba(d) || S.pocBezi) return false;
    S.pocBezi = d;
    try { const p = await nactiPocasi(d), l = zalozList(d); if (l.stav !== 'uzavren' && !(l.pocasi && l.pocasi.rucne)) { l.pocasi = p; H.commitTise(); } }
    catch (e) { pocChybi.add(d); }
    finally { S.pocBezi = ''; }
    return true;
  }
  async function autoPocasiVse(ds) { let zm = false; for (const d of ds) zm = (await autoPocasi(d)) || zm; if (zm || ds.length) H.prekresli(); }
  // ---------- vykreslení ----------
  function grab() {
    const v = $('.dz-wrap'); if (!v) return;
    const l = S.den && listDne(S.den); if (!l || l.stav === 'uzavren') return;
    const val = id => { const x = $('#' + id, v); return x ? x.value : undefined; };
    const ch = id => { const x = $('#' + id, v); return x ? x.checked : undefined; };
    let zm = false; const set = (k, x) => { if (x !== undefined && l[k] !== x) { l[k] = x; zm = true; } };
    const er = ch('dz-elrev'); if (er !== undefined && er !== !!(l.elRevize && l.elRevize.ano)) { l.elRevize = er ? {ano: true, kdo: H.kdo(), at: new Date().toISOString()} : null; zm = true; }
    set('stavSt', val('dz-stavst')); set('souhrnGD', val('dz-souhrn')); set('prace', val('dz-prace')); set('dodavky', val('dz-dod')); set('stroje', val('dz-stroje'));
    if (ch('dz-pras') !== undefined) { const o = {ano: ch('dz-pras'), text: val('dz-prast') || ''}; if (kanon(o) !== kanon(l.prasnost)) { l.prasnost = o; zm = true; } }
    if (ch('dz-pris') !== undefined) { const o = {ano: ch('dz-pris'), text: val('dz-prist') || ''}; if (kanon(o) !== kanon(l.pristupnost)) { l.pristupnost = o; zm = true; } }
    const lt = val('dz-lideruc'); if (lt !== undefined) { const ruc = lt.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const [j, f] = s.split(/\s+[–-]\s+/); return {jmeno: (j || '').trim(), firma: (f || '').trim(), zdroj: 'rucne'}; }); const nove = (l.lide || []).filter(x => x.zdroj !== 'rucne').concat(ruc); if (kanon(nove) !== kanon(l.lide || [])) { l.lide = nove; zm = true; } }
    const pt = val('dz-pocruc'); if (pt !== undefined && (!l.pocasi || l.pocasi.rucne) && pt.trim() !== ((l.pocasi && l.pocasi.text) || '')) { l.pocasi = pt.trim() ? {rucne: true, text: pt.trim()} : null; zm = true; }
    return zm;
  }
  function vykresli(el) {
    const fa = document.activeElement, fid = fa && el.contains(fa) && fa.id, sel = fid && fa.selectionStart != null ? [fa.selectionStart, fa.selectionEnd] : null;
    if (!S.bezGrab && grab()) H.commitTise(); S.bezGrab = false;
    el.innerHTML = `<div class="dz-wrap">${S.tab === 'uvod' ? uvodHtml() : S.den ? listHtml(S.den) : prehledHtml()}</div>`;
    bind(el);
    if (S.tab === 'listy') { const pr = prehledDny(), ds = S.den ? [S.den] : pohled() === 'tyden' ? [0, 1, 2, 3, 4, 5, 6].map(i => addD(S.tyden || pondeli(iso(new Date())), i)).filter(d => pr.includes(d) && pocTreba(d)) : pohled() === 'mesic' ? pr.filter(d => d.slice(0, 7) === (S.mesic || iso(new Date())).slice(0, 7) && pocTreba(d)) : pr.filter(pocTreba).slice(0, 14); if (ds.some(pocTreba) && !S.pocBezi) autoPocasiVse(ds.filter(pocTreba)); }
    if (fid) { const x = $('#' + fid, el); if (x) { x.focus(); if (sel && x.setSelectionRange) try { x.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
  }
  const navHtml = () => `<div class="dz-nav seg" role="tablist"><button type="button" data-dzt="listy" aria-pressed="${S.tab === 'listy'}">📘 Denní listy</button><button type="button" data-dzt="zapis" aria-pressed="${S.tab === 'zapis'}">✎ Zvláštní zápis</button><button type="button" data-dzt="uvod" aria-pressed="${S.tab === 'uvod'}">📄 Úvodní listy</button></div>`;

  function stavDne(d) {
    const l = listDne(d);
    if (l && l.stav === 'uzavren') { const kv = (l.podpisy || []).some(p => p.typ === 'kvalif'); return {k: kv ? 'podepsan' : 'uzavren', t: kv ? '✅ Podepsáno kvalifikovaně' : '🔒 Uzavřeno', l}; }
    if (l && l.nepracovni) return {k: 'nepr', t: '☾ Nepracovní den', l};
    if (!(l && (l.cinnosti || []).length) && !zaznamyListu(d).some(e => e.date === d) && d !== iso(new Date())) return {k: 'nepr', t: 'Bez záznamů', l};
    const dnes = iso(new Date()), lhuta = dalsiPracovni(d);
    return {k: dnes > lhuta ? 'pozde' : 'otevren', t: dnes > lhuta ? '⚠ Po lhůtě – uzavřete' : '✎ Otevřený', l};
  }
  function prehledDny() {
    const dnes = iso(new Date()), dny = new Set([dnes]); D().diary.forEach(e => { if (doListu(e) && e.date) dny.add(e.date); if (e.kind === 'denlist') dny.add(e.date); });
    return [...dny].filter(d => d <= dnes).sort().reverse();
  }
  // 5.60: přehled po týdnech – 7 karet vedle sebe (Po–Ne), šipky ‹ ›, Dnes; Seznam zůstává jako druhá možnost
  const pondeli = d => { const x = pd(d), w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return iso(x); };
  const cisloTydne = d => { const x = pd(d); x.setDate(x.getDate() + 3 - (x.getDay() + 6) % 7); const j = new Date(x.getFullYear(), 0, 4); return 1 + Math.round(((x - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); };
  const pohled = () => S.pohled || (S.pohled = (() => { try { return localStorage.getItem('cx-dz-pohled') || 'tyden'; } catch (e) { return 'tyden'; } })());
  const FBARVY = ['#d9620f', '#1f6fd1', '#2f9a5f', '#a3367e', '#c69200', '#6d6a80', '#0f9aa8', '#8a4b1f', '#6a4fd8', '#6f8f1f'];
  const fBarva = f => { const v = firmyVyber(), i = v.findIndex(x => stejnaFirma(x, f)); if (i >= 0) return FBARVY[i % FBARVY.length]; const k = foldF(f); let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return FBARVY[h % FBARVY.length]; };
  const pocIkona = t => { t = fold(t); return /bour/.test(t) ? '⛈' : /snih|snez/.test(t) ? '🌨' : /dest|mrhol|prehank/.test(t) ? '🌧' : /mlha/.test(t) ? '🌫' : /zatazeno/.test(t) ? '☁' : /polojasno|skoro/.test(t) ? '⛅' : /jasno/.test(t) ? '☀' : '🌡'; };
  const KRAT = {podepsan: '✅ Podepsáno', uzavren: '🔒 Uzavřeno', pozde: '⚠ Po lhůtě', otevren: '✎ Otevřený', nepr: 'Bez záznamů'};
  function tydenHtml() {
    const dnes = iso(new Date()), po = S.tyden || pondeli(dnes), ne = addD(po, 6);
    const lbl = `${cisloTydne(po)}. týden · ${pd(po).getDate()}. ${pd(po).getMonth() + 1}.–${fmt(ne)}`;
    const karty = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addD(po, i), w = pd(d).getDay(), vik = w === 0 || w === 6, fut = d > dnes, l = listDne(d);
      const z = l && l.stav === 'uzavren' ? (l.zaznamy || []) : zaznamyListu(d).filter(e => e.date === d);
      const maCo = !!(l && ((l.cinnosti || []).length || l.stav === 'uzavren' || l.nepracovni)) || z.length || d === dnes;
      const s = fut ? null : vik && !maCo ? {k: 'nepr', t: 'víkend'} : stavDne(d);
      const p = l && l.pocasi;
      const poc = !p ? (fut ? '<span class="hcap">zatím nic</span>' : '<span class="hcap">počasí –</span>') : p.rucne ? esc(p.text) : `${pocIkona(p.popis)} ${esc(p.popis || '')}<br><b>${[p.rano, p.poledne, p.vecer].map(x => x == null ? '–' : x + '°').join(' / ')}</b>${p.srazky ? ` · ${String(p.srazky).replace('.', ',')} mm` : ''}`;
      const firmy = l ? firmyCinnosti(l) : [];
      const telo = fut ? '' : l && l.nepracovni ? '<span class="hcap">☾ nepracovní den</span>' : firmy.length ? firmy.map(f => { const cs = cinF(l, f), pb = cs.some(c => c.problem && !c.problem.vyreseno);
        return `<div class="dz-wf"><b><i style="background:${fBarva(f)}"></i>${esc(f)}</b>${cs.map(c => `<span>${esc(c.text || '')}${c.kde ? ` <em>${esc(c.kde)}</em>` : ''}</span>`).join('')}${pb ? '<span class="dz-wpb">⚠ problém</span>' : ''}</div>`; }).join('') : vik ? '<span class="hcap">víkend</span>' : '<span class="hcap">bez činností</span>';
      const zz = z.length ? `<div class="dz-wz">✎ ${z.length} ${z.length === 1 ? 'zvláštní zápis' : z.length < 5 ? 'zvláštní zápisy' : 'zvláštních zápisů'}</div>` : '';
      const lid = l && (l.lide || []).length ? `👷 ${l.lide.length} lidí` : '';
      return `<div class="dz-wd${vik ? ' vik' : ''}${fut ? ' fut' : ''}${d === dnes ? ' dnes' : ''}${s ? ' ' + s.k : ''}"${fut ? '' : ` data-dzd="${d}" role="button" tabindex="0"`}>
        <div class="dz-wh"><div><small>${DOW[w]}</small><b>${pd(d).getDate()}. ${pd(d).getMonth() + 1}.</b></div>${l && l.cislo ? `<span class="dz-wn">č. ${l.cislo}</span>` : ''}</div>
        <div class="dz-wp">${poc}</div><div class="dz-wb">${telo}${zz}</div>
        <div class="dz-wft"><span>${lid}</span>${s ? `<span class="dz-st ${s.k}">${esc(KRAT[s.k] && s.t !== 'víkend' ? (s.k === 'nepr' && l && l.nepracovni ? '☾ Nepracovní' : KRAT[s.k]) : s.t)}</span>` : ''}</div></div>`;
    }).join('');
    return `<div class="dz-wnav"><button type="button" class="btn" data-dzw="-7" aria-label="Předchozí týden">‹</button><b>${esc(lbl)}</b><button type="button" class="btn" data-dzw="7" aria-label="Další týden"${addD(po, 7) > dnes ? ' disabled' : ''}>›</button>${po !== pondeli(dnes) ? '<button type="button" class="btn" data-dzw="0">Dnes</button>' : ''}</div>
      <div class="dz-week">${karty}</div>
      <p class="hcap dz-wleg">Klik na den otevře denní list · žlutý rámeček = dnes · červená hlavička = list po lhůtě (neuzavřený)</p>`;
  }
  // 5.61: Měsíc jako kalendář – souhrn měsíce, barevný proužek = stav listu, tečky = firmy, klik na den = denní list
  const MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const prvniMes = d => d.slice(0, 8) + '01';
  const addM = (m, n) => { const x = pd(m); x.setMonth(x.getMonth() + n, 1); return iso(x); };
  function mesicHtml() {
    const dnes = iso(new Date()), m1 = S.mesic || prvniMes(dnes), mx = pd(m1), mm = mx.getMonth();
    const start = addD(m1, -((mx.getDay() + 6) % 7)), dny = [];
    for (let d = start; dny.length < 42; d = addD(d, 1)) { if (dny.length >= 35 && dny.length % 7 === 0 && pd(d).getMonth() !== mm) break; dny.push(d); }
    const vMes = dny.filter(d => pd(d).getMonth() === mm && d <= dnes);
    const sum = {prac: 0, uz: 0, poz: 0, lide: 0, nl: 0, sr: 0};
    vMes.forEach(d => { const l = listDne(d); if (!l) return; const s = stavDne(d);
      if ((l.cinnosti || []).length || l.stav === 'uzavren') sum.prac++; if (s.k === 'uzavren' || s.k === 'podepsan') sum.uz++; if (s.k === 'pozde') sum.poz++;
      if ((l.lide || []).length) { sum.lide += l.lide.length; sum.nl++; } if (l.pocasi && l.pocasi.srazky > 0) sum.sr++; });
    const bunky = dny.map(d => {
      const w = pd(d).getDay(), vik = w === 0 || w === 6, fut = d > dnes, mimo = pd(d).getMonth() !== mm, l = listDne(d);
      const z = !fut && !(l && l.stav === 'uzavren') ? zaznamyListu(d).filter(e => e.date === d) : (l && l.zaznamy) || [];
      const maCo = !!(l && ((l.cinnosti || []).length || l.stav === 'uzavren' || l.nepracovni)) || z.length || d === dnes;
      const k = fut ? 'fut' : vik && !maCo ? 'vik' : stavDne(d).k, p = l && l.pocasi, cs = (l && l.cinnosti) || [];
      const poc = p ? (p.rucne ? esc(String(p.text || '').slice(0, 22)) : `${pocIkona(p.popis)} ${p.rano != null ? p.rano + '°' : ''}${p.poledne != null ? '/' + p.poledne + '°' : ''}${p.srazky ? ' · ' + String(p.srazky).replace('.', ',') + ' mm' : ''}`) : '';
      const pb = cs.some(c => c.problem && !c.problem.vyreseno);
      const info = l && l.nepracovni ? '☾ nepracovní' : cs.length || (l && (l.lide || []).length) ? `${(l.lide || []).length ? '👷 ' + l.lide.length + ' · ' : ''}${cs.length} činn.${pb ? ' · <b class="dz-mpb">⚠</b>' : ''}` : z.length ? `✎ ${z.length} zápis${z.length > 1 ? (z.length < 5 ? 'y' : 'ů') : ''}` : '';
      return `<div class="dz-md ${k}${mimo ? ' mimo' : ''}${d === dnes ? ' dnes' : ''}"${fut ? '' : ` data-dzd="${d}" role="button" tabindex="0"`} title="${esc(fmt(d) + (l ? ' · ' + stavDne(d).t : ''))}">
        <div class="dz-mh"><b>${pd(d).getDate()}</b>${l && l.cislo ? `<span class="dz-wn">č. ${l.cislo}</span>` : ''}</div>
        ${poc ? `<span class="dz-mp">${poc}</span>` : ''}${info ? `<span class="dz-mi">${info}</span>` : ''}
        <span class="dz-mdots">${firmyCinnosti(l).map(f => `<i style="background:${fBarva(f)}" title="${esc(f)}"></i>`).join('')}</span></div>`;
    }).join('');
    const firmyMes = []; vMes.forEach(d => firmyCinnosti(listDne(d)).forEach(f => { if (!firmyMes.some(x => stejnaFirma(x, f))) firmyMes.push(f); }));
    const dalsi = addM(m1, 1);
    return `<div class="dz-wnav"><button type="button" class="btn" data-dzm="-1" aria-label="Předchozí měsíc">‹</button><b>${MESICE[mm][0].toUpperCase() + MESICE[mm].slice(1)} ${mx.getFullYear()}</b><button type="button" class="btn" data-dzm="1" aria-label="Další měsíc"${dalsi > dnes ? ' disabled' : ''}>›</button>${m1 !== prvniMes(dnes) ? '<button type="button" class="btn" data-dzm="0">Dnes</button>' : ''}</div>
      <div class="dz-msum"><div><b>${sum.prac}</b><small>pracovních dní se zápisem</small></div><div><b>${sum.uz}</b><small>uzavřených listů</small></div><div class="${sum.poz ? 'bad' : ''}"><b>${sum.poz}</b><small>po lhůtě – uzavřít</small></div><div><b>${sum.nl ? Math.round(sum.lide / sum.nl) : '–'}</b><small>lidí na stavbě průměrně</small></div><div><b>${sum.sr}</b><small>dní se srážkami</small></div></div>
      <div class="dz-mcal">${['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map(h => `<div class="dz-mhd">${h}</div>`).join('')}${bunky}</div>
      <div class="dz-mleg"><span><i style="background:#2f9a5f"></i>podepsáno</span><span><i style="background:#3b6fb6"></i>uzavřeno</span><span><i style="background:#F4D23C"></i>otevřený</span><span><i style="background:#b3261e"></i>po lhůtě</span><span><i style="background:#ccc"></i>víkend / bez záznamů</span>${firmyMes.map(f => `<span><i class="o" style="background:${fBarva(f)}"></i>${esc(f)}</span>`).join('')}</div>`;
  }
  function prehledHtml() {
    const dnes = iso(new Date()), P = H.projekt(), u = P.denikUvod || {};
    const vse = prehledDny();
    const nUz = uzavrene().length, posl = uzavrene().slice(-1)[0];
    const rows = vse.map(d => {
      const s = stavDne(d), l = s.l, z = s.k === 'uzavren' || s.k === 'podepsan' ? (l.zaznamy || []) : zaznamyListu(d).filter(e => e.date === d);
      return `<div class="za-row dz-row ${s.k}" data-dzd="${d}" role="button" tabindex="0">
        <span class="dz-cis">${l && l.cislo ? `<small>list č.</small><b>${l.cislo}</b>` : '<small>list</small><b>–</b>'}</span>
        <div class="za-m"><div class="za-1"><b>${esc(fmt(d))}</b> <span class="hcap">${DOW[pd(d).getDay()]}</span> <span class="dz-st ${s.k}">${s.t}</span></div>
        <div class="za-2">${l && (l.cinnosti || []).length ? firmyCinnosti(l).length + ' ' + (firmyCinnosti(l).length === 1 ? 'firma' : firmyCinnosti(l).length < 5 ? 'firmy' : 'firem') + ' · ' + l.cinnosti.length + ' činností · ' : ''}${z.length} ${z.length === 1 ? 'zápis' : z.length > 1 && z.length < 5 ? 'zápisy' : 'zápisů'}${l && l.pocasi ? ' · ' + esc(l.pocasi.text || pocasiTxt(l.pocasi)) : ''}${l && (l.lide || []).length ? ' · ' + l.lide.length + ' lidí na stavbě' : ''}</div></div>
        <div class="za-d">${l && l.uzavrenAt ? `<small>uzavřel ${esc(l.uzavrel || '')}<br>${esc(kdyCas(l.uzavrenAt))}</small>` : ''}</div></div>`;
    }).join('');
    return `${navHtml()}
      <div class="card dz-head"><div><h3>Stavební deník – denní listy</h3><p class="hcap">${esc(u.nazev || P.name || '')} · jeden deník pro všechny firmy na stavbě · každá firma tu píše své činnosti dne, vedení stavby den zkontroluje a <b>uzavře</b>. Uzavřený list už nejde přepsat ani smazat (oprava jen novým záznamem).</p></div>
        ${lzeUzavrit() && bezKvalif().length ? `<div class="dz-ha" style="grid-column:1/-1"><button type="button" class="btn primary" id="dz-vice">✍ Podepsat víc dní najednou (${bezKvalif().length})</button><label class="btn" for="dz-viceup">⬆ Nahrát podepsané PDF</label><input type="file" id="dz-viceup" accept="application/pdf,.pdf" hidden><span class="hcap">jedno PDF, jeden podpis certifikátem PostSignum</span></div>` : ''}<div class="dz-kpi"><span><b>${nUz}</b><small>uzavřených listů</small></span><span><b>${posl ? esc(fmt(posl.date)) : '–'}</b><small>poslední uzavřený</small></span></div></div>
      ${!u.predaniStaveniste ? `<div class="card dz-warn"><p style="margin:0">Deník se vede od <b>předání staveniště</b>. Doplňte datum v Úvodních listech.</p></div>` : ''}
      <div class="dz-pohled seg" role="tablist"><button type="button" data-dzpoh="tyden" aria-pressed="${pohled() === 'tyden'}">Týden</button><button type="button" data-dzpoh="mesic" aria-pressed="${pohled() === 'mesic'}">Měsíc</button><button type="button" data-dzpoh="seznam" aria-pressed="${pohled() === 'seznam'}">Seznam</button></div>
      ${pohled() === 'tyden' ? tydenHtml() : pohled() === 'mesic' ? mesicHtml() : `<div class="card dz-list">${rows || '<p class="hcap">Zatím žádné záznamy.</p>'}</div>`}`;
  }

  function lideSouhrn(l) {
    const byF = {}; (l.lide || []).forEach(x => { (byF[x.firma || 'Bez firmy'] = byF[x.firma || 'Bez firmy'] || []).push(x); });
    return Object.keys(byF).sort((a, b) => a.localeCompare(b, 'cs')).map(f => `<div><b>${esc(f)}</b> <span class="hcap">(${byF[f].length})</span><br>${byF[f].map(x => esc(x.jmeno) + (x.funkce ? ` <span class="hcap">${esc(x.funkce)}</span>` : '')).join(', ')}</div>`).join('') || '<span class="hcap">Zatím nikdo.</span>';
  }
  function lideHtml(l, ro) {
    const doch = (l.lide || []).filter(x => x.zdroj !== 'rucne'), ruc = (l.lide || []).filter(x => x.zdroj === 'rucne');
    return `<div class="dz-lide">${lideSouhrn(l)}</div>
      ${ro ? '' : `<div class="dz-act"><button type="button" class="btn" id="dz-doch">⏱ Načíst z Docházky</button><span class="hcap">${doch.length ? doch.length + ' z Docházky' : 'zákon chce jména, ne jen počty'}</span></div>
      <label class="dz-l" for="dz-lideruc">Další lidé ručně (jeden na řádek: Jméno Příjmení – Firma)</label><textarea id="dz-lideruc" rows="2" placeholder="Jan Novák – Akant s.r.o.">${esc(ruc.map(x => x.jmeno + (x.firma ? ' – ' + x.firma : '')).join('\n'))}</textarea>`}`;
  }
  function zaznamHtml(z, ro, list) {
    const e = D().diary.find(x => x.id === z.id), zmenen = list && e && kanon(snimek(e)) !== kanon(z);
    const opr = D().diary.filter(x => isZapis(x) && x.oprava === z.id);
    const pozde = list && z.date !== list.date;
    return `<div class="dz-z${z.oprava ? ' opr' : ''}"><div class="dz-zh"><b>${esc(z.by)}</b>${z.strana ? `<span class="hcap">📘 ${esc(z.strana)}</span>` : ''}<span class="dtyp">${esc(H.typNazev(z.typ))}</span><span class="hcap">${esc(z.at ? new Date(z.at).toLocaleTimeString('cs-CZ', {hour: '2-digit', minute: '2-digit'}) : '')}${pozde ? ' · dodatečný záznam k ' + esc(fmt(z.date)) : ''}</span>
      <span class="sp"></span>${e ? `<button type="button" class="btn dz-sm" data-dzo="${esc(z.id)}">Otevřít</button>` : ''}${list && !ro && lzePsat() ? `<button type="button" class="btn dz-sm" data-dzopr="${esc(z.id)}">Oprava…</button>` : ''}</div>
      ${z.oprava ? `<div class="dz-ref">↩ Oprava k záznamu ${esc((() => { const o = D().diary.find(x => x.id === z.oprava); const lo = o && zamek(o); return o ? fmt(o.date) + (lo ? ' (list č. ' + lo.cislo + ')' : '') : ''; })())}</div>` : ''}
      <div class="dz-zt">${esc(z.text)}</div>${(z.mista || []).length ? `<div class="hcap">📍 ${esc(z.mista.join('; '))}</div>` : ''}${(z.att || []).length ? `<div class="hcap">📎 ${z.att.length} ${z.att.length === 1 ? 'příloha' : 'přílohy'}</div>` : ''}
      ${opr.length ? `<div class="dz-ref">✎ Opraveno: ${opr.map(o => esc(fmt(o.date) + ' ' + (o.by || ''))).join(', ')} – platí i původní znění</div>` : ''}
      ${zmenen ? `<div class="dz-bad">⚠ Záznam byl po uzavření změněn mimo deník. Platí znění v tomto listu.</div>` : ''}</div>`;
  }
  function sekce(pis, nadpis, obsah) { return `<section class="dz-sec"><div class="dz-sh"><span>${pis}</span><h4>${nadpis}</h4></div>${obsah}</section>`; }
  // 5.55: Převzít z předešlého dne – nejbližší dřívější list, který má něco vyplněné; vybírá se, co převzít
  const PREV_POLE = [['lide', 'Lidé na stavbě'], ['stavSt', 'Stav staveniště'], ['prace', 'Množství a časový postup prací'], ['stroje', 'Mechanizace'], ['prasnost', 'Opatření proti prašnosti'], ['pristupnost', 'Opatření k přístupnosti'], ['dodavky', 'Dodávky (obvykle se mění)']];
  const prevTxt = (l, k) => k === 'lide' ? (l.lide || []).map(x => x.jmeno + (x.firma ? ' – ' + x.firma : '')).join(', ') : k === 'prasnost' || k === 'pristupnost' ? (l[k] && (l[k].ano || l[k].text) ? (l[k].ano ? '☑ ' : '') + (l[k].text || '') : '') : String(l[k] || '').trim();
  const zdrojeListu = d => listy().filter(l => l.date < d && PREV_POLE.some(([k]) => prevTxt(l, k))).sort((a, b) => b.date.localeCompare(a.date));
  function predchozi(d) { return zdrojeListu(d)[0] || null; }
  function prevezmi(d, zDne) {
    grab(); const zz = zdrojeListu(d), pr = (zDne && zz.find(l => l.date === zDne)) || zz[0]; if (!pr) return;
    const pole = PREV_POLE.filter(([k]) => prevTxt(pr, k));
    H.confirm('Převzít z ' + fmt(pr.date) + ' (' + DOW[pd(pr.date).getDay()] + ')', `<p><label class="dz-l" for="dz-pvz">Převzít ze dne</label><select id="dz-pvz">${zz.slice(0, 30).map(l => `<option value="${l.date}"${l.date === pr.date ? ' selected' : ''}>${esc(fmt(l.date))} (${DOW[pd(l.date).getDay()]})${l.cislo ? ' · list č. ' + l.cislo : ''}</option>`).join('')}</select></p><p class="hcap">Zaškrtněte, co platí i dnes. Převzaté můžete hned opravit. Počasí a záznamy se nepřebírají – počasí se zapíše samo.</p><div class="dz-pv">${pole.map(([k, n]) => `<label class="dz-pvr"><input type="checkbox" data-pv="${k}"${k === 'dodavky' ? '' : ' checked'}><span><b>${esc(n)}</b><small>${esc(prevTxt(pr, k).slice(0, 220))}</small></span></label>`).join('')}</div>`, '⧉ Převzít vybrané', () => {
      const l = zalozList(d); if (l.stav === 'uzavren') return;
      const vyb = [...document.querySelectorAll('[data-pv]')].filter(x => x.checked).map(x => x.dataset.pv);
      if (!vyb.length) { H.toast('Nic nevybráno.'); return 'keep'; }
      vyb.forEach(k => {
        if (k === 'lide') { const ma = new Set((l.lide || []).map(x => (x.jmeno || '').toLowerCase())); l.lide = (l.lide || []).concat((pr.lide || []).filter(x => !ma.has((x.jmeno || '').toLowerCase())).map(x => ({jmeno: x.jmeno, firma: x.firma || '', funkce: x.funkce || '', zdroj: 'rucne'}))); }
        else if (k === 'prasnost' || k === 'pristupnost') l[k] = Object.assign({}, pr[k]);
        else l[k] = pr[k];
      });
      l.prevzato = {z: pr.date, co: vyb, kdo: H.kdo(), at: new Date().toISOString()};
      S.bezGrab = true; H.commit(); H.toast('Převzato z ' + fmt(pr.date) + '. Zkontrolujte, co dnes neplatí.');
    });
    const sz = document.getElementById('dz-pvz'); if (sz) sz.onchange = () => prevezmi(d, sz.value);
  }
  // 5.56: mechanizace – přednastavené stroje podle činnosti (klepnutím přidat/odebrat řádek) + prohlášení o revizích el. zařízení
  // 5.57: stroje po profesích (třídění jako ÚRS: HSV zemní, zakládání a beton, svislé konstrukce, úpravy povrchů, PSV izolace a střechy, montáže, instalace…)
  const PROFESE = [
    ['zemni', 'Zemní práce', /výkop|zemn|rýh|zásyp|hutn|terén|pažen/i, ['rypadlo-nakladač', 'minibagr', 'kolové rypadlo', 'kolový nakladač', 'smykem řízený nakladač', 'dumper', 'nákladní auto – sklápěč', 'vibrační deska', 'vibrační pěch', 'válec']],
    ['beton', 'Zakládání, beton, bednění, výztuž', /beton|bedn|výztu|armov|strop|základ|pilot|tryskov/i, ['autočerpadlo betonu', 'autodomíchávač', 'ponorný vibrátor (el.)', 'hladička betonu (el.)', 'vrtná souprava – piloty, mikropiloty', 'ohýbačka výztuže (el.)', 'stříhačka výztuže (el.)']],
    ['zdeni', 'Zdění a bourání', /zdě|zdiv|příčk|překlad|bour|demol|vybour|sanac|odstran/i, ['míchačka (el.)', 'pila na pórobeton (el.)', 'bourací kladivo (el.)', 'demoliční robot (el.)', 'kompresor', 'kontejner + nosič kontejnerů', 'shoz na suť']],
    ['omitky', 'Omítky, potěry, podlahy, obklady', /omít|štuk|špric|podhoz|jádr|potěr|anhydrit|cemflow|podlah|stěrk|penetr|obklad|dlažb/i, ['omítací stroj (el.)', 'míchačka (el.)', 'potěrové čerpadlo / mixokret', 'hladička potěru (el.)', 'míchadlo (el.)', 'bruska na podlahy (el.)', 'řezačka obkladů (el.)', 'vysoušeč (el.)']],
    ['izolace', 'Izolace, střechy, fasády', /izol|střech|krov|klemp|fasád|zateplen|etics|lepenk/i, ['hořák na asfaltové pásy (plyn)', 'horkovzdušný svařovací automat (el.)', 'fasádní plošina (el.)', 'stavební výtah (el.)', 'omítací stroj (el.)']],
    ['montaze', 'Montáže: ocel, okna, dřevo, sádrokarton', /montáž|ocel|zámeč|okn|dveř|truhl|tesař|sádrokart|sdk|podhled|kovov/i, ['svářecí agregát (el.)', 'úhlová bruska (el.)', 'vrtací šroubovák (aku)', 'kotoučová pila (el.)', 'pokosová pila (el.)', 'zvedák na desky SDK', 'nůžková plošina (el.)']],
    ['instalace', 'Instalace: elektro, ZTI, VZT, ÚT', /elektro|kabel|rozvad|zti|kanaliz|vodovod|vzt|vzduchotech|topen|plyn|instalac|slaboproud/i, ['drážkovačka (el.)', 'jádrová vrtačka (el.)', 'vrtací kladivo (el.)', 'lisovací kleště (aku)', 'tlaková zkušební pumpa', 'staveništní rozvaděč (el.)']],
    ['doprava', 'Zvedání a doprava', /jeřáb|zvedá|vykládk|doprav|dodávk/i, ['autojeřáb', 'věžový jeřáb (el.)', 'stavební výtah (el.)', 'teleskopický manipulátor', 'vysokozdvižný vozík', 'nákladní auto s hydraulickou rukou', 'paletový vozík']],
    ['ostatni', 'Lešení a ostatní', /lešen|úklid|zařízení staveniště/i, ['lešení – montáž / demontáž', 'elektrocentrála', 'průmyslový vysavač (el.)', 'topidlo / vysoušeč (el.)', 'tlakový čistič (el.)', 'staveništní rozvaděč (el.)', 'osvětlení staveniště (el.)']]
  ];
  const strojeRadky = l => String(l.stroje || '').split('\n').map(x => x.trim()).filter(Boolean);
  const maStroj = (l, n) => strojeRadky(l).some(x => x.toLowerCase().startsWith(n.toLowerCase()));
  const maElektro = l => strojeRadky(l).some(x => /\(el\.\)|elektr|vrtačk|bruska|pila|vibrátor|rozvaděč/i.test(x));
  function strojeHtml(l, d) {
    const txt = cinnostiTextem(l, d), vl = H.projekt().denikStroje || [];
    const nav = PROFESE.filter(([k, , re]) => k !== 'ostatni' && re.test(txt)).map(x => x[0]);
    const pred = (() => { const pl = listy().filter(x => x.date < d && x.stroje).sort((a, b) => b.date.localeCompare(a.date))[0]; return pl ? strojeRadky(pl).slice(0, 8) : []; })();
    const chip = n => `<button type="button" class="chip dz-sch" data-stroj="${esc(n)}" aria-pressed="${maStroj(l, n)}">${esc(n)}</button>`;
    const grp = ([k, t, , xs]) => { const vse = xs.concat(vl.filter(v => v.prof === k && !xs.includes(v.n)).map(v => v.n)), n = vse.filter(x => maStroj(l, x)).length;
      return `<details class="dz-prof${nav.includes(k) ? ' nav' : ''}"${nav.includes(k) ? ' open' : ''}><summary>${esc(t)}${nav.includes(k) ? ' <span>podle dnešních činností</span>' : ''}${n ? ` <em>${n}</em>` : ''}</summary><div>${vse.map(chip).join('')}</div></details>`; };
    const por = PROFESE.filter(x => nav.includes(x[0])).concat(PROFESE.filter(x => !nav.includes(x[0])));
    return `<div class="dz-stroje">${pred.length ? `<div class="dz-skup"><b>Na stavbě minule</b><div>${pred.map(chip).join('')}</div></div>` : ''}
      <div class="dz-profs">${por.map(grp).join('')}</div>
      <div class="dz-skup"><b>★ Vlastní stroje</b><div>${vl.map(v => chip(v.n)).join('')}<button type="button" class="chip dz-sadd" id="dz-strojadd">＋ Vlastní stroj…</button></div></div></div>`;
  }
  const EL_PROHL = 'Prohlašuji, že elektrická zařízení, elektrické stroje a ruční elektrické nářadí použité dnes na staveništi mají platnou revizi a kontrolu podle ČSN 33 1600 ed. 2 (elektrická instalace staveniště podle ČSN 33 1500) a jsou provozovány a udržovány v souladu s nařízením vlády č. 378/2001 Sb. a č. 591/2006 Sb.';
  function elRevHtml(l, ro) {
    const r = l.elRevize;
    if (ro) return r && r.ano ? `<div class="dz-ro dz-small">☑ ${esc(EL_PROHL)} <span class="hcap">(${esc(r.kdo || '')})</span></div>` : '';
    if (!maElektro(l) && !(r && r.ano)) return '';
    return `<label class="dz-prohl${r && r.ano ? ' on' : ''}"><input type="checkbox" id="dz-elrev"${r && r.ano ? ' checked' : ''}><span><b>Prohlášení o revizích</b>${esc(EL_PROHL)}${r && r.ano ? `<small>potvrdil ${esc(r.kdo || '')} ${esc(kdyCas(r.at))}</small>` : '<small>zaškrtne stavbyvedoucí / mistr, který to ví</small>'}</span></label>`;
  }
  // ---------- 5.57: ČINNOSTI DNE – každá firma píše své činnosti sama (z Harmonogramu, z Rozpočtu nebo vlastními slovy),
  // s místem (i špendlíkem v půdorysu) a rozpadem na kroky; vedení stavby (GD) vidí souhrn všech firem.
  // Data: l.cinnosti = [{id, firma, text, zdroj 'hmg'|'rozp'|'vlastni', hid, rk, mj, mn, kde, mista[], kroky[{t, dnes, mn, pozn}], pozn, by, at}], l.souhrnGD.
  // Šablony postupů: D.project.denikSablony = [{nazev, kroky[{t, pozn}]}], vlastní stroje: D.project.denikStroje = [{n, prof, firma, kdo}].
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const foldF = s => fold(s).replace(/\b(spol|s r o|sro|a s|as|v o s|k s|gmbh|ltd|se)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const stejnaFirma = (a, b) => { const x = foldF(a), y = foldF(b); return !!x && x === y; };
  const gdF = () => (H.gd ? H.gd() : '') || 'Generální dodavatel';
  const mojeFirma = () => (H.firmaMoje ? H.firmaMoje() : '') || gdF();
  const zaFirmu = () => H.vedeni() ? (S.zaF || gdF()) : mojeFirma();
  const smiFirmu = (l, f) => !(l && l.stav === 'uzavren') && lzePsat() && (H.vedeni() || stejnaFirma(f, mojeFirma()));
  const cinF = (l, f) => ((l && l.cinnosti) || []).filter(c => stejnaFirma(c.firma, f));
  function firmyCinnosti(l) { const out = []; ((l && l.cinnosti) || []).forEach(c => { if (!out.some(f => stejnaFirma(f, c.firma))) out.push(c.firma); }); return out; }
  function firmyVyber() { const out = [gdF()]; (H.firmy() || []).forEach(f => { if (f && f.firma && !out.some(x => stejnaFirma(x, f.firma))) out.push(f.firma); }); return out; }
  const hmgDne = d => { try { return H.hmgDne ? H.hmgDne(d) || [] : []; } catch (e) { return []; } };
  const krokyDnes = c => (c.kroky || []).filter(k => k.dnes);
  const mistaTxt = c => (c.mista || []).map(m => [m.room, m.fname].filter(Boolean).join(' · ')).filter(Boolean).join(', ');
  const cinTxt = (c, pdf, bezProb) => { const kde = [c.kde, mistaTxt(c) ? (pdf ? 'místo: ' : '📍 ') + mistaTxt(c) : ''].filter(Boolean).join(', ');
    const co = krokyDnes(c).length ? krokyDnes(c).map(k => k.t + (k.mn ? ' ' + k.mn : '')).join(', ') : '';
    return c.text + (kde ? ' – ' + kde : '') + (co ? ': ' + co : '') + (c.mn ? (co ? ' · ' : ' – ') + c.mn : '') + (c.pozn ? ' (' + c.pozn.replace(/\n+/g, '; ') + ')' : '') + (c.problem && !bezProb ? (pdf ? ' | MOŽNÝ PROBLÉM – ' : ' ⚠ ') + problemNazev(c.problem.druh) + ': ' + c.problem.text.replace(/\n+/g, '; ') + (c.problem.vyreseno ? ' (vyřešeno)' : '') : ''); };
  function cinnostiPdf(l) { const fs = firmyCinnosti(l); return fs.map(f => f + ':\n' + cinF(l, f).map(c => '   • ' + cinTxt(c, true)).join('\n')).join('\n') + (l.souhrnGD ? (fs.length ? '\n' : '') + 'Vedení stavby: ' + l.souhrnGD : ''); }
  function cinnostiTextem(l, d) { return ((l && l.cinnosti) || []).map(c => c.text + ' ' + (c.kroky || []).map(k => k.t).join(' ')).join(' ') + ' ' + hmgDne(d).filter(h => !l || !l.cinnosti || !l.cinnosti.length || stejnaFirma(h.firma, zaFirmu())).map(h => h.name).join(' ') + ' ' + ((l && l.prace) || ''); }
  const VYCHOZI_SABLONY = [{nazev: 'Omítky', kroky: [{t: 'Odstranění starých omítek'}, {t: 'Omytí podkladu'}, {t: 'Penetrace'}, {t: 'Špric'}, {t: 'Podhoz'}, {t: 'Jádrová omítka', pozn: 'nadspotřeba o 1 cm na 1 m²'}, {t: 'Štuk'}]}];
  const sablony = () => { const vl = H.projekt().denikSablony || []; return vl.concat(VYCHOZI_SABLONY.filter(v => !vl.some(x => fold(x.nazev) === fold(v.nazev)))); };
  function sablonaPro(text) { const t = ' ' + fold(text) + ' '; return sablony().filter(s => fold(s.nazev) && t.includes(' ' + fold(s.nazev) + ' ')).sort((a, b) => fold(b.nazev).length - fold(a.nazev).length)[0] || null; }
  const krokyZeSablony = s => (s ? s.kroky : []).map(k => ({t: k.t, pozn: k.pozn || '', dnes: false, mn: ''}));
  function hotovoDrive(c, t, d) {
    let best = ''; listy().forEach(l => { if (l.date >= d || l.date <= best) return; cinF(l, c.firma).forEach(x => { if (!(c.hid ? x.hid === c.hid : fold(x.text) === fold(c.text))) return; if ((x.kroky || []).some(k => k.dnes && fold(k.t) === fold(t))) best = l.date; }); });
    return best;
  }
  function novaCin(f, o) {
    const s = sablonaPro(o.text);
    return Object.assign({id: 'c' + uid(), firma: f, text: '', zdroj: 'vlastni', mn: '', kde: '', mista: [], kroky: krokyZeSablony(s), pozn: '', by: H.kdo(), at: new Date().toISOString()}, o);
  }
  function zmena(fn) { grab(); const l = zalozList(S.den); if (l.stav === 'uzavren') return; l.cinnosti = l.cinnosti || []; fn(l); S.bezGrab = true; H.commit(); }
  const najdiCin = id => { const l = listDne(S.den); return l && (l.cinnosti || []).find(c => c.id === id); };

  // psací nástroje (odrážky, číslování) – stejné jako v Zápisu z porady
  const nastroje = id => `<div class="dz-tools"><button type="button" data-tl="ul" data-for="${id}" title="Odrážky">• Odrážky</button><button type="button" data-tl="ol" data-for="${id}" title="Číslovaný seznam">1. Číslování</button><span class="hcap">Enter = další řádek seznamu</span></div>`;
  // možný problém (vícepráce, nesoulad s PD, nejasnost…) – vedení stavby dostane zprávu do Managementu a e-mail
  const PROBLEMY = [['viceprace', 'Vícepráce / méněpráce'], ['pd', 'Nesoulad s projektovou dokumentací'], ['nejasnost', 'Nejasnost – potřebujeme rozhodnutí'], ['prekazka', 'Překážka v práci (čekáme na jiné)'], ['jine', 'Jiný problém']];
  const problemNazev = k => (PROBLEMY.find(x => x[0] === k) || PROBLEMY[4])[1];
  function problemHtml(c, ed) {
    const pr = c.problem; if (!pr) return '';
    return `<div class="dz-prob${pr.vyreseno ? ' ok' : ''}"><b>${pr.vyreseno ? '✓ Vyřešeno' : '⚠ Možný problém'}: ${esc(problemNazev(pr.druh))}</b>${pr.text ? `<div class="dz-zt">${esc(pr.text)}</div>` : ''}
      <small>označil(a) ${esc(pr.kdo || '')} ${esc(kdyCas(pr.at))}${pr.nahlaseno ? ' · ' + (pr.nahlaseno.mail ? 'zpráva a e-mail' : 'zpráva v Managementu (e-mail se posílá, až bude připojení)') + ' pro: ' + esc((pr.nahlaseno.komu || []).join(', ')) : ''}${pr.vyreseno ? ' · vyřešil(a) ' + esc(pr.vyreseno.kdo) + ' ' + esc(kdyCas(pr.vyreseno.at)) : ''}</small>
      ${ed && H.vedeni() && !pr.vyreseno ? `<button type="button" class="btn dz-sm" data-pvyr="1">✓ Vyřešeno</button>` : ''}</div>`;
  }
  function problemDialog(id) {
    const c = najdiCin(id); if (!c) return;
    H.confirm('⚠ Označit možný problém', `<p class="hcap">Činnost: <b>${esc(c.text)}</b>. Vedení stavby (stavbyvedoucí) dostane zprávu do Managementu a e-mail, aby se na to nezapomnělo.</p>
      <div class="dz-pv">${PROBLEMY.map(([k, n], i) => `<label class="dz-pvr"><input type="radio" name="dz-pd" value="${k}"${i === 0 ? ' checked' : ''}><span><b>${esc(n)}</b></span></label>`).join('')}</div>
      <label class="dz-l" for="dz-pt">Co se děje (vlastními slovy)</label>${nastroje('dz-pt')}<textarea id="dz-pt" rows="4" style="width:100%" placeholder="např. ve výkresu je příčka 100 mm, na místě je 150 mm – co platí?"></textarea>`, '⚠ Označit a upozornit vedení', () => {
      const druh = ((document.querySelector('[name=dz-pd]:checked') || {}).value) || 'jine', text = (($('#dz-pt') || {}).value || '').trim();
      if (!text) { H.toast('Napište, co se děje.'); return 'keep'; }
      const at = new Date().toISOString(), kdo = H.kdo();
      zmena(() => { const o = najdiCin(id); if (o) o.problem = {druh, text, kdo, at}; });
      if (H.problemZDeniku) H.problemZDeniku({den: S.den, firma: c.firma, cinnost: c.text, druh: problemNazev(druh), text, cid: id}).then(r => {
        const o = najdiCin(id); if (o && o.problem && r) { o.problem.nahlaseno = {komu: r.komu || [], at: new Date().toISOString(), zprava: r.cid, mail: !!r.mail}; H.commit(); }
        H.toast(r && (r.komu || []).length ? 'Vedení stavby upozorněno: ' + r.komu.join(', ') + (r.mail ? ' (zpráva + e-mail)' : ' (zpráva v Managementu, e-mail chybí)') : 'Problém zapsán do deníku.', 7000);
      });
    });
    bindNastroje(document);
  }
  function bindNastroje(el) {
    el.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { const t = document.getElementById(b.dataset.for); if (!t || !H.seznam) return; H.seznam(t, b.dataset.tl); t.dispatchEvent(new Event('change')); t.focus(); });
    el.querySelectorAll('[data-tl]').forEach(b => { const t = document.getElementById(b.dataset.for); if (t && H.seznamKlav && !t._sk) { t._sk = 1; t.addEventListener('keydown', e => H.seznamKlav(e)); } });
  }
  function cinRow(c, ed, d) {
    const o = S.otev === c.id, kd = krokyDnes(c), p = 'dz-c-' + c.id + '-';
    return `<div class="dz-c${o ? ' open' : ''}" data-cid="${esc(c.id)}">
      <div class="dz-ch"><span class="dz-cz" title="${c.zdroj === 'hmg' ? 'z Harmonogramu' : c.zdroj === 'rozp' ? 'z Rozpočtu' : 'vlastními slovy'}">${c.zdroj === 'hmg' ? 'HMG' : c.zdroj === 'rozp' ? 'ROZ' : '✎'}</span>
        <div class="dz-cm"><b>${esc(c.text)}</b>${c.kde || mistaTxt(c) ? `<small>${esc([c.kde, mistaTxt(c) ? '📍 ' + mistaTxt(c) : ''].filter(Boolean).join(' · '))}</small>` : ''}${!o && kd.length ? `<small class="dz-ckd">dnes: ${esc(kd.map(k => k.t + (k.mn ? ' ' + k.mn : '')).join(', '))}</small>` : ''}${!o && c.pozn ? `<small class="dz-pre">${esc(c.pozn)}</small>` : ''}</div>
        ${ed ? `<input class="dz-cmn" id="${p}mn" data-cf="mn" value="${esc(c.mn || '')}" placeholder="množství${c.mj ? ' (' + esc(c.mj) + ')' : ''}">` : c.mn ? `<b class="dz-cmnr">${esc(c.mn)}</b>` : ''}
        ${ed && !c.problem ? `<button type="button" class="btn dz-sm dz-pb" data-cprob="1" title="Vícepráce, nesoulad s PD, nejasnost… – upozorní vedení stavby">⚠ Problém?</button>` : ''}<button type="button" class="btn dz-sm" data-copen="${esc(c.id)}">${o ? 'Zavřít ▴' : (ed ? 'Místo a postup ▾' : 'Podrobně ▾')}</button>${ed ? `<button type="button" class="btn dz-sm dz-x" data-cdel="${esc(c.id)}" title="Odebrat činnost">✕</button>` : ''}</div>
      ${problemHtml(c, ed)}${o ? cinDetail(c, ed, d) : ''}</div>`;
  }
  function cinDetail(c, ed, d) {
    const p = 'dz-c-' + c.id + '-', s = sablonaPro(c.text);
    const kroky = (c.kroky || []).map((k, i) => { const h = !k.dnes && hotovoDrive(c, k.t, d);
      return `<div class="dz-k${k.dnes ? ' on' : ''}"><label class="dz-kc"><input type="checkbox" data-kdnes="${i}"${k.dnes ? ' checked' : ''}${ed ? '' : ' disabled'}><span>${i + 1}.</span></label>
        ${ed ? `<input class="dz-kt" id="${p}kt${i}" data-kt="${i}" value="${esc(k.t)}">` : `<span class="dz-ktr">${esc(k.t)}</span>`}
        ${k.dnes ? (ed ? `<input class="dz-kmn" id="${p}km${i}" data-kmn="${i}" value="${esc(k.mn || '')}" placeholder="množství">` : k.mn ? `<b>${esc(k.mn)}</b>` : '') : `<small class="hcap">${h ? 'naposledy ' + esc(fmt(h)) : ''}</small>`}
        ${ed ? `<input class="dz-kp" id="${p}kp${i}" data-kp="${i}" value="${esc(k.pozn || '')}" placeholder="poznámka">` : k.pozn ? `<small class="dz-kpr">${esc(k.pozn)}</small>` : ''}
        ${ed ? `<span class="dz-kb"><button type="button" data-kup="${i}" title="Posunout výš"${i ? '' : ' disabled'}>↑</button><button type="button" data-kx="${i}" title="Odebrat krok">✕</button></span>` : ''}</div>`; }).join('');
    return `<div class="dz-cd"><div>
      <label class="dz-l" for="${p}text">Činnost vlastními slovy</label>${ed ? `<input id="${p}text" data-cf="text" value="${esc(c.text)}">` : `<div class="dz-ro">${esc(c.text)}</div>`}
      <label class="dz-l" for="${p}kde">Kde – patro, číslo místnosti</label><div class="dz-crow">${ed ? `<input id="${p}kde" data-cf="kde" value="${esc(c.kde || '')}" placeholder="např. 4. NP · m. 4.12, 4.13"><button type="button" class="btn dz-sm" data-cpin="1">📍 Špendlík v půdorysu</button>` : `<div class="dz-ro">${esc(c.kde || '–')}</div>`}</div>
      ${(c.mista || []).length ? `<div class="dz-cmis">${c.mista.map((m, i) => `<span class="chip">📍 ${esc([m.room, m.fname].filter(Boolean).join(' · ') || 'místo')}${ed ? ` <button type="button" data-cpx="${i}" title="Odebrat místo">✕</button>` : ''}</span>`).join('')}</div>` : ''}
      <label class="dz-l" for="${p}pozn">Poznámka – můžete rozepsat po bodech</label>${ed ? nastroje(p + 'pozn') + `<textarea id="${p}pozn" data-cf="pozn" rows="3" placeholder="vlastními slovy, např. u okna 4.12 vlhké zdivo">${esc(c.pozn || '')}</textarea>` : `<div class="dz-ro">${esc(c.pozn || '–')}</div>`}
      ${c.zdroj === 'rozp' && c.rk ? `<div class="hcap">Položka rozpočtu ${esc(c.rk)}${c.mj ? ' · ' + esc(c.mj) : ''}</div>` : c.zdroj === 'hmg' ? `<div class="hcap">Z Harmonogramu${c.hid ? ' · činnost č. ' + esc(c.hid) : ''}</div>` : ''}
    </div><div>
      <label class="dz-l">Postup – zaškrtněte, co se dělalo dnes</label>
      ${kroky || '<p class="hcap">Bez rozpadu na kroky.</p>'}
      ${ed ? `<input class="dz-knew" id="${p}knew" data-knew="1" placeholder="＋ Další krok – napište a Enter">
        <div class="dz-act">${s && !(c.kroky || []).length ? `<button type="button" class="btn dz-sm primary" data-ksab="1">Použít postup „${esc(s.nazev)}“</button>` : ''}${(c.kroky || []).length ? `<button type="button" class="btn dz-sm" data-kuloz="1">💾 Uložit postup jako šablonu</button>` : ''}<span class="hcap">Šablona se příště nabídne sama.</span></div>` : ''}
    </div></div>`;
  }
  function firmaBlok(l, d, f) {
    const ed = smiFirmu(l, f), cs = cinF(l, f), hm = hmgDne(d), maHid = hid => cs.some(c => c.hid === hid);
    const moje = hm.filter(h => stejnaFirma(h.firma, f)), dal = hm.filter(h => !moje.includes(h) && !maHid(h.hid));
    const nab = h => `<button type="button" class="dz-hn${maHid(h.hid) ? ' on' : ''}" data-hid="${esc(h.hid)}"><span class="dz-hck">${maHid(h.hid) ? '✓' : ''}</span><span>${esc(h.name)}${h.patro ? ` <small>${esc(h.patro)}</small>` : ''}</span><small class="dz-hsrc">${h.firma && !stejnaFirma(h.firma, f) ? esc(h.firma) + ' · ' : ''}Harmonogram${h.pct != null ? ' · ' + h.pct + ' %' : ''}</small></button>`;
    return `<div class="dz-fb"><div class="dz-fbh"><span class="dz-ftag">${esc(f)}</span><b>Činnosti dnes</b>${ed ? '' : '<span class="hcap">jen čtení</span>'}</div>
      ${ed && moje.length ? `<div class="dz-l">Podle Harmonogramu dnes běží – klepněte, co se dělalo:</div><div class="dz-hns">${moje.map(nab).join('')}</div>` : ''}
      ${cs.map(c => cinRow(c, ed, d)).join('') || (ed ? '' : '<p class="hcap">Zatím nic.</p>')}
      ${ed ? `<div class="dz-cadd"><input id="dz-cq" autocomplete="off" placeholder="＋ Činnost vlastními slovy, nebo hledat v Rozpočtu (např. penetrace)…"><div class="dz-cres" id="dz-cres" hidden></div></div>
        ${dal.length ? `<details class="dz-dal"><summary>Další činnosti dnes podle Harmonogramu (${dal.length})</summary><div class="dz-hns">${dal.map(nab).join('')}</div></details>` : ''}
        <div class="dz-act"><button type="button" class="btn primary" id="dz-jakovcera">⧉ Stejně jako včera</button><button type="button" class="btn" id="dz-nadalsi">⧉ Zkopírovat na další dny…</button><span class="hcap">činnosti se často opakují – nemusíte je psát znovu</span></div>` : ''}
    </div>`;
  }
  function souhrnHtml(l, d, ro) {
    const hm = hmgDne(d), fs = firmyCinnosti(l).slice();
    hm.forEach(h => { if (h.firma && !fs.some(f => stejnaFirma(f, h.firma))) fs.push(h.firma); });
    const fy = H.firmy() || [], email = f => { const x = fy.find(z => stejnaFirma(z.firma, f)); return x ? x.email || ((x.kontakty || []).find(k => k && k.email) || {}).email || '' : ''; };
    const rows = fs.map(f => { const cs = cinF(l, f), em = email(f);
      return `<tr><td><button type="button" class="dz-fl" data-zaf="${esc(f)}"${ro ? ' disabled' : ''}>${esc(f)}</button></td><td>${cs.length ? cs.map(c => `<div>${esc(cinTxt(c, false, true))}${c.problem ? ` <span class="${c.problem.vyreseno ? 'dz-ok' : 'dz-nic'}">${c.problem.vyreseno ? '✓' : '⚠'} ${esc(problemNazev(c.problem.druh))}: ${esc(c.problem.text)}</span>` : ''}</div>`).join('') : '<span class="dz-nic">zatím nic</span>'}</td>
        <td class="dz-ts">${cs.length ? '✔' : !ro && em ? `<a class="btn dz-sm" href="mailto:${esc(em)}?subject=${encodeURIComponent('Stavební deník ' + fmt(d) + ' – doplňte činnosti')}&body=${encodeURIComponent('Dobrý den,\nprosím doplňte do Deníku v Constructu činnosti vaší firmy za ' + fmt(d) + '.\nDěkuji')}">Připomenout</a>` : ''}</td></tr>`; }).join('');
    return `<div class="dz-souhrn"><div class="dz-fbh"><span class="dz-ftag gd">SOUHRN DNE</span><b>Činnosti všech firem ${esc(fmt(d))}</b></div>
      ${rows ? `<table class="dz-st-t">${rows}</table>` : '<p class="hcap">Zatím žádná firma nic nenapsala.</p>'}
      ${ro || !H.vedeni() ? (l.souhrnGD ? `<div class="dz-ro"><b>Vedení stavby:</b> ${esc(l.souhrnGD)}</div>` : '') : `<label class="dz-l" for="dz-souhrn">Poznámka vedení stavby (GD)</label>${nastroje('dz-souhrn')}<textarea id="dz-souhrn" rows="2" placeholder="např. koordinace, převzetí 2. NP od firmy BARKOTEX">${esc(l.souhrnGD || '')}</textarea>`}</div>`;
  }
  function cinnostiHtml(l, d, ro) {
    const f = zaFirmu(); let h = '';
    if (!ro && H.vedeni()) h += `<div class="dz-act dz-zaf"><label for="dz-zafs">Píšu za firmu</label><select id="dz-zafs">${firmyVyber().map(x => `<option value="${esc(x)}"${stejnaFirma(x, f) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><span class="hcap">nebo klepněte na firmu v souhrnu</span></div>`;
    if (!ro) h += firmaBlok(l, d, f);
    if (ro || H.vedeni()) h += souhrnHtml(l, d, ro);
    return h;
  }
  // kopírování činností: z předešlého dne a na další dny
  const kopieCin = (c, f) => Object.assign({}, c, {id: 'c' + uid(), firma: f, mista: (c.mista || []).map(m => Object.assign({}, m)), kroky: (c.kroky || []).map(k => Object.assign({}, k)), by: H.kdo(), at: new Date().toISOString(), kopie: c.id, problem: undefined});
  const stejnaCin = (a, b) => a.hid ? a.hid === b.hid : fold(a.text) === fold(b.text) && fold(a.kde) === fold(b.kde);
  function jakoVcera() {
    const f = zaFirmu(), pr = listy().filter(x => x.date < S.den && cinF(x, f).length).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!pr) { H.toast('Firma ' + f + ' zatím v žádném dřívějším dni nic nemá.'); return; }
    let n = 0; zmena(l => { cinF(pr, f).forEach(c => { if (!cinF(l, f).some(x => stejnaCin(x, c))) { l.cinnosti.push(kopieCin(c, f)); n++; } }); l.prevzatoCin = {z: pr.date, firma: f, kdo: H.kdo(), at: new Date().toISOString()}; });
    H.toast(n ? 'Převzato ' + n + ' činností z ' + fmt(pr.date) + '. Upravte, co je dnes jinak.' : 'Všechno z ' + fmt(pr.date) + ' už dnes máte.');
  }
  function naDalsiDny() {
    const f = zaFirmu(), l0 = listDne(S.den), cs = cinF(l0, f);
    if (!cs.length) { H.toast('Nejdřív zapište dnešní činnosti, pak je zkopírujete.'); return; }
    const dny = []; let x = S.den; for (let i = 0; i < 10; i++) { x = dalsiPracovni(x); dny.push(x); }
    H.confirm('Zkopírovat činnosti na další dny', `<p>Firma <b>${esc(f)}</b>: ${cs.length} ${cs.length === 1 ? 'činnost' : 'činnosti'} z ${esc(fmt(S.den))}.</p><p class="hcap">Zaškrtněte pracovní dny. Kopii můžete v každém dni ještě upravit, dokud se den neuzavře. Den, kde už firma něco má, se přeskočí.</p><div class="dz-pv">${dny.map((dd, i) => `<label class="dz-pvr"><input type="checkbox" data-nd="${dd}"${i < 4 ? ' checked' : ''}><span><b>${esc(fmt(dd))}</b> ${DOW[pd(dd).getDay()]}</span></label>`).join('')}</div>`, '⧉ Zkopírovat', () => {
      const vyb = [...document.querySelectorAll('[data-nd]')].filter(c => c.checked).map(c => c.dataset.nd); if (!vyb.length) { H.toast('Nic nevybráno.'); return 'keep'; }
      grab(); let ok = 0, pres = 0;
      vyb.forEach(dd => { const l = zalozList(dd); if (l.stav === 'uzavren' || cinF(l, f).length) { pres++; return; } l.cinnosti = (l.cinnosti || []).concat(cs.map(c => Object.assign(kopieCin(c, f), {kroky: (c.kroky || []).map(k => Object.assign({}, k, {dnes: false, mn: ''})), mn: ''}))); ok++; });
      S.bezGrab = true; H.commit(); H.toast('Zkopírováno do ' + ok + ' dnů' + (pres ? ', přeskočeno ' + pres + ' (už něco mají nebo jsou uzavřené)' : '') + '. Kroky a množství se doplní v daný den.', 6000);
    });
  }
  let hledT = 0, hledN = 0;
  function hledejCin(el, q) {
    const box = $('#dz-cres', el); if (!box) return;
    q = q.trim(); if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    const sab = sablony().filter(s => fold(s.nazev).includes(fold(q)) || fold(q).includes(fold(s.nazev))).slice(0, 3);
    const zakl = `<button type="button" class="dz-ri vl" data-rv="1"><b>＋ „${esc(q)}“</b><small>vlastními slovy · Enter</small></button>${sab.map(s => `<button type="button" class="dz-ri" data-rs="${esc(s.nazev)}"><b>${esc(s.nazev)}</b><small>šablona postupu · ${s.kroky.length} kroků</small></button>`).join('')}`;
    box.innerHTML = zakl + '<div class="dz-ri hcap">Hledám v Rozpočtu…</div>'; box.hidden = false;
    clearTimeout(hledT); const n = ++hledN;
    hledT = setTimeout(async () => {
      let r = []; try { r = H.rozpHledej ? await H.rozpHledej(q, 8) : []; } catch (e) {}
      if (n !== hledN || !box.isConnected) return;
      box.innerHTML = zakl + (r.length ? r.map((x, i) => `<button type="button" class="dz-ri" data-rr="${i}"><b>${esc(x.d)}</b><small>Rozpočet${x.k ? ' · ' + esc(x.k) : ''}${x.mj ? ' · ' + esc(x.mj) : ''}${x.rp ? ' · ' + esc(x.rp) : ''}</small></button>`).join('') : `<div class="dz-ri hcap">${H.rozpHledej ? 'V Rozpočtu nic nenalezeno.' : ''}</div>`);
      box._r = r;
    }, 250);
  }
  function bindCinnosti(el) {
    bindNastroje(el);
    const on = (id, f) => { const x = $('#' + id, el); if (x) x.onclick = f; };
    const zs = $('#dz-zafs', el); if (zs) zs.onchange = () => { grab(); H.commitTise(); S.zaF = zs.value; S.otev = ''; S.bezGrab = true; H.prekresli(); };
    el.querySelectorAll('[data-zaf]').forEach(b => b.onclick = () => { if (!H.vedeni()) return; grab(); H.commitTise(); S.zaF = b.dataset.zaf; S.otev = ''; S.bezGrab = true; H.prekresli(); });
    on('dz-jakovcera', jakoVcera); on('dz-nadalsi', naDalsiDny);
    el.querySelectorAll('[data-hid]').forEach(b => b.onclick = () => { const f = zaFirmu(), h = hmgDne(S.den).find(x => String(x.hid) === b.dataset.hid); if (!h || !smiFirmu(listDne(S.den), f)) return;
      zmena(l => { const i = l.cinnosti.findIndex(c => stejnaFirma(c.firma, f) && c.hid === h.hid); if (i >= 0) l.cinnosti.splice(i, 1); else l.cinnosti.push(novaCin(f, {text: h.name + (h.patro ? ' – ' + h.patro : ''), zdroj: 'hmg', hid: h.hid})); }); });
    const q = $('#dz-cq', el), box = $('#dz-cres', el);
    const pridej = o => { const f = zaFirmu(); let id = ''; zmena(l => { const c = novaCin(f, o); id = c.id; l.cinnosti.push(c); }); S.otev = id; H.prekresli(); setTimeout(() => { const x = document.getElementById('dz-c-' + id + '-kde'); if (x) x.focus(); }, 30); };
    if (q) {
      q.oninput = () => hledejCin(el, q.value);
      q.onkeydown = e => { if (e.key === 'Enter' && q.value.trim()) { e.preventDefault(); pridej({text: q.value.trim(), zdroj: 'vlastni'}); } if (e.key === 'Escape') { q.value = ''; hledejCin(el, ''); } };
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = q.value.trim();
        if (b.dataset.rv) pridej({text: t, zdroj: 'vlastni'});
        else if (b.dataset.rs) { const s = sablony().find(x => x.nazev === b.dataset.rs); pridej({text: s.nazev, zdroj: 'vlastni', kroky: krokyZeSablony(s)}); }
        else if (b.dataset.rr) { const r = (box._r || [])[+b.dataset.rr]; if (r) pridej({text: r.d, zdroj: 'rozp', rk: r.k || '', mj: r.mj || ''}); } };
    }
    el.querySelectorAll('[data-cid]').forEach(row => {
      const id = row.dataset.cid, c = () => najdiCin(id), uloz = () => { H.commitTise(); };
      const b = row.querySelector('[data-copen]'); if (b) b.onclick = () => { grab(); H.commitTise(); S.otev = S.otev === id ? '' : id; S.bezGrab = true; H.prekresli(); };
      const del = row.querySelector('[data-cdel]'); if (del) del.onclick = () => zmena(l => { l.cinnosti = l.cinnosti.filter(x => x.id !== id); });
      row.querySelectorAll('[data-cf]').forEach(x => x.addEventListener('change', () => { const o = c(); if (!o) return; o[x.dataset.cf] = x.value.trim(); uloz(); }));
      row.querySelectorAll('[data-kt]').forEach(x => x.addEventListener('change', () => { const o = c(); if (o && x.value.trim()) { o.kroky[+x.dataset.kt].t = x.value.trim(); uloz(); } }));
      row.querySelectorAll('[data-kmn]').forEach(x => x.addEventListener('change', () => { const o = c(); if (o) { o.kroky[+x.dataset.kmn].mn = x.value.trim(); uloz(); } }));
      row.querySelectorAll('[data-kp]').forEach(x => x.addEventListener('change', () => { const o = c(); if (o) { o.kroky[+x.dataset.kp].pozn = x.value.trim(); uloz(); } }));
      row.querySelectorAll('[data-kdnes]').forEach(x => x.onchange = () => zmena(() => { const o = c(); if (o) o.kroky[+x.dataset.kdnes].dnes = x.checked; }));
      row.querySelectorAll('[data-kx]').forEach(x => x.onclick = () => zmena(() => { const o = c(); if (o) o.kroky.splice(+x.dataset.kx, 1); }));
      row.querySelectorAll('[data-kup]').forEach(x => x.onclick = () => zmena(() => { const o = c(), i = +x.dataset.kup; if (o && i > 0) { const k = o.kroky.splice(i, 1)[0]; o.kroky.splice(i - 1, 0, k); } }));
      const kn = row.querySelector('[data-knew]'); if (kn) kn.onkeydown = e => { if (e.key === 'Enter' && kn.value.trim()) { e.preventDefault(); const t = kn.value.trim(); zmena(() => { const o = c(); if (o) (o.kroky = o.kroky || []).push({t, dnes: true, mn: '', pozn: ''}); }); setTimeout(() => { const y = document.getElementById('dz-c-' + id + '-knew'); if (y) y.focus(); }, 30); } };
      const ks = row.querySelector('[data-ksab]'); if (ks) ks.onclick = () => zmena(() => { const o = c(); if (o) o.kroky = krokyZeSablony(sablonaPro(o.text)); });
      const ku = row.querySelector('[data-kuloz]'); if (ku) ku.onclick = () => { const o = c(); if (!o) return; const nz = (sablonaPro(o.text) || {}).nazev || o.text.split(/\s[–-]\s/)[0];
        H.confirm('Uložit postup jako šablonu', `<p class="hcap">Šablona se příště nabídne sama u činnosti, která má v názvu toto slovo.</p><label class="dz-l" for="dz-sabn">Název šablony</label><input id="dz-sabn" value="${esc(nz)}" style="width:100%"><ol class="dz-ol">${o.kroky.map(k => `<li>${esc(k.t)}${k.pozn ? ' <small>(' + esc(k.pozn) + ')</small>' : ''}</li>`).join('')}</ol>`, '💾 Uložit šablonu', () => {
          const n = (($('#dz-sabn') || {}).value || '').trim(); if (!n) return 'keep';
          const vl = (H.projekt().denikSablony || []).filter(x => fold(x.nazev) !== fold(n)).concat([{nazev: n, kroky: o.kroky.map(k => ({t: k.t, pozn: k.pozn || ''})), kdo: H.kdo(), at: new Date().toISOString()}]);
          H.ulozProjekt('denikSablony', vl); H.toast('Šablona „' + n + '“ uložena.'); }); };
      const pin = row.querySelector('[data-cpin]'); if (pin) pin.onclick = async () => { if (!H.spendlik) { H.toast('Půdorys tu není k dispozici.'); return; } grab(); H.commitTise(); const o = c(); if (!o) return; const last = (o.mista || []).slice(-1)[0]; const r = await H.spendlik(last ? Object.assign({}, last, {x: -1, y: -1, room: ''}) : null); if (r) zmena(() => { const oo = c(); if (oo) { oo.mista = (oo.mista || []).concat([r]); if (!oo.kde && r.room) oo.kde = [r.fname, 'm. ' + r.room].filter(Boolean).join(' · '); } }); };
      const pb = row.querySelector('[data-cprob]'); if (pb) pb.onclick = () => { grab(); H.commitTise(); problemDialog(id); };
      const pv = row.querySelector('[data-pvyr]'); if (pv) pv.onclick = () => zmena(() => { const o = c(); if (o && o.problem) o.problem.vyreseno = {kdo: H.kdo(), at: new Date().toISOString()}; });
      row.querySelectorAll('[data-cpx]').forEach(x => x.onclick = () => zmena(() => { const o = c(); if (o) o.mista.splice(+x.dataset.cpx, 1); }));
    });
  }
  // vlastní stroj (uloží se ke stavbě a příště se nabídne všem)
  function vlastniStroj() {
    H.confirm('Vlastní stroj', `<label class="dz-l" for="dz-sn">Název stroje</label><input id="dz-sn" style="width:100%" placeholder="např. Stavební výtah GEDA 500 Z"><label class="dz-l" for="dz-sp">Profese</label><select id="dz-sp" style="width:100%">${PROFESE.map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join('')}</select><label class="dz-chk"><input type="checkbox" id="dz-se"> elektrický (nabídne prohlášení o revizi)</label>`, '＋ Přidat stroj', () => {
      let n = (($('#dz-sn') || {}).value || '').trim(); if (!n) return 'keep'; if (($('#dz-se') || {}).checked && !/\(el\.\)/.test(n)) n += ' (el.)';
      const vl = (H.projekt().denikStroje || []).filter(x => fold(x.n) !== fold(n)).concat([{n, prof: ($('#dz-sp') || {}).value || 'ostatni', firma: mojeFirma(), kdo: H.kdo(), at: new Date().toISOString()}]);
      H.ulozProjekt('denikStroje', vl);
      grab(); const l = zalozList(S.den); if (l.stav !== 'uzavren' && !maStroj(l, n)) l.stroje = strojeRadky(l).concat([n]).join('\n'); S.bezGrab = true; H.commit(); H.toast('Stroj přidán. Příště se nabídne v profesi i ve Vlastních strojích.');
    });
  }
  function listHtml(d) {
    const l0 = listDne(d), uz = l0 && l0.stav === 'uzavren', ro = uz || !lzePsat(), l = l0 || {date: d, lide: [], prasnost: {}, pristupnost: {}, podpisy: []};
    const P = H.projekt(), u = P.denikUvod || {};
    const zz = uz ? (l.zaznamy || []) : zaznamyListu(d).map(snimek);
    const b1 = zz.filter(z => ['prace', 'dodavka'].includes(z.typ || 'prace')), b2 = zz.filter(z => !['prace', 'dodavka'].includes(z.typ || 'prace'));
    const ta = (id, val, ph, rows) => ro ? `<div class="dz-ro">${esc(val) || '<span class="hcap">–</span>'}</div>` : `<textarea id="${id}" rows="${rows || 2}" placeholder="${esc(ph)}">${esc(val || '')}</textarea>`;
    const chk = (id, o, lab, ph) => ro ? `<div class="dz-ro">${o && o.ano ? '☑ ' : '☐ '}${esc(lab)}${o && o.text ? ': ' + esc(o.text) : ''}</div>` : `<label class="dz-chk"><input type="checkbox" id="${id}"${o && o.ano ? ' checked' : ''}> ${esc(lab)}</label><input id="${id}t" value="${esc((o && o.text) || '')}" placeholder="${esc(ph)}">`;
    const pocasi = l.pocasi ? (l.pocasi.rucne ? l.pocasi.text : pocasiTxt(l.pocasi)) : '';
    const s = stavDne(d), kv = (l.podpisy || []).filter(p => p.typ === 'kvalif');
    const podpisy = (l.podpisy || []).map(p => `<div class="dz-pod ${p.typ}"><b>${p.typ === 'kvalif' ? '✅ Kvalifikovaný podpis' : p.typ === 'vyjadreni' ? '💬 Vyjádření' : '✍ Podpis v aplikaci'}</b> ${esc(p.kdo || '')}${p.role ? ` <span class="hcap">(${esc(p.role)})</span>` : ''} <span class="hcap">${esc(kdyCas(p.at))}</span>
      ${p.typ === 'kvalif' ? `<div class="hcap">Certifikát: ${esc(p.cert || 'neznámý')}${p.vydavatel ? ' · vydal ' + esc(p.vydavatel) : ''} · ${p.razitko ? 's časovým razítkem ✓' : '<span style="color:var(--red)">bez časového razítka</span>'}${p.soubor && p.soubor.url ? ` · <a href="${esc(p.soubor.url)}" target="_blank" rel="noopener">podepsané PDF</a>` : ''}${p.shoda === false ? ' · <span style="color:var(--red)">PDF není z tohoto listu?</span>' : ''}</div>` : ''}${p.text ? `<div>${esc(p.text)}</div>` : ''}</div>`).join('');
    return `${navHtml()}
      <div class="card dz-list-h"><button type="button" class="btn" id="dz-zpet">← Všechny listy</button>
        <div class="dz-lt"><small>Stavební deník · ${esc(u.nazev || P.name || '')}</small><h3>Denní list ${l.cislo ? 'č. ' + l.cislo : '(číslo dostane při uzavření)'} · ${esc(fmt(d))} <span class="hcap">${DOW[pd(d).getDay()]}</span></h3></div>
        <span class="dz-st ${s.k}">${s.t}</span>
        <div class="dz-ha">${d > '0' ? `<button type="button" class="btn" data-dzpv="-1" title="Předchozí den">‹</button><button type="button" class="btn" data-dzpv="1" title="Další den">›</button>` : ''}<button type="button" class="btn" id="dz-pdf">⬇ PDF</button></div></div>
      ${!ro && !predchozi(d) ? `<div class="card dz-prev"><button type="button" class="btn dz-sm" id="dz-nepr" aria-pressed="${!!l.nepracovni}">☾ Nepracovní den</button><span class="hcap">${l.nepracovni ? 'Označeno jako nepracovní den – nehlídá se lhůta.' : 'víkend, svátek, přerušení prací – den se nehlídá'}</span></div>` : ''}
      ${!ro && predchozi(d) ? `<div class="card dz-prev"><button type="button" class="btn primary" id="dz-prevz">⧉ Převzít z předešlého dne</button><button type="button" class="btn dz-sm" id="dz-nepr" aria-pressed="${!!l.nepracovni}">☾ Nepracovní den</button><span class="hcap">${l.prevzato ? `Převzato z ${esc(fmt(l.prevzato.z))} – zkontrolujte a opravte, co dnes neplatí.` : `z ${esc(fmt(predchozi(d).date))}: vyberete, co převzít (lidé, mechanizace, stav staveniště…) – nemusíte psát to samé každý den`}</span></div>` : ''}
      ${uz ? `<div class="card dz-lock">🔒 List je uzavřený ${esc(kdyCas(l.uzavrenAt))} (${esc(l.uzavrel || '')}). Nic v něm nejde přepsat ani smazat. Opravu napíšete novým záznamem tlačítkem „Oprava…“. <span class="hcap" id="dz-hash">Otisk: ${esc((l.hash || '').slice(0, 16))}… ověřuji…</span></div>` : ''}
      <div class="dz-grid"><div>
      ${sekce('B.1 a)', 'Jména osob pracujících na staveništi', lideHtml(l, ro))}
      ${sekce('B.1 b)', 'Počasí a stav staveniště', `${ro ? `<div class="dz-ro">${esc(pocasi) || '<span class="hcap">–</span>'}</div>` : `<div class="dz-act"><span class="dz-poc-t">${l.pocasi && !l.pocasi.rucne ? '☁ ' + esc(pocasi) : S.pocBezi === S.den ? '☁ Zapisuji počasí…' : '☁ Počasí se zapíše samo (ráno · poledne · večer)'}</span><button type="button" class="btn dz-sm" id="dz-poc" title="Načíst počasí znovu">↻</button><span class="hcap">samo podle adresy stavby</span></div>${!l.pocasi || l.pocasi.rucne ? `<input id="dz-pocruc" value="${esc(l.pocasi ? l.pocasi.text : '')}" placeholder="nebo napište ručně: polojasno, ráno 3 °C, poledne 8 °C">` : ''}`}
        <label class="dz-l">Stav staveniště</label>${ta('dz-stavst', l.stavSt, 'např. staveniště uklizené, příjezd volný, lešení dvorní fasáda')}`)}
      ${sekce('B.1 c, d)', 'Činnosti dne a dodávky', `${cinnostiHtml(l, d, ro)}${b1.map(z => zaznamHtml(z, ro, uz ? l : null)).join('')}
        ${l.prace ? `<label class="dz-l">Množství a časový postup (dřívější zápis)</label>${ta('dz-prace', l.prace, '')}` : ''}
        <label class="dz-l">Dodávky materiálu, uskladnění, zabudování (č. dodacího listu)</label>${ta('dz-dod', l.dodavky, 'např. sádrokarton Knauf 80 desek, DL 2026-1145, uskladněno 1. PP')}`)}
      ${sekce('B.1 e–g)', 'Mechanizace, prašnost, přístupnost', `<label class="dz-l">Nasazená mechanizace</label>${ro ? '' : strojeHtml(l, d)}${ta('dz-stroje', l.stroje, 'klepněte na stroje výše (rozbalte profesi), hodiny dopište: např. omítací stroj (el.) 8 h', 2)}${elRevHtml(l, ro)}
        ${chk('dz-pras', l.prasnost, 'Opatření proti prašnosti', 'jaká: kropení, plachty, čištění vozovky…')}${chk('dz-pris', l.pristupnost, 'Opatření k zajištění přístupnosti', 'jaká: průchod pro chodce, nájezd…')}`)}
      ${sekce('B.2', 'Další záznamy (kontroly, zakrytí, změny, vícepráce, úrazy…)', b2.length ? b2.map(z => zaznamHtml(z, ro, uz ? l : null)).join('') : '<p class="hcap">Žádné.</p>')}
      </div><div>
      ${sekce('C', 'Uzavření a podpisy', `${podpisy || '<p class="hcap">Zatím nikdo nepodepsal.</p>'}
        ${!uz ? (lzeUzavrit() ? `<button type="button" class="btn primary dz-big" id="dz-uzavri">🔒 Uzavřít a podepsat den</button><p class="hcap">Po uzavření dostane list číslo ${uzavrene().length + 1}, zamkne se a uloží se jeho otisk. Uzavírá stavbyvedoucí / vedení stavby.</p>` : '<p class="hcap">Uzavírá stavbyvedoucí nebo vedení stavby.</p>')
          : `<div class="dz-podb"><button type="button" class="btn" id="dz-vyj">💬 Podepsat / vyjádřit se (TDS, investor…)</button>
             <button type="button" class="btn primary" id="dz-kvdl">⬇ Stáhnout PDF k podpisu</button>
             <label class="btn" for="dz-kvup">⬆ Nahrát podepsané PDF</label><input type="file" id="dz-kvup" accept="application/pdf,.pdf" hidden></div>
             <p class="hcap">Kvalifikovaný podpis: PDF podepište v Adobe Readeru (Všechny nástroje → Použít certifikát → Digitálně podepsat) certifikátem PostSignum na tokenu nebo autorizačním razítkem ČKAIT, s časovým razítkem. Pak ho sem nahrajte – uloží se na Disk Google k listu.${kv.length ? '' : ' Zatím chybí.'}</p>`}`)}
      ${sekce('i', 'Kontrola podle zákona', kontrolaHtml(l, zz, u))}
      </div></div>`;
  }
  function kontrolaHtml(l, zz, u) {
    const ok = (b, t) => `<li class="${b ? 'ok' : 'no'}">${b ? '✓' : '✗'} ${t}</li>`;
    return `<ul class="dz-kon">${[
      ok((l.lide || []).length, 'jména lidí na staveništi'), ok(!!l.pocasi, 'počasí'), ok(!!(l.stavSt || '').trim(), 'stav staveniště'), ok((l.cinnosti || []).length || zz.some(z => (z.typ || 'prace') === 'prace') || (l.prace || '').trim(), 'činnosti dne (provedené práce)'),
      ok(true, 'dodávky (nepovinné, když nebyly)'), ok(true, 'mechanizace (nepovinné, když nebyla)'), ok(l.prasnost && (l.prasnost.ano || l.prasnost.text), 'prašnost (zaškrtněte, nebo napište „nebylo třeba“)'), ok(l.pristupnost && (l.pristupnost.ano || l.pristupnost.text), 'přístupnost (zaškrtněte, nebo napište „nebylo třeba“)'),
      ok(l.stav === 'uzavren', 'uzavřeno nejpozději další pracovní den'), ok((l.podpisy || []).some(p => p.typ === 'kvalif'), 'kvalifikovaný podpis stavbyvedoucího'), ok(!!u.predaniStaveniste, 'úvodní listy: datum předání staveniště')].join('')}</ul>`;
  }

  // ---------- úvodní listy (část A) ----------
  function uvodData() {
    const P = H.projekt(), u = Object.assign({}, P.denikUvod || {});
    const fy = H.firmy(), lide = H.clenove();
    const najdi = re => lide.filter(c => re.test((c.roleNazev || '') + ' ' + (c.pozice || '') + ' ' + (c.funkce || '')));
    return {P, u, fy, lide,
      nazev: u.nazev || P.name || '', misto: [P.ulice, [P.psc, P.mesto].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      stavebnik: u.stavebnik || P.investor || '', zhotovitel: u.zhotovitel || P.company || '',
      sv: u.stavbyvedouci || (najdi(/stavbyved/i)[0] || {}).jmeno || '',
      tds: u.tds || najdi(/TDS|technický dozor/i).map(c => c.jmeno + (c.firma ? ' (' + c.firma + ')' : '')).join(', '),
      ad: u.ad || najdi(/autorsk|architekt|projektant/i).map(c => c.jmeno + (c.firma ? ' (' + c.firma + ')' : '')).join(', '),
      zapisuji: lide.filter(c => c.zapisuje), dok: H.dokumentace()};
  }
  function uvodHtml() {
    const x = uvodData(), u = x.u, ed = S.uvodEd && H.adm() && !H.ro();
    const f = (k, lab, val, ph, cls) => `<div class="dz-f ${cls || ''}"><label for="du-${k}">${lab}</label>${ed ? `<input id="du-${k}" value="${esc(u[k] != null ? u[k] : val || '')}" placeholder="${esc(ph || '')}">` : `<div class="dz-ro">${esc(u[k] || val || '') || '<span class="dz-chybi">doplnit</span>'}</div>`}</div>`;
    const zm = Array.isArray(u.zmeny) ? u.zmeny : [];
    return `${navHtml()}
      <div class="card dz-head"><div><h3>Úvodní listy stavebního deníku</h3><p class="hcap">Příloha č. 12, část A. Většina se vyplní sama z Detailu stavby, Firem a Role a lidé. Doplňte jen to, co je označené „doplnit“.</p></div>
        <div class="dz-ha">${H.adm() && !H.ro() ? (ed ? '<button type="button" class="btn primary" id="du-ulozit">Uložit</button><button type="button" class="btn" id="du-zrusit">Zrušit</button>' : '<button type="button" class="btn" id="du-upravit">✎ Upravit</button>') : ''}<button type="button" class="btn" id="du-pdf">⬇ PDF úvodních listů</button></div></div>
      <div class="dz-grid"><div>
      ${sekce('A a)', 'Stavba podle povolení', f('nazev', 'Název stavby', x.nazev) + `<div class="dz-r3">${f('povVydal', 'Povolení vydal (úřad)', '', 'MČ Praha 1, odbor výstavby')}${f('povDatum', 'Datum vydání', '', '12. 3. 2025')}${f('povCj', 'Číslo jednací', '', 'UMCP1/123456/2025')}</div>`)}
      ${sekce('A b)', 'Místo stavby', `<div class="dz-r3">${f('misto', 'Adresa', x.misto)}${f('parcela', 'Parcelní číslo', '', 'parc. č. 123/4')}${f('ku', 'Katastrální území', '', 'Nové Město')}</div>`)}
      ${sekce('A c)', 'Účastníci výstavby', `<div class="dz-r2">${f('stavebnik', 'Stavebník (investor)', x.stavebnik)}${f('zhotovitel', 'Zhotovitel', x.zhotovitel)}</div>${f('projektant', 'Projektant (firma, sídlo)', '', 'HILL Architects s.r.o., Praha')}
        <label class="dz-l">Poddodavatelé (z Firem)</label><div class="dz-ro dz-small">${x.fy.map(fm => `<div><b>${esc(fm.firma || '')}</b>${fm.ico ? ' · IČO ' + esc(fm.ico) : ''}${fm.sidlo || fm.adresa ? ' · ' + esc(fm.sidlo || fm.adresa) : ''}</div>`).join('') || '–'}</div>`)}
      ${sekce('A d)', 'Odborné vedení provádění stavby', `<div class="dz-r3">${f('stavbyvedouci', 'Stavbyvedoucí', x.sv)}${f('autorizace', 'Autorizace ČKAIT č.', '', '0001234')}${f('obor', 'Obor autorizace', '', 'pozemní stavby')}</div>${f('opravneni', 'Rozsah oprávnění a odpovědnosti', '', 'řízení provádění celé stavby')}`)}
      ${sekce('A e)', 'Technický a autorský dozor', `<div class="dz-r2">${f('tds', 'Technický dozor stavebníka', x.tds)}${f('ad', 'Autorský dozor', x.ad)}</div>`)}
      </div><div>
      ${sekce('A f)', 'Další osoby oprávněné zapisovat (§ 166 odst. 2)', `<div class="dz-ro dz-small">${x.zapisuji.map(c => `<div><b>${esc(c.jmeno)}</b> · ${esc(c.roleNazev || c.funkce || '')}${c.firma ? ' · ' + esc(c.firma) : ''}</div>`).join('') || '–'}</div><p class="hcap">Podle Správa stavby → Role a lidé (kdo do Deníku zapisuje).</p>`)}
      ${sekce('A g)', 'Projektová a technická dokumentace', `<div class="dz-ro dz-small">${x.dok.slice(0, 40).map(d => `<div>${esc(d)}</div>`).join('') || '–'}${x.dok.length > 40 ? `<div class="hcap">… a dalších ${x.dok.length - 40}</div>` : ''}</div><p class="hcap">Ze záložky Dokumentace (včetně změn – nové verze výkresů).</p>`)}
      ${sekce('A h)', 'Dokumenty a doklady ke stavbě', ed ? `<textarea id="du-doklady" rows="4" placeholder="Smlouva o dílo ze dne…, stavební povolení…, protokol o předání staveniště…">${esc(u.doklady || '')}</textarea>` : `<div class="dz-ro">${esc(u.doklady || '') || '<span class="dz-chybi">doplnit</span>'}</div>`)}
      ${sekce('', 'Vedení deníku', `<div class="dz-r2">${f('predaniStaveniste', 'Předání staveniště (deník se vede od)', '', '2025-04-01')}${f('dokonceni', 'Dokončení / uzavření deníku', '', '')}</div>`)}
      ${sekce('A i)', 'Změny zhotovitelů a odpovědných osob', `${zm.length ? zm.map(z => `<div class="dz-small"><b>${esc(z.datum)}</b> · ${esc(z.co)}: ${esc(z.z || '–')} → ${esc(z.na)} <span class="hcap">(${esc(z.kdo || '')})</span></div>`).join('') : '<p class="hcap">Zatím žádné. Změna stavbyvedoucího, TDS, zhotovitele nebo autorského dozoru se sem zapíše sama s datem.</p>'}`)}
      ${sekce('', 'Podpisy a razítka osob podle § 155', `<p class="hcap">Osoby s vybranými činnostmi (stavbyvedoucí, autorizovaný TDS…) prokazují oprávnění razítkem a podpisem. Elektronicky: PDF úvodních listů podepište autorizačním razítkem ČKAIT a nahrajte.</p>
        ${(u.podpisy || []).map(p => `<div class="dz-pod kvalif"><b>✅ ${esc(p.cert || p.kdo || '')}</b> <span class="hcap">${esc(kdyCas(p.at))}${p.razitko ? ' · s časovým razítkem' : ''}</span>${p.soubor && p.soubor.url ? ` · <a href="${esc(p.soubor.url)}" target="_blank" rel="noopener">PDF</a>` : ''}</div>`).join('')}
        ${H.ro() ? '' : `<label class="btn" for="du-kvup">⬆ Nahrát podepsané PDF úvodních listů</label><input type="file" id="du-kvup" accept="application/pdf,.pdf" hidden>`}`)}
      </div></div>`;
  }
  const UVOD_POLE = ['nazev', 'povVydal', 'povDatum', 'povCj', 'misto', 'parcela', 'ku', 'stavebnik', 'zhotovitel', 'projektant', 'stavbyvedouci', 'autorizace', 'obor', 'opravneni', 'tds', 'ad', 'predaniStaveniste', 'dokonceni'];
  const SLEDOVAT = {zhotovitel: 'Zhotovitel', stavbyvedouci: 'Stavbyvedoucí', tds: 'Technický dozor', ad: 'Autorský dozor'};
  function ulozUvod() {
    const P = H.projekt(), x = uvodData(), stare = Object.assign({}, P.denikUvod || {}), u = Object.assign({}, stare);
    const auto = {nazev: x.nazev, misto: x.misto, stavebnik: x.stavebnik, zhotovitel: x.zhotovitel, stavbyvedouci: x.sv, tds: x.tds, ad: x.ad};
    UVOD_POLE.forEach(k => { const el = $('#du-' + k); if (el) u[k] = el.value.trim(); });
    const dk = $('#du-doklady'); if (dk) u.doklady = dk.value.trim();
    const zm = Array.isArray(u.zmeny) ? u.zmeny.slice() : [], dnes = iso(new Date());
    Object.keys(SLEDOVAT).forEach(k => { const z = stare[k] || auto[k] || '', na = u[k] || ''; if ((stare[k] || stare._zalozeno) && z !== na && na) zm.push({datum: dnes, co: SLEDOVAT[k], z, na, kdo: H.kdo()}); });
    u.zmeny = zm; u._zalozeno = u._zalozeno || dnes;
    H.ulozProjekt('denikUvod', u); S.uvodEd = false; H.toast('Úvodní listy uloženy');
  }

  // ---------- uzavření ----------
  async function uzavri(d) {
    const l = zalozList(d); grab();
    const zz = zaznamyListu(d), prev = uzavrene().slice(-1)[0];
    Object.assign(l, {stav: 'uzavren', cislo: (prev ? prev.cislo || 0 : 0) + 1, zaznamy: zz.map(snimek), uzavrel: H.kdo(), uzavrenAt: new Date().toISOString(), prevHash: prev ? prev.hash || '' : '', stavba: (H.projekt().denikUvod || {}).nazev || H.projekt().name || ''});
    l.hash = await sha(kanon(obsahListu(l)));
    l.podpisy = (l.podpisy || []).concat([{typ: 'prosty', kdo: H.kdo(), role: H.roleNazev(), at: l.uzavrenAt}]);
    H.commit(); H.toast('List č. ' + l.cislo + ' uzavřen a zamčen');
  }
  async function overHash(l) {
    const h = await sha(kanon(obsahListu(l))); const prev = uzavrene().find(x => x.cislo === (l.cislo || 0) - 1);
    return {ok: h === l.hash, retez: !prev || prev.hash === (l.prevHash || '')};
  }

  // ---------- PDF ----------
  async function pdfListu(l, d) {
    const P = H.projekt(), u = P.denikUvod || {};
    const title = 'Stavební deník – ' + (u.nazev || P.name || '') + ' – denní list ' + (l.cislo ? 'č. ' + l.cislo : '(neuzavřený)') + ' – ' + fmt(d) + (l.hash ? ' – otisk ' + l.hash : '');
    return renderPdf(blokyListu(l, d), title);
  }
  // 5.55: víc uzavřených dní v jednom PDF = jeden kvalifikovaný podpis (titul nese otisky všech listů, podle nich se podpis přiřadí)
  async function pdfVice(ls) {
    const P = H.projekt(), u = P.denikUvod || {}, od = ls[0].cislo, doo = ls[ls.length - 1].cislo;
    const title = 'Stavební deník – ' + (u.nazev || P.name || '') + ' – denní listy č. ' + od + (doo !== od ? '–' + doo : '') + ' – otisky ' + ls.map(l => l.hash).join(' ');
    let bl = [{h: 'Stavební deník · denní listy č. ' + od + (doo !== od ? '–' + doo : '')}, {kv: [['Stavba', u.nazev || P.name || ''], ['Počet listů', String(ls.length)], ['Zhotovitel', u.zhotovitel || P.company || '']]},
      {s: 'Obsah – podpisem stvrzuji všechny tyto listy'}, {p: ls.map(l => 'List č. ' + l.cislo + ' · ' + fmt(l.date) + ' (' + DOW[pd(l.date).getDay()] + ') · uzavřel ' + (l.uzavrel || '') + ' ' + kdyCas(l.uzavrenAt)).join('\n')},
      {p: ls.map(l => 'Otisk listu č. ' + l.cislo + ': ' + l.hash).join('\n'), small: true}];
    ls.forEach(l => { bl = bl.concat([{pb: 1}], blokyListu(l, l.date)); });
    return renderPdf(bl, title);
  }
  function blokyListu(l, d) {
    const P = H.projekt(), u = P.denikUvod || {}, zz = l.stav === 'uzavren' ? (l.zaznamy || []) : zaznamyListu(d).map(snimek);
    return [{h: 'Stavební deník · denní list ' + (l.cislo ? 'č. ' + l.cislo : '(neuzavřený – jen náhled)')}, {kv: [['Stavba', u.nazev || P.name || ''], ['Datum', fmt(d) + ' (' + DOW[pd(d).getDay()] + ')'], ['Zhotovitel', u.zhotovitel || P.company || '']]},
      {s: 'B.1 a) Osoby pracující na staveništi'}, {p: (l.lide || []).map(x => x.jmeno + (x.firma ? ' (' + x.firma + ')' : '')).join(', ') || '–'},
      {s: 'B.1 b) Počasí a stav staveniště'}, {p: (l.pocasi ? (l.pocasi.rucne ? l.pocasi.text : pocasiTxt(l.pocasi)) : '–') + (l.stavSt ? '\nStav staveniště: ' + l.stavSt : '')},
      {s: 'B.1 c–d) Činnosti dne a dodávky'}, {p: cinnostiPdf(l) || ''}, ...zz.filter(z => ['prace', 'dodavka'].includes(z.typ || 'prace')).map(z => ({z})), {p: [l.prace ? 'Množství a postup: ' + l.prace : '', l.dodavky ? 'Dodávky: ' + l.dodavky : ''].filter(Boolean).join('\n') || ''},
      {s: 'B.1 e–g) Mechanizace, prašnost, přístupnost'}, {p: ['Mechanizace: ' + (l.stroje || '–'), 'Prašnost: ' + (l.prasnost && l.prasnost.ano ? 'ano' : 'ne') + (l.prasnost && l.prasnost.text ? ' – ' + l.prasnost.text : ''), 'Přístupnost: ' + (l.pristupnost && l.pristupnost.ano ? 'ano' : 'ne') + (l.pristupnost && l.pristupnost.text ? ' – ' + l.pristupnost.text : ''), l.elRevize && l.elRevize.ano ? '☑ ' + EL_PROHL + ' (' + (l.elRevize.kdo || '') + ')' : ''].join('\n')},
      {s: 'B.2 Další záznamy'}, ...(zz.filter(z => !['prace', 'dodavka'].includes(z.typ || 'prace')).map(z => ({z}))), {p: zz.some(z => !['prace', 'dodavka'].includes(z.typ || 'prace')) ? '' : '–'},
      {s: 'C Uzavření a podpisy'}, {p: l.stav === 'uzavren' ? `Uzavřel ${l.uzavrel || ''} dne ${kdyCas(l.uzavrenAt)}. Po uzavření nelze list měnit; opravy se zapisují novým záznamem.\n` + (l.podpisy || []).filter(p => p.typ !== 'kvalif').map(p => (p.typ === 'vyjadreni' ? 'Vyjádření: ' : 'Podpis v aplikaci: ') + p.kdo + (p.role ? ' (' + p.role + ')' : '') + ' ' + kdyCas(p.at) + (p.text ? ' – ' + p.text : '')).join('\n') : 'List není uzavřený.'},
      {p: l.hash ? `Otisk listu SHA-256: ${l.hash}\nOtisk předchozího listu: ${l.prevHash || '– (první list)'}` : '', small: true}];
  }
  async function pdfUvodu() {
    const x = uvodData(), u = x.u, title = 'Stavební deník – úvodní listy – ' + x.nazev;
    const bl = [{h: 'Stavební deník · úvodní listy'}, {s: 'A a) Stavba podle povolení'}, {kv: [['Název stavby', x.nazev], ['Povolení vydal', u.povVydal || ''], ['Datum vydání', u.povDatum || ''], ['Číslo jednací', u.povCj || '']]},
      {s: 'A b) Místo stavby'}, {kv: [['Adresa', u.misto || x.misto], ['Parcelní číslo', u.parcela || ''], ['Katastrální území', u.ku || '']]},
      {s: 'A c) Účastníci výstavby'}, {kv: [['Stavebník', x.stavebnik], ['Zhotovitel', x.zhotovitel], ['Projektant', u.projektant || '']]}, {p: 'Poddodavatelé: ' + (x.fy.map(f => f.firma + (f.ico ? ' (IČO ' + f.ico + ')' : '')).join('; ') || '–')},
      {s: 'A d) Odborné vedení provádění stavby'}, {kv: [['Stavbyvedoucí', x.sv], ['Autorizace ČKAIT č.', u.autorizace || ''], ['Obor', u.obor || ''], ['Rozsah oprávnění', u.opravneni || '']]},
      {s: 'A e) Technický a autorský dozor'}, {kv: [['Technický dozor', x.tds], ['Autorský dozor', x.ad]]},
      {s: 'A f) Další osoby oprávněné zapisovat'}, {p: x.zapisuji.map(c => c.jmeno + ' – ' + (c.roleNazev || c.funkce || '') + (c.firma ? ', ' + c.firma : '')).join('\n') || '–'},
      {s: 'A g) Projektová dokumentace'}, {p: x.dok.join('\n') || '–', small: true}, {s: 'A h) Dokumenty a doklady'}, {p: u.doklady || '–'},
      {s: 'A i) Změny zhotovitelů a odpovědných osob'}, {p: (u.zmeny || []).map(z => z.datum + ' ' + z.co + ': ' + (z.z || '–') + ' → ' + z.na).join('\n') || '–'},
      {kv: [['Předání staveniště', u.predaniStaveniste || ''], ['Dokončení', u.dokonceni || '']]}];
    return renderPdf(bl, title);
  }
  async function renderPdf(bl, title) {
    const PW = 595, PH = 842, M = 42, W = PW - 2 * M, doc = new H.PdfDoc(PW, PH), R = doc.F.R, B = doc.F.B, BOT = PH - M - 18;
    let y = 0, n = 0;
    const strana = () => { doc.page(); n++; y = M; doc.rect(M, y, 14, 14, '#F4D23C'); doc.text(M + 20, y + 11, 'Constructo · Stavební deník', {bold: true, size: 10}); doc.text(PW - M, y + 11, 'strana ' + n, {size: 8, color: '#777777', align: 'right'}); y += 26; };
    const need = h => { if (y + h > BOT) strana(); };
    strana();
    for (const b of bl) {
      if (b.pb) { if (y > M + 30) strana(); }
      else if (b.h) { need(30); doc.text(M, y + 18, b.h, {bold: true, size: 16}); y += 30; }
      else if (b.s) { need(26); y += 6; doc.rect(M, y, W, 18, '#111111'); doc.text(M + 6, y + 13, b.s, {bold: true, size: 9.5, color: '#ffffff'}); y += 24; }
      else if (b.kv) { b.kv.forEach(([k, v]) => { const ls = H.wrapText(v || '–', R, 9.5, W - 150); need(ls.length * 13 + 4); doc.text(M, y + 10, k, {size: 9, color: '#666666'}); ls.forEach((t, i) => doc.text(M + 150, y + 10 + i * 13, t, {size: 9.5, bold: i === 0 && !!v})); y += ls.length * 13 + 4; }); }
      else if (b.z) { const z = b.z, head = `${z.by}${z.strana ? ' · ' + z.strana : ''} · ${H.typNazev(z.typ)} · ${z.at ? new Date(z.at).toLocaleTimeString('cs-CZ', {hour: '2-digit', minute: '2-digit'}) : ''}${z.oprava ? ' · OPRAVA dřívějšího záznamu' : ''}`;
        const ls = H.wrapText(z.text || '', R, 9.5, W - 10); need(16 + ls.length * 12.5); doc.text(M, y + 10, head, {bold: true, size: 9}); y += 14; ls.forEach(t => { need(13); doc.text(M + 8, y + 9, t, {size: 9.5}); y += 12.5; }); if ((z.mista || []).length) { need(12); doc.text(M + 8, y + 9, 'Místo: ' + z.mista.join('; '), {size: 8, color: '#666666'}); y += 12; } y += 5; }
      else if (b.p != null && b.p !== '') { const sz = b.small ? 7.5 : 9.5, lh = b.small ? 10 : 12.5; H.wrapText(b.p, R, sz, W).forEach(t => { need(lh); doc.text(M, y + 9, t, {size: sz, color: b.small ? '#555555' : '#111111'}); y += lh; }); y += 4; }
    }
    void B;
    return doc.bytes(title);
  }
  const stahni = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const jmenoSouboru = (l, d) => ('Stavebni-denik-list-' + (l.cislo || 'nahled') + '-' + d + '.pdf');

  // ---------- podepsané PDF: kontrola podpisu, certifikátu a časového razítka ----------
  const hledej = (b, pat, od) => { outer: for (let i = od || 0; i <= b.length - pat.length; i++) { for (let j = 0; j < pat.length; j++) if (b[i + j] !== pat[j]) continue outer; return i; } return -1; };
  function cnZDer(der) {
    const out = [], OID = [0x06, 0x03, 0x55, 0x04, 0x03]; let i = 0;
    while ((i = hledej(der, OID, i)) >= 0) { const t = der[i + 5], len = der[i + 6]; if ([0x0c, 0x13, 0x14, 0x1e].includes(t) && len < 128) { const s = der.slice(i + 7, i + 7 + len); out.push(t === 0x1e ? String.fromCharCode(...Array.from({length: len / 2}, (_, k) => (s[2 * k] << 8) | s[2 * k + 1])) : new TextDecoder().decode(s)); } i += 5; }
    return out;
  }
  const u16 = t => '<FEFF' + [...t].map(c => { const k = c.codePointAt(0); return k > 0xffff ? '003F' : k.toString(16).padStart(4, '0'); }).join('');
  const bezKvalif = () => uzavrene().filter(l => !(l.podpisy || []).some(p => p.typ === 'kvalif'));
  async function nahrajVice(file) {
    const buf = await file.arrayBuffer(), r = await rozborPdf(buf, null);
    if (!r.podepsano) { H.toast('V PDF není elektronický podpis. Podepište ho v Adobe Readeru certifikátem a nahrajte znovu.', 9000); return; }
    const txt = new TextDecoder('latin1').decode(new Uint8Array(buf)).toLowerCase();
    const ls = uzavrene().filter(l => l.hash && txt.includes(u16(l.hash).slice(5).toLowerCase()));
    if (!ls.length) { H.toast('Toto PDF nepatří k žádnému uzavřenému listu (otisky nesedí). Stáhněte PDF znovu přes „Podepsat víc dní najednou“.', 9000); return; }
    let soubor = null;
    try { const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(file); }); soubor = await H.ulozPdf('Stavebni-denik-listy-' + ls[0].cislo + '-' + ls[ls.length - 1].cislo + '-podepsano.pdf', b64, ls[ls.length - 1].date); } catch (e) {}
    const at = new Date().toISOString(), cisla = ls.map(l => l.cislo);
    ls.forEach(l => { l.podpisy = (l.podpisy || []).concat([{typ: 'kvalif', kdo: r.cert || H.kdo(), cert: r.cert, vydavatel: r.vydavatel, razitko: r.razitko, shoda: true, sha: r.sha, soubor, nahral: H.kdo(), at, vice: cisla}]); });
    H.commit();
    H.toast(`Podpis ${r.cert || ''} uložen k listům č. ${cisla.join(', ')}${r.razitko ? ', s časovým razítkem' : ', BEZ časového razítka'}.`, 9000);
  }
  function viceDialog() {
    const ls = bezKvalif().slice(-31);
    H.confirm('Podepsat víc dní najednou', `<p class="hcap">Vyberte uzavřené dny bez kvalifikovaného podpisu. Stáhne se <b>jedno PDF</b> se všemi listy – v Adobe Readeru ho podepíšete <b>jednou</b> (jeden PIN) a nahrajete zpět tlačítkem „Nahrát podepsané PDF“. Podpis se přiřadí ke každému listu.</p><div class="dz-pv">${ls.map(l => `<label class="dz-pvr"><input type="checkbox" data-vl="${esc(l.id)}" checked><span><b>List č. ${l.cislo} · ${esc(fmt(l.date))}</b><small>${DOW[pd(l.date).getDay()]} · uzavřel ${esc(l.uzavrel || '')}</small></span></label>`).join('')}</div>`, '⬇ Stáhnout jedno PDF k podpisu', () => {
      const ids = [...document.querySelectorAll('[data-vl]')].filter(x => x.checked).map(x => x.dataset.vl);
      const vyb = ls.filter(l => ids.includes(l.id)); if (!vyb.length) { H.toast('Nic nevybráno.'); return 'keep'; }
      pdfVice(vyb).then(b => stahni(b, 'Stavebni-denik-listy-' + vyb[0].cislo + '-' + vyb[vyb.length - 1].cislo + '.pdf'));
    });
  }
  async function rozborPdf(buf, ocekavanyTitul) {
    const b = new Uint8Array(buf), txt = new TextDecoder('latin1').decode(b);
    if (!/\/ByteRange\s*\[/.test(txt) || !/\/Contents\s*</.test(txt)) return {podepsano: false};
    const m = [...txt.matchAll(/\/Contents\s*<([0-9A-Fa-f]{200,})>/g)].pop();
    const hex = m ? m[1].replace(/0+$/, '') : '', der = new Uint8Array((hex.match(/../g) || []).map(h => parseInt(h, 16)));
    const cn = [...new Set(cnZDer(der))];
    const razitko = hledej(der, [0x06, 0x0B, 0x2A, 0x86, 0x48, 0x86, 0xF7, 0x0D, 0x01, 0x09, 0x10, 0x02, 0x0E]) >= 0 || /\/SubFilter\s*\/ETSI\.RFC3161/.test(txt);
    const vydavatel = cn.find(s => /PostSignum|Signum|CA|I\.CA|eIdentity|Bank ?iD|Qualified|QCA/i.test(s)) || '';
    const cert = cn.find(s => s !== vydavatel && !/CA\b|Root|TSA|Time|Signum|Qualified|razítk/i.test(s)) || cn[0] || '';
    let shoda = null;
    if (ocekavanyTitul) { const u16 = '<FEFF' + [...ocekavanyTitul].map(c => { const k = c.codePointAt(0); return k > 0xffff ? '003F' : k.toString(16).padStart(4, '0'); }).join('') + '>'; shoda = txt.toLowerCase().includes(u16.toLowerCase()); }
    return {podepsano: true, cert, vydavatel, razitko, shoda, sha: await sha(b)};
  }
  async function nahrajPodepsane(file, l, d, uvod) {
    const buf = await file.arrayBuffer(), P = H.projekt(), u = P.denikUvod || {};
    const titul = uvod ? null : 'Stavební deník – ' + (u.nazev || P.name || '') + ' – denní list ' + (l.cislo ? 'č. ' + l.cislo : '(neuzavřený)') + ' – ' + fmt(d) + (l.hash ? ' – otisk ' + l.hash : '');
    const r = await rozborPdf(buf, titul);
    if (!r.podepsano) { H.toast('V PDF není elektronický podpis. Podepište ho v Adobe Readeru certifikátem a nahrajte znovu.', 9000); return; }
    let soubor = null;
    try { const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(file); }); soubor = await H.ulozPdf((uvod ? 'Stavebni-denik-uvodni-listy' : jmenoSouboru(l, d).replace('.pdf', '')) + '-podepsano.pdf', b64, d || iso(new Date())); } catch (e) {}
    const p = {typ: 'kvalif', kdo: r.cert || H.kdo(), cert: r.cert, vydavatel: r.vydavatel, razitko: r.razitko, shoda: r.shoda, sha: r.sha, soubor, nahral: H.kdo(), at: new Date().toISOString()};
    if (uvod) { const nu = Object.assign({}, u, {podpisy: (u.podpisy || []).concat([p])}); H.ulozProjekt('denikUvod', nu); }
    else { l.podpisy = (l.podpisy || []).concat([p]); H.commit(); }
    H.toast(`Podpis uložen: ${r.cert || 'certifikát'}${r.razitko ? ', s časovým razítkem' : ', BEZ časového razítka'}${r.shoda === false ? '. Pozor: PDF nejspíš není z tohoto listu.' : ''}${soubor ? '' : '. Soubor se nepodařilo uložit na Disk (bez připojení?).'}`, 9000);
  }

  // po změně políčka jen obnoví souhrn lidí a kontrolu (bez překreslení – klik na tlačítko se neztratí)
  function obnovKontrolu(el) {
    const l = S.den && listDne(S.den); if (!l) return;
    const k = $('.dz-kon', el); if (k) k.outerHTML = kontrolaHtml(l, zaznamyListu(S.den), H.projekt().denikUvod || {});
    const li = $('.dz-lide', el); if (li) li.innerHTML = lideSouhrn(l);
  }
  // ---------- události ----------
  function bind(el) {
    el.querySelectorAll('[data-dzt]').forEach(b => b.onclick = () => { grab(); if (b.dataset.dzt === 'zapis') { H.tab('zapis'); return; } S.tab = b.dataset.dzt; S.den = ''; H.tab(S.tab); });
    el.querySelectorAll('[data-dzd]').forEach(r => { const go = () => { S.den = r.dataset.dzd; H.prekresli(); }; r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter') go(); }; });
    const on = (id, f) => { const x = $('#' + id, el); if (x) x.onclick = f; };
    on('dz-prevz', () => prevezmi(S.den));
    bindCinnosti(el); on('dz-strojadd', vlastniStroj);
    el.querySelectorAll('[data-stroj]').forEach(b => b.onclick = () => { const ta = $('#dz-stroje', el); if (!ta) return; const n = b.dataset.stroj, rs = ta.value.split('\n').map(x => x.trim()).filter(Boolean), i = rs.findIndex(x => x.toLowerCase().startsWith(n.toLowerCase()));
      if (i >= 0) rs.splice(i, 1); else rs.push(n); ta.value = rs.join('\n'); zalozList(S.den); grab(); H.commitTise(); S.bezGrab = true; H.prekresli(); });
    on('dz-vice', viceDialog);
    const vu = $('#dz-viceup', el); if (vu) vu.onchange = () => { const f = vu.files[0]; if (f) nahrajVice(f); vu.value = ''; };
    on('dz-nepr', () => { grab(); const l = zalozList(S.den); l.nepracovni = !l.nepracovni; S.bezGrab = true; H.commit(); });
    on('dz-zpet', () => { grab(); H.commitTise(); if (S.den) { S.tyden = pondeli(S.den); S.mesic = prvniMes(S.den); } S.den = ''; H.prekresli(); });
    el.querySelectorAll('[data-dzpoh]').forEach(b => b.onclick = () => { S.pohled = b.dataset.dzpoh; try { localStorage.setItem('cx-dz-pohled', S.pohled); } catch (e) {} H.prekresli(); });
    el.querySelectorAll('[data-dzm]').forEach(b => b.onclick = () => { const n = +b.dataset.dzm, m0 = prvniMes(iso(new Date())); S.mesic = n ? addM(S.mesic || m0, n) : m0; if (S.mesic > m0) S.mesic = m0; H.prekresli(); });
    el.querySelectorAll('[data-dzw]').forEach(b => b.onclick = () => { const n = +b.dataset.dzw, dnes = iso(new Date()); S.tyden = n ? addD(S.tyden || pondeli(dnes), n) : pondeli(dnes); if (S.tyden > dnes) S.tyden = pondeli(dnes); H.prekresli(); });
    el.querySelectorAll('[data-dzpv]').forEach(b => b.onclick = () => { grab(); H.commitTise(); const n = addD(S.den, +b.dataset.dzpv); if (n <= iso(new Date())) { S.den = n; H.prekresli(); } });
    el.querySelectorAll('[data-dzo]').forEach(b => b.onclick = () => H.otevriZaznam(b.dataset.dzo));
    el.querySelectorAll('[data-dzopr]').forEach(b => b.onclick = () => H.oprava(b.dataset.dzopr));
    el.querySelectorAll('.dz-wrap textarea, .dz-wrap input:not([type=file])').forEach(x => x.addEventListener('change', () => { if (S.den && !(listDne(S.den) || {}).stav) zalozList(S.den); if (grab()) { H.commitTise(); obnovKontrolu(el); } }));
    on('dz-doch', async () => { const l = zalozList(S.den); H.toast('Načítám Docházku…'); const xs = await H.dochLide(S.den); if (!xs) { H.toast('Docházku se nepodařilo načíst (chybí připojení nebo oprávnění „Vidí docházku“). Doplňte lidi ručně.', 8000); return; } l.lide = xs.map(x => ({jmeno: x.jmeno, firma: x.firma, funkce: x.funkce || '', zdroj: 'dochazka', prichod: x.prichod || '', odchod: x.odchod || ''})).concat((l.lide || []).filter(x => x.zdroj === 'rucne')); H.commit(); H.toast(xs.length ? 'Načteno ' + xs.length + ' lidí z Docházky' : 'V Docházce ten den nikdo není.'); });
    on('dz-poc', async () => { const l = zalozList(S.den); pocChybi.delete(S.den); try { l.pocasi = await nactiPocasi(S.den); H.commit(); } catch (e) { H.toast('Počasí se nepodařilo načíst: ' + (e.message || '') + ' Napište ho ručně.', 7000); } });
    on('dz-uzavri', () => { grab(); const l = zalozList(S.den), zz = zaznamyListu(S.den), chybi = [];
      if (!(l.lide || []).length) chybi.push('jména lidí'); if (!l.pocasi) chybi.push('počasí'); if (!(l.cinnosti || []).length && !zz.length && !(l.prace || '').trim()) chybi.push('činnosti dne');
      H.confirm('Uzavřít a podepsat ' + fmt(S.den) + '?', `<p>List dostane číslo <b>${uzavrene().length + 1}</b> a zamkne se i s ${zz.length} ${zz.length === 1 ? 'záznamem' : 'záznamy'}. <b>Potom už nic nepůjde přepsat ani smazat</b> – oprava jen novým záznamem „Oprava…“.</p>${zz.some(z => (z.date || '') < S.den) ? `<p style="color:#8a5a00">Do listu se zapíšou i ${zz.filter(z => (z.date || '') < S.den).length} dřívější neuzavřené záznamy jako <b>dodatečné</b> (s jejich původním datem). Chcete-li je mít v listu jejich dne, uzavřete nejdřív starší dny.</p>` : ''}${chybi.length ? `<p style="color:var(--red)">Chybí: ${esc(chybi.join(', '))}. Můžete uzavřít i tak, ale zákon je vyžaduje.</p>` : ''}<p class="hcap">Podepisujete jako <b>${esc(H.kdo())}</b> (podpis v aplikaci). Kvalifikovaný podpis přidáte potom přes „Stáhnout PDF k podpisu“.</p>`, '🔒 Uzavřít a podepsat', () => { uzavri(S.den); });
    });
    on('dz-vyj', () => H.confirm('Podepsat / vyjádřit se k listu', `<p class="hcap">Například TDS: „Souhlasím se zakrytím výztuže stropu 3. NP.“ nebo jen podpis bez textu. Podpis se připojí k listu, list samotný se nemění.</p><textarea id="dz-vyjt" rows="4" style="width:100%"></textarea>`, 'Podepsat', () => { const l = listDne(S.den); const t = ($('#dz-vyjt') || {}).value || ''; l.podpisy = (l.podpisy || []).concat([{typ: t.trim() ? 'vyjadreni' : 'prosty', kdo: H.kdo(), role: H.roleNazev(), text: t.trim(), at: new Date().toISOString()}]); H.commit(); }));
    on('dz-pdf', async () => { grab(); const l = listDne(S.den) || {date: S.den}; stahni(await pdfListu(l, S.den), jmenoSouboru(l, S.den)); });
    on('dz-kvdl', async () => { const l = listDne(S.den); stahni(await pdfListu(l, S.den), jmenoSouboru(l, S.den)); H.confirm('Jak PDF podepsat kvalifikovaně', `<ol class="dz-ol"><li>Otevřete stažené PDF v <b>Adobe Acrobat Reader</b>.</li><li>Zasuňte <b>token</b> s certifikátem PostSignum (nebo autorizačním razítkem ČKAIT).</li><li>Vpravo <b>Všechny nástroje → Použít certifikát → Digitálně podepsat</b>, tažením označte místo podpisu.</li><li>Vyberte svůj certifikát, zadejte PIN. Časové razítko PostSignum se přidá samo, když je nastavené (Předvolby → Podpisy → Časová razítka).</li><li>Uložte a sem klikněte <b>⬆ Nahrát podepsané PDF</b>.</li></ol>`, 'Rozumím', () => {}); });
    const up = $('#dz-kvup', el); if (up) up.onchange = () => { const f = up.files[0]; if (f) nahrajPodepsane(f, listDne(S.den), S.den, false); up.value = ''; };
    const up2 = $('#du-kvup', el); if (up2) up2.onchange = () => { const f = up2.files[0]; if (f) nahrajPodepsane(f, null, '', true); up2.value = ''; };
    on('du-upravit', () => { S.uvodEd = true; H.prekresli(); });
    on('du-zrusit', () => { S.uvodEd = false; H.prekresli(); });
    on('du-ulozit', ulozUvod);
    on('du-pdf', async () => stahni(await pdfUvodu(), 'Stavebni-denik-uvodni-listy.pdf'));
    const hs = $('#dz-hash', el); if (hs) { const l = listDne(S.den); overHash(l).then(r => { hs.textContent = r.ok && r.retez ? `Otisk ${l.hash.slice(0, 16)}… ✓ list je beze změny a navazuje na předchozí` : r.ok ? '⚠ Otisk sedí, ale nenavazuje na předchozí list (chybí nebo se změnil předchozí list).' : '⚠ POZOR: obsah listu neodpovídá otisku – list byl po uzavření změněn mimo aplikaci.'; hs.style.color = r.ok && r.retez ? 'var(--green, #1e8e5a)' : 'var(--red)'; }); }
  }

  // ---------- styl ----------
  const css = `.dz-nav{margin:0 0 10px;display:inline-flex;align-self:flex-start;width:max-content;max-width:100%}.dz-wrap .dz-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;text-align:left;padding:14px 16px;margin-bottom:10px}@media(max-width:800px){.dz-wrap .dz-head{grid-template-columns:1fr}}.dz-wrap .dz-list-h{display:flex;flex-direction:row;flex-wrap:wrap;gap:12px;align-items:center;text-align:left;padding:12px 16px;margin-bottom:10px}.dz-list-h .dz-lt{flex:1;min-width:260px}.dz-list-h h3{margin:2px 0 0}.dz-lock{display:block}.dz-head h3,.dz-list-h h3{margin:0 0 4px}
  .dz-kpi{display:flex;gap:18px}.dz-kpi span{display:flex;flex-direction:column;align-items:center}.dz-kpi b{font-size:20px}.dz-kpi small{color:var(--muted,#6b7280);font-size:11px}
  .dz-list{padding:6px}.dz-row{cursor:pointer}.dz-cis{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:54px;background:#111;color:#F4D23C;border-radius:10px;padding:4px 6px;margin-right:10px}.dz-cis small{font-size:9px;color:#ddd}.dz-cis b{font-size:18px}
  .dz-st{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;background:#eef0f2;color:#333}.dz-st.uzavren{background:#e8f0fb;color:#1f4f8f}.dz-st.podepsan{background:#e3f4ea;color:#1e7a4a}.dz-st.nepr{background:#f1f1ef;color:#888}.dz-st.pozde{background:#fdeceb;color:#b3261e}
  .dz-row.pozde .dz-cis{background:#b3261e;color:#fff}.dz-warn{padding:10px 14px;margin-bottom:10px;background:#FDF6D6;border:1.5px solid #F4D23C}
  .dz-lt small{color:var(--muted,#6b7280)}.dz-ha{display:flex;gap:6px;flex-wrap:wrap}.dz-lock{padding:10px 14px;margin-bottom:10px;background:#eef4fc;border:1.5px solid #9dbbe6}
  .dz-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:12px}@media(max-width:1000px){.dz-grid{grid-template-columns:1fr}}
  .dz-sec{background:var(--card,#fff);border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:12px 14px;margin-bottom:12px}.dz-sh{display:flex;align-items:center;gap:8px;margin-bottom:8px}.dz-sh span{background:#F4D23C;color:#111;font-weight:800;font-size:11px;border-radius:6px;padding:2px 7px;white-space:nowrap}.dz-sh span:empty{display:none}.dz-sh h4{margin:0;font-size:14px}
  .dz-sec textarea,.dz-sec input:not([type=checkbox]){width:100%;box-sizing:border-box;font:inherit;padding:7px 9px;border:1px solid var(--line,#d6d9de);border-radius:9px;margin:2px 0 8px}
  .dz-l{display:block;font-size:12px;color:var(--muted,#6b7280);margin-top:4px}.dz-ro{white-space:pre-wrap;padding:6px 0 8px}.dz-small{font-size:12.5px}.dz-chybi{color:#b3261e;font-weight:600}
  .dz-act{display:flex;align-items:center;gap:10px;margin:4px 0 8px;flex-wrap:wrap}.dz-chk{display:flex;gap:6px;align-items:center;font-weight:600;margin-top:6px}
  .dz-z{border-left:3px solid #111;padding:6px 10px;margin:6px 0;background:#fafafa;border-radius:0 10px 10px 0}.dz-z.opr{border-left-color:#c98a00;background:#fffaf0}.dz-zh{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.dz-zh .sp{flex:1}.dz-zt{white-space:pre-wrap;margin-top:3px}
  .dz-ref{font-size:12px;color:#8a5a00;margin-top:3px}.dz-bad{font-size:12px;color:#b3261e;font-weight:700}
  .dz-pod{padding:7px 10px;border-radius:10px;background:#f3f4f6;margin:5px 0}.dz-pod.kvalif{background:#e3f4ea}.dz-podb{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.dz-big{width:100%;padding:12px;font-size:15px;margin:6px 0}
  .dz-kon{list-style:none;margin:0;padding:0}.dz-kon li{padding:3px 0;font-size:13px}.dz-kon li.ok{color:#1e7a4a}.dz-kon li.no{color:#b3261e}
  .dz-lide>div{margin:3px 0}.dz-f label{display:block;font-size:12px;color:var(--muted,#6b7280)}.dz-r2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dz-r3{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px}
  .dz-ol li{margin:5px 0}.dz-prev{display:flex;flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:10px}.dz-pv{display:flex;flex-direction:column;gap:6px;margin-top:8px}.dz-pvr{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid var(--line,#e5e7eb);border-radius:10px;cursor:pointer}.dz-pvr small{display:block;color:var(--muted,#6b7280);font-size:12px;margin-top:2px}.dz-pvr input{margin-top:3px}.dz-dal summary{cursor:pointer;font-size:12.5px;font-weight:600;padding:3px 0}.dz-dal[open]>.dz-skup{margin-top:6px}.dz-stroje{display:flex;flex-direction:column;gap:6px;margin:2px 0 6px}.dz-skup b{font-size:11.5px;color:var(--muted,#6b7280);display:block;margin-bottom:3px}.dz-skup b span{background:#F4D23C;color:#111;border-radius:6px;padding:0 6px;font-size:10.5px;margin-left:4px}.dz-skup>div{display:flex;flex-wrap:wrap;gap:5px}.dz-sch{font-size:12px;padding:4px 10px}.dz-skup.nav{background:#FDF6D6;border-radius:10px;padding:6px 8px}.dz-prohl{display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border:1.5px solid #e3c34a;background:#fffbea;border-radius:10px;margin:4px 0 8px;font-size:12.5px;cursor:pointer}.dz-prohl.on{border-color:#2f8a52;background:#eef8f1}.dz-prohl b{display:block;margin-bottom:2px}.dz-prohl small{display:block;color:var(--muted,#6b7280);margin-top:3px}.dz-prohl input{margin-top:3px}.dz-poc-t{font-weight:600}.dz-sm{padding:4px 10px;font-size:12px;min-height:0}.ea .dz-lk{font-size:11px;color:#1f4f8f;font-weight:700;white-space:nowrap}`;
  const css2 = `.dz-fb,.dz-souhrn{border:1.5px solid #F4D23C;border-radius:12px;padding:10px 12px;margin:4px 0 12px;background:#fffdf3}.dz-souhrn{border-color:#111;background:#fff}
  .dz-fbh{display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap}.dz-ftag{background:#111;color:#F4D23C;font-weight:800;font-size:11px;border-radius:6px;padding:2px 8px}
  .dz-hns{display:flex;flex-direction:column;gap:5px;margin:4px 0 8px}.dz-hn{display:flex;align-items:center;gap:9px;text-align:left;font:inherit;padding:7px 10px;border:1px solid var(--line,#e2ddd0);border-radius:10px;background:#fff;cursor:pointer}.dz-hn.on{border-color:#F4D23C;background:#FDF6D6}.dz-hn small{color:var(--muted,#6b7280)}.dz-hsrc{margin-left:auto;font-size:11px;white-space:nowrap}
  .dz-hck{width:18px;height:18px;flex:none;border:2px solid #999;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}.dz-hn.on .dz-hck{background:#F4D23C;border-color:#F4D23C}
  .dz-c{border:1px solid var(--line,#e5e7eb);border-radius:10px;background:#fff;margin:6px 0}.dz-c.open{border-color:#111}.dz-ch{display:flex;align-items:center;gap:6px;padding:7px 9px}.dz-ch .btn{white-space:nowrap;flex:none}
  .dz-cz{font-size:10px;font-weight:800;background:#eef0f2;border-radius:5px;padding:2px 5px;color:#555;flex:none}.dz-cm{flex:1;min-width:0;display:flex;flex-direction:column}.dz-cm small{color:var(--muted,#6b7280);font-size:12px}.dz-cm .dz-ckd{color:#1e7a4a}
  .dz-sec .dz-ch input.dz-cmn{width:105px;flex:none;margin:0}.dz-cmnr{white-space:nowrap}.dz-x{padding:4px 8px}.dz-pb{color:#b3261e;border-color:#e8b4b0}
  .dz-cd{display:grid;grid-template-columns:1fr;gap:6px;padding:4px 10px 10px;border-top:1px dashed var(--line,#e5e7eb)}
  .dz-crow{display:flex;gap:6px;align-items:center}.dz-sec .dz-crow input{margin:2px 0}.dz-crow .btn{white-space:nowrap}.dz-cmis{display:flex;gap:5px;flex-wrap:wrap;margin:2px 0 6px}.dz-cmis button{border:0;background:none;cursor:pointer;color:#b3261e}
  .dz-k{display:grid;grid-template-columns:auto minmax(0,1.4fr) 110px minmax(0,1fr) auto;gap:6px;align-items:center;padding:3px 6px;border-radius:8px;margin:2px 0}.dz-k.on{background:#FDF6D6}.dz-kc{display:flex;gap:5px;align-items:center;font-weight:700}
  .dz-sec .dz-k input:not([type=checkbox]){margin:0;padding:4px 7px}.dz-kb button{border:1px solid var(--line,#ddd);background:#fff;border-radius:6px;cursor:pointer;padding:2px 6px;margin-left:2px}.dz-kpr{color:#b3261e}.dz-ktr{padding:3px 0}
  .dz-cadd{position:relative;margin:8px 0 4px}.dz-sec .dz-cadd input{margin:0;border:1.5px dashed #c9c2ae;background:#fff}.dz-cres{position:absolute;left:0;right:0;top:100%;z-index:20;background:#fff;border:1px solid #111;border-radius:10px;box-shadow:0 8px 24px #0002;max-height:320px;overflow:auto;padding:4px}
  .dz-ri{display:flex;flex-direction:column;align-items:flex-start;width:100%;text-align:left;font:inherit;border:0;background:none;padding:6px 9px;border-radius:7px;cursor:pointer}.dz-ri:hover{background:#FDF6D6}.dz-ri small{color:var(--muted,#6b7280);font-size:11.5px}.dz-ri.vl b{color:#111}
  .dz-st-t{width:100%;border-collapse:collapse;margin:4px 0 8px}.dz-st-t td{padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top;font-size:13px}.dz-st-t td:first-child{width:30%}.dz-ts{width:90px;text-align:right}.dz-nic{color:#b3261e;font-weight:600}.dz-ok{color:#1e7a4a}
  .dz-fl{font:inherit;font-weight:700;border:0;background:none;padding:0;cursor:pointer;text-align:left;text-decoration:underline dotted}.dz-fl:disabled{text-decoration:none;cursor:default;color:inherit}
  .dz-zaf{gap:8px}.dz-zaf label{font-weight:700;font-size:13px}.dz-sec .dz-zaf select{padding:6px 8px;border-radius:9px;border:1px solid var(--line,#d6d9de);font:inherit}
  .dz-prob{margin:0 9px 8px;padding:8px 10px;border-radius:9px;background:#fdeceb;color:#8c1d17;border:1px solid #f0b8b3}.dz-prob.ok{background:#e3f4ea;color:#1e7a4a;border-color:#b5dfc5}.dz-prob small{display:block;margin-top:3px;opacity:.85}.dz-prob .btn{margin-top:5px}
  .dz-tools{display:flex;gap:4px;align-items:center;margin:2px 0}.dz-tools button{white-space:nowrap;font:inherit;font-size:12px;border:1px solid var(--line,#d6d9de);background:#fff;border-radius:7px;padding:3px 8px;cursor:pointer}.dz-pre{white-space:pre-wrap}
  .dz-profs{display:flex;flex-direction:column;gap:4px;margin:4px 0 8px}.dz-prof{border:1px solid var(--line,#e5e7eb);border-radius:9px;padding:0 9px;background:#fff}.dz-prof.nav{border-color:#F4D23C;background:#fffdf3}.dz-prof summary{cursor:pointer;font-weight:700;font-size:13px;padding:6px 0}.dz-prof summary span{font-weight:600;font-size:11px;color:#8a6d00}.dz-prof summary em{font-style:normal;background:#111;color:#F4D23C;border-radius:9px;padding:0 6px;font-size:11px}.dz-prof>div{display:flex;flex-wrap:wrap;gap:5px;padding:0 0 8px}.dz-sadd{border-style:dashed}`;
  const css3 = `.dz-pohled{display:inline-flex;margin:0 10px 10px 0;vertical-align:middle}.dz-wnav{display:inline-flex;align-items:center;gap:8px;margin:0 0 10px;vertical-align:middle}.dz-wnav b{font-size:16px;min-width:230px;text-align:center}.dz-wnav .btn{min-width:36px;font-weight:800}
  .dz-week{display:grid;grid-template-columns:repeat(7,minmax(150px,1fr));gap:10px;overflow-x:auto;padding-bottom:4px}
  .dz-wd{background:var(--panel,#fff);border:1px solid var(--line,#e2e4e0);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;min-height:420px;cursor:pointer}.dz-wd:hover{border-color:#111}
  .dz-wd.fut{cursor:default;opacity:.6}.dz-wd.fut:hover{border-color:var(--line,#e2e4e0)}.dz-wd.vik{background:var(--soft,#f7f7f5)}.dz-wd.dnes{border:2px solid #F4D23C;box-shadow:0 0 0 3px #f4d23c33}
  .dz-wh{display:flex;justify-content:space-between;align-items:flex-start;padding:10px 12px;border-bottom:1px solid var(--line,#e2e4e0)}.dz-wh small{display:block;text-transform:uppercase;letter-spacing:.05em;font-size:11px;color:var(--muted,#6b7280)}.dz-wh b{font-size:21px;line-height:1.1}
  .dz-wd.pozde .dz-wh{background:#fdeceb}.dz-wn{background:#111;color:#F4D23C;border-radius:8px;padding:2px 7px;font-weight:800;font-size:12.5px;white-space:nowrap}
  .dz-wp{padding:7px 12px;font-size:12.5px;border-bottom:1px solid var(--line,#e2e4e0);background:rgba(0,0,0,.02)}.dz-wp b{font-size:15px}
  .dz-wb{padding:8px 12px;flex:1;font-size:12.5px}.dz-wf{margin-bottom:8px}.dz-wf b{display:flex;align-items:center;gap:5px;font-size:12.5px}.dz-wf b i{width:9px;height:9px;border-radius:50%;flex:none}.dz-wf span{display:block;color:var(--muted,#5f676d);line-height:1.3;padding-left:14px;margin-top:2px}.dz-wf em{font-style:normal;opacity:.8}
  .dz-wf .dz-wpb{color:#b3261e;font-weight:700}.dz-wz{font-size:12px;font-weight:600;margin-top:4px}
  .dz-wft{display:flex;justify-content:space-between;align-items:center;gap:6px;white-space:nowrap;padding:8px 12px;border-top:1px solid var(--line,#e2e4e0);font-size:12px;color:var(--muted,#6b7280)}.dz-wleg{margin:8px 0 0}
  .dz-msum{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 12px}.dz-msum>div{background:var(--panel,#fff);border:1px solid var(--line,#e2e4e0);border-radius:12px;padding:10px 14px}.dz-msum b{display:block;font-size:22px}.dz-msum small{color:var(--muted,#6b7280);font-size:12px}.dz-msum .bad b{color:#b3261e}
  .dz-mcal{display:grid;grid-template-columns:repeat(7,minmax(105px,1fr));gap:7px;overflow-x:auto}.dz-mhd{text-align:center;font-weight:700;color:var(--muted,#6b7280);font-size:12px;text-transform:uppercase;letter-spacing:.06em}
  .dz-md{background:var(--panel,#fff);border:1px solid var(--line,#e2e4e0);border-top:6px solid #ddd;border-radius:11px;padding:6px 9px;min-height:112px;display:flex;flex-direction:column;gap:2px;cursor:pointer;font-size:12px}.dz-md:hover{border-color:#111;border-top-color:inherit}
  .dz-md.podepsan{border-top-color:#2f9a5f}.dz-md.uzavren{border-top-color:#3b6fb6}.dz-md.otevren{border-top-color:#F4D23C}.dz-md.pozde{border-top-color:#b3261e;background:#fffafa}.dz-md.nepr,.dz-md.vik{border-top-color:#ccc;background:var(--soft,#f7f7f5);color:#999}
  .dz-md.fut{cursor:default;background:transparent;border-style:dashed;border-top-style:solid;border-top-color:#e5e5e5;color:#aaa}.dz-md.mimo{opacity:.4}.dz-md.dnes{outline:3px solid #F4D23C;outline-offset:-1px}
  .dz-mh{display:flex;justify-content:space-between;align-items:center}.dz-mh b{font-size:19px}.dz-mh .dz-wn{font-size:11px;padding:1px 6px}.dz-mp{color:var(--muted,#6b7280)}.dz-mpb{color:#b3261e}
  .dz-mdots{display:flex;gap:3px;flex-wrap:wrap;margin-top:auto}.dz-mdots i{width:10px;height:10px;border-radius:50%}
  .dz-mleg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--muted,#6b7280);margin-top:10px}.dz-mleg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}.dz-mleg i.o{border-radius:50%}
  @media(max-width:900px){.dz-msum{grid-template-columns:repeat(2,1fr)}}`;
  function stylOnce() { if (document.getElementById('dz-css')) return; const s = document.createElement('style'); s.id = 'dz-css'; s.textContent = css + css2 + css3; document.head.appendChild(s); }

  window.CXDenik = {
    pripoj: h => { H = h; stylOnce(); },
    tab: () => S.tab, nastavTab: t => { S.tab = t; if (t !== 'listy') S.den = ''; },
    vykresli: el => { stylOnce(); vykresli(el); },
    zamek, navHtml: () => { stylOnce(); return navHtml(); },
    DRUHY_B2, verze: '1.0'
  };
})();
