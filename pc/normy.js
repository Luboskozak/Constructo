/* Constructo – Normy ČSN (Předání díla → ČSN): čtečka norem, hledání v textu všech norem a odkazy mezi normami.
   Normy jsou většinou naskenovaná PDF (obrázky bez textu) – text se jednou přečte (OCR Tesseract.js v prohlížeči,
   soubory /dokumentace/ocr/), uloží se v tomto prohlížeči (IndexedDB) a jako malý soubor .json na Disk Google
   (Dokumentace → Předání díla → ČSN → skrytá složka „Text norem (hledání)“), takže ostatní počítače už nic nečtou znovu.
   PDF s textovou vrstvou se nečtou přes OCR, text se vezme přímo z PDF.
   host: {normy() → [{rec, cislo, tema, nazev}], soubor(rec) → Promise<Blob>, pdfjs() → Promise<lib>, textSoubor(rec) → rec|null,
          ulozText(rec, obj) → Promise, ro(), toast(m), nahrat(), obnov()} */
(() => {
  'use strict';
  const OCR = '/dokumentace/ocr/';
  const PDFJS = '/dokumentace/pdfjs/';
  const VERZE_TEXTU = 1;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  // normalizace znak po znaku (délka se nemění → pozice v normalizovaném i původním textu sedí)
  const nc = c => { const d = c.normalize('NFD')[0]; return (d || c).toLowerCase(); };
  const nrm = s => { let o = ''; for (const c of String(s || '')) o += nc(c); return o; };
  const cmp = (a, b) => String(a).localeCompare(String(b), 'cs', {numeric: true, sensitivity: 'base'});
  let H = null;

  /* ---------- styl ---------- */
  const CSS = `
.nr-out{position:fixed;inset:0;z-index:900;background:#f3f1ec;display:flex;flex-direction:column;color:#16191c;font-family:inherit}
.nr-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#16191c;color:#fff;flex-wrap:wrap}
.nr-top h2{margin:0;font-size:17px;font-weight:800;flex:1;min-width:200px;line-height:1.2}.nr-top h2 small{display:block;font-size:12.5px;font-weight:600;color:#F4D23C}
.nr-b{font:inherit;font-size:14px;font-weight:700;border:1px solid #d9d5cc;border-radius:10px;padding:8px 13px;background:#fff;color:#16191c;cursor:pointer;white-space:nowrap}
.nr-b:hover{border-color:#16191c}.nr-b.zl{background:#F4D23C;border-color:#F4D23C}.nr-b.cer{background:#16191c;color:#fff;border-color:#16191c}
.nr-b.mini{font-size:12.5px;padding:4px 9px;font-weight:600}.nr-b[disabled]{opacity:.4;cursor:default}
.nr-top .nr-b{border-color:#444}.nr-prep{display:inline-flex;border-radius:10px;overflow:hidden;border:1px solid #444}
.nr-prep button{font:inherit;font-size:13.5px;font-weight:700;border:0;padding:8px 12px;background:#2a2e33;color:#ddd;cursor:pointer}.nr-prep button[aria-pressed=true]{background:#F4D23C;color:#16191c}
.nr-hl{display:flex;align-items:center;gap:8px;padding:9px 14px;background:#fff;border-bottom:1px solid #e3dfd6;flex-wrap:wrap}
.nr-hl input[type=search]{font:inherit;font-size:15px;border:2px solid #16191c;border-radius:10px;padding:8px 12px;min-width:280px;flex:1;max-width:520px}
.nr-mody{display:inline-flex;flex-wrap:wrap;gap:4px}.nr-mody button{font:inherit;font-size:12.5px;font-weight:700;border:1px solid #d9d5cc;border-radius:999px;padding:5px 10px;background:#fff;cursor:pointer;color:#16191c}
.nr-mody button[aria-pressed=true]{background:#16191c;color:#fff;border-color:#16191c}
.nr-poc{font-size:13.5px;color:#555;white-space:nowrap}.nr-poc b{color:#16191c}
.nr-tel{flex:1;display:grid;grid-template-columns:250px 1fr 310px;min-height:0}
.nr-l,.nr-r{overflow:auto;background:#fff;border-right:1px solid #e3dfd6;padding:10px 0}.nr-r{border-right:0;border-left:1px solid #e3dfd6;padding:10px 12px}
.nr-l h3,.nr-r h3{font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#777;margin:6px 12px 6px}.nr-r h3{margin:10px 0 6px}
.nr-ob{display:block;width:100%;text-align:left;border:0;background:none;font:inherit;font-size:13px;padding:5px 12px;cursor:pointer;color:#16191c;line-height:1.3}
.nr-ob:hover{background:#f6f3ea}.nr-ob.u2{padding-left:24px;font-size:12.5px;color:#444}.nr-ob.u3{padding-left:36px;font-size:12px;color:#666}
.nr-m{overflow:auto;padding:16px 20px 60px}
.nr-str{background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08);margin:0 auto 16px;max-width:900px;position:relative}
.nr-sh{display:flex;justify-content:space-between;align-items:center;padding:6px 14px;font-size:12px;color:#888;border-bottom:1px solid #f0ede6}
.nr-tx{padding:12px 22px 18px;font-size:15px;line-height:1.55}.nr-ln{min-height:1em;border-radius:4px;padding:0 4px;margin:0 -4px}
.nr-ln.nad{font-weight:800;margin-top:8px}.nr-ln.akt{background:#FFF4B8}
.nr-tx mark,.nr-orig mark{background:#F4D23C;color:inherit;border-radius:3px;padding:0 1px}.nr-tx mark.akt{background:#f59e0b;color:#fff}
.nr-odk{border:0;font:inherit;padding:0 3px;border-radius:4px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.nr-odk.ok{background:#E7F6EC;color:#14532d}.nr-odk.chybi{background:#FDECEA;color:#b42318}
.nr-orig{position:relative;line-height:0}.nr-orig canvas{width:100%;height:auto;display:block;border-radius:0 0 12px 12px}
.nr-box{position:absolute;background:rgba(244,210,60,.38);outline:2px solid #e0b400;border-radius:2px}.nr-box.akt{background:rgba(245,158,11,.45);outline-color:#b45309}
.nr-odkl{display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border-radius:9px;cursor:pointer;font-size:13px;line-height:1.3;border:1px solid transparent}
.nr-odkl:hover{border-color:#d9d5cc}.nr-odkl .i{flex:0 0 22px;height:22px;border-radius:6px;display:grid;place-items:center;font-weight:800;font-size:12px}
.nr-odkl.ok .i{background:#E7F6EC;color:#15803d}.nr-odkl.chybi .i{background:#FDECEA;color:#b42318}.nr-odkl small{display:block;color:#777}
.nr-msg{max-width:640px;margin:40px auto;background:#fff;border-radius:14px;padding:22px;text-align:center;font-size:15px;line-height:1.5}
.nr-bar{height:8px;background:#eee;border-radius:9px;overflow:hidden;margin-top:10px}.nr-bar i{display:block;height:100%;background:#F4D23C}
.nr-pop{position:fixed;z-index:950;background:#fff;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:14px;max-width:360px;font-size:14px;line-height:1.45}
.nr-pop .r{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.nr-vys{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #f0ede6;background:none;font:inherit;padding:8px 12px;cursor:pointer;font-size:13px;line-height:1.35;color:#16191c}
.nr-vys:hover,.nr-vys.akt{background:#FFF8D6}.nr-vys small{color:#888;font-weight:700}
/* seznam norem v záložce ČSN */
.csn-hl{margin:0 14px 10px;padding:12px;border-radius:14px;background:#fff;border:1px solid var(--line,#e3dfd6)}
.csn-hl .r1{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.csn-hl input[type=search]{font:inherit;font-size:15px;border:2px solid #16191c;border-radius:10px;padding:9px 12px;flex:1;min-width:260px}
.csn-hl .nr-mody{margin-top:8px}.csn-hl .pozn{font-size:12.5px;color:#777;margin-top:6px}
.csn-text{margin:0 14px 10px;padding:9px 12px;border-radius:10px;background:#F3F7FF;font-size:13px;color:#1e3a8a}
.csn-text .nr-bar{height:6px;margin-top:6px}
.csn-vys{margin:0 14px 12px;background:#fff;border-radius:14px;border:1px solid var(--line,#e3dfd6);overflow:hidden}
.csn-vys h4{margin:0;padding:10px 12px;font-size:14px;background:#faf8f3;border-bottom:1px solid #f0ede6}
.csn-vn{padding:8px 12px 4px;font-weight:800;font-size:13.5px}.csn-vn small{font-weight:600;color:#777}
.csn-ch{margin:0 14px 12px;border-radius:14px;border:1px solid #f5c2bd;background:#FFF8F7}
.csn-ch summary{cursor:pointer;padding:10px 12px;font-weight:800;font-size:14px;color:#b42318}
.csn-chr{display:flex;gap:10px;align-items:center;padding:7px 12px;border-top:1px solid #f9dcd8;font-size:13px}.csn-chr b{min-width:170px}.csn-chr span{flex:1;color:#555}
.csn-odk{display:inline-flex;gap:6px;margin-top:3px;flex-wrap:wrap}.csn-odk span{font-size:11.5px;font-weight:700;border-radius:999px;padding:1px 8px;background:#eef2f7;color:#334}
.csn-odk span.chybi{background:#FDECEA;color:#b42318}.csn-odk span.ok{background:#E7F6EC;color:#15803d}
@media (max-width:1100px){.nr-tel{grid-template-columns:0 1fr 280px}.nr-l{display:none}}
@media (max-width:800px){.nr-tel{grid-template-columns:1fr}.nr-r{display:none}}
`;
  function styl() { if (document.getElementById('nr-styl')) return; const s = document.createElement('style'); s.id = 'nr-styl'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- úložiště textů v prohlížeči ---------- */
  let dbP = null;
  function idb() {
    if (!dbP) dbP = new Promise((res, rej) => { const o = indexedDB.open('cx-normy', 1); o.onupgradeneeded = () => { o.result.createObjectStore('texty'); o.result.createObjectStore('rozprac'); }; o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
    return dbP;
  }
  async function idbGet(st, k) { try { const db = await idb(); return await new Promise(res => { const r = db.transaction(st).objectStore(st).get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); }); } catch (e) { return undefined; } }
  async function idbPut(st, k, v) { try { const db = await idb(); await new Promise(res => { const t = db.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
  async function idbDel(st, k) { try { const db = await idb(); await new Promise(res => { const t = db.transaction(st, 'readwrite'); t.objectStore(st).delete(k); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
  const klic = r => `${r.id}:${r.verze || 1}:${r.vel || 0}`;
  const jePdf = r => /\.pdf$/i.test(r.nazev || '') || r.mime === 'application/pdf';
  const jeObr = r => /\.(jpe?g|png|webp|gif|bmp)$/i.test(r.nazev || '');

  /* ---------- čísla norem a odkazy ---------- */
  // klíč normy: ČSN 73 0810 → „CZ:730810“, ČSN EN ISO 717-1 / EN ISO 717-1 / ISO 717-1 → „IN:717-1“
  function klicCisla(cislo) {
    const n = nrm(cislo).replace(/[–—]/g, '-').replace(/:\s*\d{4}\b.*$/, '').replace(/\s+/g, ' ').trim();
    let m = /(?:^|\s)c\s?s\s?n\s+(\d{2})\s?(\d{4})((?:\s?-\s?\d{1,3})*)/.exec(n);
    if (m && !/(?:en|iso|iec)\s/.test(n.slice(0, m.index + 4))) return 'CZ:' + m[1] + m[2] + m[3].replace(/\s/g, '');
    m = /(?:tni)\s+(\d{2})\s?(\d{4})((?:\s?-\s?\d{1,3})*)/.exec(n); if (m) return 'CZ:' + m[1] + m[2] + m[3].replace(/\s/g, '');
    m = /(?:en|iso|iec|ts|tr)\s+(\d{2,6}(?:\s?-\s?\d{1,3}){0,3})/.exec(n); if (m) return 'IN:' + m[1].replace(/\s/g, '');
    m = /^(\d{2})\s?(\d{4})((?:-\d{1,3})*)$/.exec(n); if (m) return 'CZ:' + m[1] + m[2] + m[3];
    return '';
  }
  const zakladKlice = k => k.replace(/(-\d{1,3})+$/, '');
  const RE_CZ = /(?:^|[^a-z0-9])((?:c\s?s\s?n|tni)\s+(\d{2})\s?(\d{4})((?:\s?-\s?\d{1,3}(?!\d))*)(?:\s?:\s?\d{4})?)/g;
  const RE_IN = /(?:^|[^a-z0-9/])((?:c\s?s\s?n\s+)?((?:(?:en|iso|iec|cen\/ts|cen\/tr|ts|tr)\s+){1,3})(\d{2,6}((?:\s?-\s?\d{1,3}(?!\d)){0,3}))(?:\s?\+\s?a\d{1,2})?(?:\s?:\s?\d{4})?)/g;
  // najde odkazy na normy v textu stránky; vrací [{od, do, klic, text}]
  function najdiOdkazy(P, N) {
    const out = [];
    let m; RE_CZ.lastIndex = 0;
    while ((m = RE_CZ.exec(N))) { const od = m.index + m[0].length - m[1].length; out.push({od, do: od + m[1].length, klic: 'CZ:' + m[2] + m[3] + m[4].replace(/\s/g, ''), text: P.slice(od, od + m[1].length)}); }
    RE_IN.lastIndex = 0;
    while ((m = RE_IN.exec(N))) {
      const od = m.index + m[0].length - m[1].length, txt = P.slice(od, od + m[1].length);
      const rod = txt.replace(/^(?:Č|C)\s?S\s?N\s+/i, '').split(/\s+/)[0];
      if (rod !== rod.toUpperCase()) continue;   // jen velkými písmeny (EN, ISO), ne běžná slova
      if (out.some(o => od < o.do && o.od < od + m[1].length)) continue;
      out.push({od, do: od + m[1].length, klic: 'IN:' + m[3].replace(/\s/g, ''), text: txt});
    }
    return out.sort((a, b) => a.od - b.od);
  }

  /* ---------- texty norem ---------- */
  const T = new Map();    // rec.id → {klic, strany:[{w,h,l:[[text,x,y,w,h]]}], P:[], N:[], zac:[[...]], odk:[[...]]}
  const PRUB = {bezi: false, id: '', strana: 0, stran: 0, chyba: '', prednost: '', chyb: 0, vynech: new Set()};
  function priprav(id, obj) {
    const strany = obj.strany || [], P = [], N = [], zac = [], odk = [];
    strany.forEach(s => {
      let p = '', z = [];
      (s.l || []).forEach((l, i) => {
        const t = String(l[0] || '').replace(/\s+/g, ' ').trim();
        if (i) { if (/\p{L}-$/u.test(p) && /^\p{Ll}/u.test(t)) p = p.slice(0, -1); else p += '\n'; }
        z.push(p.length); p += t;
      });
      P.push(p); const n = nrm(p); N.push(n); zac.push(z); odk.push(najdiOdkazy(p, n));
    });
    const x = {obj, strany, P, N, zac, odk};
    T.set(id, x); return x;
  }
  const radekNa = (zac, pos) => { let lo = 0, hi = zac.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (zac[m] <= pos) lo = m; else hi = m - 1; } return lo; };

  async function nactiText(n) {
    const r = n.rec, k = klic(r);
    if (T.has(r.id) && T.get(r.id).obj.klic === k) return T.get(r.id);
    let obj = await idbGet('texty', k);
    if (!obj) {
      const s = H.textSoubor(r);
      if (s) { try { obj = JSON.parse(await (await H.soubor(s)).text()); if (obj && obj.klic === k) idbPut('texty', k, obj); else obj = null; } catch (e) { obj = null; } }
    }
    return obj ? priprav(r.id, obj) : null;
  }

  let tessP = null, tessW = null;
  function tesseract() {
    if (!tessP) tessP = new Promise((res, rej) => { if (window.Tesseract) return res(window.Tesseract); const s = document.createElement('script'); s.src = OCR + 'tesseract.min.js'; s.onload = () => res(window.Tesseract); s.onerror = () => rej(new Error('Nepodařilo se načíst čtečku textu (OCR).')); document.head.appendChild(s); })
      .then(async Ts => { tessW = await Ts.createWorker('ces', 1, {workerPath: OCR + 'worker.min.js', corePath: OCR, langPath: OCR.replace(/\/$/, ''), gzip: true, workerBlobURL: false, cacheMethod: 'write'}); return tessW; });
    tessP.catch(() => { tessP = null; });
    return tessP;
  }
  // text jedné strany: z textové vrstvy PDF, jinak OCR obrázku strany
  async function textStrany(doc, n) {
    const pg = await doc.getPage(n), v1 = pg.getViewport({scale: 1});
    const tc = await pg.getTextContent();
    const znaky = tc.items.reduce((a, it) => a + String(it.str || '').trim().length, 0);
    if (znaky > 120) {
      const vp = v1, radky = [];
      tc.items.filter(it => String(it.str || '').trim()).forEach(it => {
        const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]), h = Math.abs(it.transform[3]) || 10, w = it.width || 0;
        let r = radky.find(q => Math.abs(q.y - y) < h * 0.5);
        if (!r) { r = {y, h, kusy: []}; radky.push(r); }
        r.kusy.push({x, w, s: it.str});
      });
      radky.sort((a, b) => a.y - b.y);
      const l = radky.map(r => { r.kusy.sort((a, b) => a.x - b.x); const x0 = r.kusy[0].x, x1 = Math.max(...r.kusy.map(q => q.x + q.w)); return [r.kusy.map(q => q.s).join(' ').replace(/\s+/g, ' '), Math.round(x0), Math.round(r.y - r.h), Math.round(x1 - x0), Math.round(r.h * 1.25)]; });
      pg.cleanup(); return {w: Math.round(v1.width), h: Math.round(v1.height), l, z: 'pdf'};
    }
    const k = Math.min(3, 2200 / Math.max(v1.width, v1.height)), vp = pg.getViewport({scale: k});
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await pg.render({canvas: c, canvasContext: g, viewport: vp}).promise; pg.cleanup();
    const w = await tesseract();
    const {data} = await w.recognize(c, {}, {blocks: true, text: false});
    const l = [];
    (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(ln => { const t = String(ln.text || '').replace(/\s+/g, ' ').trim(); if (t) l.push([t, ln.bbox.x0, ln.bbox.y0, ln.bbox.x1 - ln.bbox.x0, ln.bbox.y1 - ln.bbox.y0]); })));
    c.width = c.height = 0;
    return {w: Math.round(vp.width), h: Math.round(vp.height), l, z: 'ocr'};
  }
  async function prectiNormu(n) {
    const r = n.rec, k = klic(r);
    const blob = await H.soubor(r);
    const strany = [];
    let doc = null;
    if (jeObr(r)) {
      const img = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      PRUB.stran = 1; PRUB.strana = 1; ozn();
      const w = await tesseract(), {data} = await w.recognize(c, {}, {blocks: true, text: false}), l = [];
      (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(ln => { const t = String(ln.text || '').trim(); if (t) l.push([t, ln.bbox.x0, ln.bbox.y0, ln.bbox.x1 - ln.bbox.x0, ln.bbox.y1 - ln.bbox.y0]); })));
      strany.push({w: c.width, h: c.height, l, z: 'ocr'});
    } else {
      const lib = await H.pdfjs();
      doc = await lib.getDocument({data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: PDFJS + 'standard_fonts/', wasmUrl: PDFJS + 'wasm/', isEvalSupported: false}).promise;
      const roz = (await idbGet('rozprac', k)) || {strany: []};
      PRUB.stran = doc.numPages;
      try {
        for (let i = 1; i <= doc.numPages; i++) {
          PRUB.strana = i; ozn();
          if (roz.strany[i - 1]) { strany.push(roz.strany[i - 1]); continue; }
          const s = await textStrany(doc, i); strany.push(s); roz.strany[i - 1] = s;
          if (i % 3 === 0 || i === doc.numPages) await idbPut('rozprac', k, roz);
        }
      } finally { try { doc.destroy(); } catch (e) {} }
    }
    const obj = {v: VERZE_TEXTU, klic: k, id: r.id, nazev: r.nazev, kdy: new Date().toISOString(), strany};
    await idbPut('texty', k, obj); idbDel('rozprac', k);
    if (!H.ro()) H.ulozText(r, obj).catch(() => {});
    return priprav(r.id, obj);
  }
  // fronta: postupně připraví text všech norem (nejdřív ta, která je otevřená)
  let oznT = 0;
  function ozn() { clearTimeout(oznT); oznT = setTimeout(() => { H && H.obnov && H.obnov('prubeh'); if (RD) obnovStavCtecky(); }, 400); }
  async function spust() {
    if (PRUB.bezi || !H) return;
    PRUB.bezi = true;
    try {
      for (let kolo = 0; kolo < 500; kolo++) {
        const vse = H.normy().filter(n => jePdf(n.rec) || jeObr(n.rec));
        const ceka = [];
        for (const n of vse) { if (!(await nactiText(n))) ceka.push(n); }
        ozn();
        if (!ceka.length) break;
        const n = ceka.find(x => x.rec.id === PRUB.prednost) || ceka[0];
        PRUB.id = n.rec.id; PRUB.strana = 0; PRUB.stran = 0; PRUB.chyba = '';
        try { await prectiNormu(n); PRUB.chyb = 0; }
        catch (e) { PRUB.chyba = (n.tema || n.nazev) + ': ' + (e && e.message || e); PRUB.vynech.add(n.rec.id); if (++PRUB.chyb > 3) break; await new Promise(r => setTimeout(r, 15000)); if (PRUB.vynech.size >= ceka.length) break; continue; }
        PRUB.id = ''; ozn();
      }
    } finally { PRUB.bezi = false; PRUB.id = ''; ozn(); }
  }
  function stav() {
    const vse = H ? H.normy().filter(n => jePdf(n.rec) || jeObr(n.rec)) : [];
    const hot = vse.filter(n => T.has(n.rec.id) && T.get(n.rec.id).obj.klic === klic(n.rec)).length;
    const pr = PRUB.id && vse.find(n => n.rec.id === PRUB.id);
    return {celkem: vse.length, hotovo: hot, bezi: PRUB.bezi, prave: pr ? (pr.tema || pr.cislo || pr.nazev) : '', strana: PRUB.strana, stran: PRUB.stran, chyba: PRUB.chyba};
  }

  /* ---------- vlastní klíče nahraných norem ---------- */
  function klicNormy(n) {
    let k = klicCisla(n.cislo || '');
    if (k && !/-\d+$/.test(k)) {
      const c = /(?:část|cast)\s+(\d{1,2})\b/i.exec(n.nazev || n.tema || '') || /^(\d{1,2})\s*[-–]\s/.exec(n.nazev || '');
      if (c) k += '-' + c[1];
      else { const t = T.get(n.rec.id); if (t && t.odk[0]) { const o = t.odk[0].find(x => zakladKlice(x.klic) === k && x.klic !== k); if (o) k = o.klic; } }
    }
    return k;
  }
  function mapaNorem() {
    const vse = H.normy(), m = new Map();
    vse.forEach(n => { const k = klicNormy(n); if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(n); } });
    return m;
  }
  function najdiNormu(kl, mapa, krome) {
    const ok = x => x && x.filter(n => n.rec.id !== krome);
    let x = ok(mapa.get(kl)); if (x && x.length) return x[0];
    const z = zakladKlice(kl);
    if (z !== kl) { x = ok(mapa.get(z)); if (x && x.length) return x[0]; }
    for (const [k, v] of mapa) if (zakladKlice(k) === z && z === kl) { const y = ok(v); if (y.length) return y[0]; }
    return null;
  }
  const hezkeCislo = t => String(t || '').replace(/\s+/g, ' ').replace(/^C\s?S\s?N\b/i, 'ČSN').replace(/^Č\s?S\s?N\b/i, 'ČSN').replace(/\s?:\s?\d{4}$/, '').trim();
  // odkazy z normy ven: [{klic, text, cil|null, strany:[čísla]}]
  function odkazyZ(id, mapa) {
    const t = T.get(id); if (!t) return null;
    mapa = mapa || mapaNorem();
    const ja = H.normy().find(n => n.rec.id === id), mojeK = ja ? klicNormy(ja) : '';
    const by = new Map();
    t.odk.forEach((arr, si) => arr.forEach(o => {
      if (o.klic === mojeK || (mojeK && zakladKlice(o.klic) === zakladKlice(mojeK) && o.klic === zakladKlice(o.klic))) return;
      if (!by.has(o.klic)) by.set(o.klic, {klic: o.klic, text: hezkeCislo(o.text), cil: najdiNormu(o.klic, mapa, id), strany: []});
      const x = by.get(o.klic); if (!x.strany.includes(si + 1)) x.strany.push(si + 1);
      if (/^ČSN/.test(hezkeCislo(o.text)) && !/^ČSN/.test(x.text)) x.text = hezkeCislo(o.text);
    }));
    return [...by.values()].sort((a, b) => (a.cil ? 1 : 0) - (b.cil ? 1 : 0) || cmp(a.text, b.text));
  }
  function odkazyNa(id, mapa) {
    mapa = mapa || mapaNorem();
    const out = [];
    H.normy().forEach(n => { if (n.rec.id === id) return; const z = odkazyZ(n.rec.id, mapa); const o = z && z.find(x => x.cil && x.cil.rec.id === id); if (o) out.push({n, strany: o.strany}); });
    return out;
  }
  function prehled() {
    const mapa = mapaNorem(), radky = new Map(), chybi = new Map();
    H.normy().forEach(n => {
      const z = odkazyZ(n.rec.id, mapa); if (!z) return;
      radky.set(n.rec.id, {ven: z.length, chybi: z.filter(x => !x.cil).length, dovnitr: 0});
      z.filter(x => !x.cil).forEach(x => { if (!chybi.has(x.klic)) chybi.set(x.klic, {klic: x.klic, text: x.text, kdo: []}); const c = chybi.get(x.klic); c.kdo.push({n, strany: x.strany}); if (/^ČSN/.test(x.text) && !/^ČSN/.test(c.text)) c.text = x.text; });
      z.filter(x => x.cil).forEach(x => { const r = radky.get(x.cil.rec.id) || {ven: 0, chybi: 0, dovnitr: 0}; r.dovnitr++; radky.set(x.cil.rec.id, r); });
    });
    return {radky, chybi: [...chybi.values()].sort((a, b) => b.kdo.length - a.kdo.length || cmp(a.text, b.text))};
  }

  /* ---------- hledání ---------- */
  const MODY = [['vse', 'Všechna slova'], ['fraze', 'Přesné znění'], ['kterekoli', 'Kterékoli slovo'], ['clanek', 'Číslo článku'], ['norma', 'Kdo odkazuje na normu']];
  const KONC = ['ovani', 'ovat', 'ovy', 'ova', 'ove', 'ami', 'emi', 'ymi', 'ich', 'ych', 'ech', 'ach', 'eho', 'emu', 'imu', 'ymu', 'ou', 'em', 'um', 'ym', 'im', 'a', 'e', 'i', 'o', 'u', 'y'];
  const kmen = w => { if (w.length < 5 || /\d/.test(w)) return w; for (const k of KONC) if (w.endsWith(k) && w.length - k.length >= 4) return w.slice(0, -k.length); return w; };
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const slova = q => nrm(q).split(/[^a-z0-9.,]+/).map(w => w.replace(/^[.,]+|[.,]+$/g, '')).filter(Boolean);
  // vrací {re: [RegExp], vse: bool} nebo null
  function vzor(q, mod) {
    const w = slova(q); if (!w.length) return null;
    if (mod === 'fraze') return {re: [new RegExp('(?<![a-z0-9])' + w.map(reEsc).join('[^a-z0-9]{1,4}') + '(?![a-z0-9])', 'g')], vse: true};
    if (mod === 'clanek') { const c = nrm(q).replace(/[^0-9.]/g, '').replace(/\.+$/, ''); if (!c) return null; return {re: [new RegExp('(?:^|\\n)\\s*(?:cl\\.?\\s*|clanek\\s*)?' + reEsc(c) + '(?![0-9])\\.?(?=[\\s.)]|$)', 'g')], vse: true, clanek: true}; }
    const re = w.map(x => new RegExp('(?<![a-z0-9])' + reEsc(kmen(x)) + (/\d$/.test(x) ? '(?![0-9])' : '[a-z]*'), 'g'));
    return {re, vse: mod !== 'kterekoli'};
  }
  function zasahy(N, v) {
    const z = [];
    for (const re of v.re) { re.lastIndex = 0; let m, n = 0, jeden = false; while ((m = re.exec(N)) && n++ < 400) { if (!m[0].length) { re.lastIndex++; continue; } const od = m.index + (m[0].startsWith('\n') ? 1 : 0); z.push([od, m.index + m[0].length]); jeden = true; } if (v.vse && !jeden) return []; }
    return z.sort((a, b) => a[0] - b[0]);
  }
  function ukazka(P, z) {
    const [a] = z[0], od = Math.max(0, a - 70), dok = Math.min(P.length, a + 150);
    let h = '', i = od; z.filter(x => x[0] >= od && x[1] <= dok).forEach(([x, y]) => { h += esc(P.slice(i, x)) + '<mark>' + esc(P.slice(x, y)) + '</mark>'; i = y; });
    h += esc(P.slice(i, dok));
    return (od ? '…' : '') + h.replace(/\n/g, ' ') + (dok < P.length ? '…' : '');
  }
  // hledání v textu: [{n, strana, z:[[od,do]], html}]
  function hledej(q, mod, jenId) {
    const out = [];
    if (mod === 'norma') {
      const k = klicCisla(/(?:č|c)sn|en|iso|tni/i.test(q) ? q : 'ČSN ' + q); if (!k) return out;
      H.normy().forEach(n => { if (jenId && n.rec.id !== jenId) return; const t = T.get(n.rec.id); if (!t) return; t.odk.forEach((arr, si) => { const z = arr.filter(o => o.klic === k || zakladKlice(o.klic) === k || (k === zakladKlice(k) && zakladKlice(o.klic) === k)).map(o => [o.od, o.do]); if (z.length) out.push({n, strana: si + 1, z, html: ukazka(t.P[si], z)}); }); });
      return out;
    }
    const v = vzor(q, mod); if (!v) return out;
    H.normy().forEach(n => { if (jenId && n.rec.id !== jenId) return; const t = T.get(n.rec.id); if (!t) return; t.N.forEach((N, si) => { const z = zasahy(N, v); if (z.length) out.push({n, strana: si + 1, z, html: ukazka(t.P[si], z)}); }); });
    return out;
  }

  /* ---------- čtečka normy ---------- */
  let RD = null;   // {n, rezim:'text'|'orig', q, mod, vys:[], i, hist:[]}
  function otevri(id, o) {
    styl(); o = o || {};
    const n = H.normy().find(x => x.rec.id === id); if (!n) { H.toast('Norma nenalezena.'); return; }
    if (!jePdf(n.rec) && !jeObr(n.rec)) { H.otevriJinak && H.otevriJinak(n.rec); return; }
    const hist = RD ? RD.hist.concat(o.zpet === false ? [] : [{id: RD.n.rec.id, q: RD.q, mod: RD.mod}]) : [];
    if (o.zHistorie) hist.pop();
    RD = {n, rezim: RD ? RD.rezim : 'text', q: o.q != null ? o.q : RD ? RD.q : '', mod: o.mod || (RD ? RD.mod : 'vse'), vys: [], i: 0, hist: o.zHistorie ? o.hist : hist, strana: o.strana || 0};
    let el = document.querySelector('.nr-out');
    if (!el) { el = document.createElement('div'); el.className = 'nr-out'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); document.addEventListener('keydown', klav, true); }
    RD.el = el;
    PRUB.prednost = id;
    kresliCtecku();
    nactiText(n).then(t => { if (!RD || RD.n !== n) return; if (!t) { spust(); kresliCtecku(); } else { kresliCtecku(); } });
  }
  function zavri() { const el = document.querySelector('.nr-out'); if (el) el.remove(); document.removeEventListener('keydown', klav, true); RD = null; zavriPop(); H && H.obnov && H.obnov('zavreno'); }
  function klav(e) {
    if (!RD) return;
    if (e.key === 'Escape') { if (document.querySelector('.nr-pop')) { zavriPop(); } else if (RD.hist.length) zpet(); else zavri(); e.stopPropagation(); e.preventDefault(); }
    else if (e.key === 'Enter' && e.target && e.target.id === 'nr-q') { e.preventDefault(); posun(e.shiftKey ? -1 : 1); }
    else if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); const q = document.getElementById('nr-q'); q && q.focus(); q && q.select(); }
  }
  function zpet() { const h = RD.hist[RD.hist.length - 1]; if (!h) return zavri(); otevri(h.id, {q: h.q, mod: h.mod, zHistorie: true, hist: RD.hist.slice(0, -1), zpet: false}); }
  function obnovStavCtecky() {
    if (!RD) return;
    const t = T.get(RD.n.rec.id);
    if (!t || RD.el.querySelector('.nr-cek')) { const b = RD.el.querySelector('.nr-cek'); if (b && !t) b.outerHTML = cekaniHtml(); else if (t) kresliCtecku(); }
  }
  function cekaniHtml() {
    const s = stav(), moje = PRUB.id === RD.n.rec.id;
    const pct = moje && s.stran ? Math.round(s.strana / s.stran * 100) : 0;
    return `<div class="nr-msg nr-cek"><b>Připravuji text normy pro hledání…</b><br>
      ${moje ? `Čtu stranu ${s.strana} z ${s.stran || '?'}` : s.prave ? `Nejdřív dočítám normu ${esc(s.prave)} (strana ${s.strana} z ${s.stran || '?'}), pak tuto.` : 'Stahuji normu…'}<br>
      <small>Normy jsou naskenované obrázky, text se z nich čte jen jednou – pak se uloží a hledání je okamžité na všech počítačích.<br>Mezitím vidíte originál.</small>
      ${moje ? `<div class="nr-bar"><i style="width:${pct}%"></i></div>` : ''}${s.chyba ? `<p style="color:#b42318">${esc(s.chyba)}</p>` : ''}</div>`;
  }
  function kresliCtecku() {
    if (!RD) return;
    const {n, el} = RD, t = T.get(n.rec.id), mapa = mapaNorem();
    const ven = t ? odkazyZ(n.rec.id, mapa) : null, dov = t ? odkazyNa(n.rec.id, mapa) : [];
    const rezim = t ? RD.rezim : 'orig';
    RD.mapa = mapa;
    el.innerHTML = `<div class="nr-top">
        <button class="nr-b" id="nr-zpet">‹ ${RD.hist.length ? 'Zpět na předchozí normu' : 'Zpět'}</button>
        <h2>${esc(n.tema || n.nazev)}<small>${esc(n.cislo || '')}</small></h2>
        <div class="nr-prep" role="group" aria-label="Zobrazení"><button data-rez="text" aria-pressed="${rezim === 'text'}"${t ? '' : ' disabled'}>Text</button><button data-rez="orig" aria-pressed="${rezim === 'orig'}">Originál</button></div>
        <button class="nr-b zl" id="nr-zavri">Zavřít</button></div>
      <div class="nr-hl"><input type="search" id="nr-q" placeholder="Hledat v této normě (Enter = další)" value="${esc(RD.q)}" aria-label="Hledat v normě"${t ? '' : ' disabled'}>
        <div class="nr-mody" role="group" aria-label="Druh hledání">${MODY.map(([k, l]) => `<button data-mod="${k}" aria-pressed="${RD.mod === k}">${l}</button>`).join('')}</div>
        <span class="nr-poc" id="nr-poc"></span><button class="nr-b mini" id="nr-pred" title="Předchozí (Shift+Enter)">▲</button><button class="nr-b mini" id="nr-dal" title="Další (Enter)">▼</button>
        <button class="nr-b mini" id="nr-vsude" title="Stejné hledání ve všech normách">Hledat ve všech normách</button></div>
      <div class="nr-tel"><nav class="nr-l" id="nr-l"></nav><main class="nr-m" id="nr-m"></main><aside class="nr-r" id="nr-r"></aside></div>`;
    el.querySelector('#nr-zavri').onclick = zavri;
    el.querySelector('#nr-zpet').onclick = () => RD.hist.length ? zpet() : zavri();
    el.querySelectorAll('[data-rez]').forEach(b => b.onclick = () => { RD.rezim = b.dataset.rez; kresliCtecku(); });
    el.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => { RD.mod = b.dataset.mod; el.querySelectorAll('[data-mod]').forEach(x => x.setAttribute('aria-pressed', x === b)); hledejVNorme(true); });
    const qi = el.querySelector('#nr-q'); let qt = 0; qi.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { RD.q = qi.value; hledejVNorme(true); }, 220); };
    el.querySelector('#nr-pred').onclick = () => posun(-1); el.querySelector('#nr-dal').onclick = () => posun(1);
    el.querySelector('#nr-vsude').onclick = () => { const q = RD.q, m = RD.mod; zavri(); H.hledatVsude && H.hledatVsude(q, m); };
    // pravý panel: odkazy
    const r = el.querySelector('#nr-r');
    if (!t) r.innerHTML = '<h3>Odkazy na jiné normy</h3><p style="font-size:13px;color:#777">Ukážu, až bude text normy připravený.</p>';
    else {
      const chyb = ven.filter(x => !x.cil).length;
      r.innerHTML = `<h3>Tato norma odkazuje na (${ven.length})</h3>${chyb ? `<p style="font-size:12.5px;color:#b42318;margin:0 0 6px">⚠ ${chyb} ${chyb === 1 ? 'norma není nahraná' : chyb < 5 ? 'normy nejsou nahrané' : 'norem není nahraných'}</p>` : ''}
        ${ven.length ? ven.map(x => `<div class="nr-odkl ${x.cil ? 'ok' : 'chybi'}" data-k="${esc(x.klic)}" data-t="${esc(x.text)}" role="button" tabindex="0"><span class="i">${x.cil ? '✓' : '!'}</span><div><b>${esc(x.text)}</b>${x.cil ? `<small>${esc(x.cil.tema || x.cil.nazev)}</small>` : '<small>není nahraná v Constructu</small>'}<small>str. ${x.strany.join(', ')}</small></div></div>`).join('') : '<p style="font-size:13px;color:#777">Žádné odkazy nenalezeny.</p>'}
        <h3>Na tuto normu odkazují (${dov.length})</h3>${dov.length ? dov.map(d => `<div class="nr-odkl ok" data-otv="${esc(d.n.rec.id)}" data-q="${esc(n.cislo || '')}" role="button" tabindex="0"><span class="i">←</span><div><b>${esc(d.n.cislo || '')}</b><small>${esc(d.n.tema || d.n.nazev)}</small><small>str. ${d.strany.join(', ')}</small></div></div>`).join('') : '<p style="font-size:13px;color:#777">Žádná z nahraných norem.</p>'}`;
      r.querySelectorAll('[data-k]').forEach(b => b.onclick = ev => { const x = ven.find(y => y.klic === b.dataset.k); if (x.cil) otevri(x.cil.rec.id, {q: '', mod: 'vse'}); else { RD.q = x.text; RD.mod = 'norma'; el.querySelector('#nr-q').value = x.text; el.querySelectorAll('[data-mod]').forEach(y => y.setAttribute('aria-pressed', y.dataset.mod === 'norma')); hledejVNorme(true); popChybi(x, ev.currentTarget); } });
      r.querySelectorAll('[data-otv]').forEach(b => b.onclick = () => otevri(b.dataset.otv, {q: b.dataset.q, mod: 'norma'}));
    }
    // levý panel: obsah (nadpisy článků)
    const l = el.querySelector('#nr-l');
    if (t) {
      const ob = [];
      t.strany.forEach((s, si) => s.l.forEach((ln, li) => { const m = nadpisTxt(ln[0]); if (m) ob.push({si, li, c: m[1], t: m[2], u: Math.min(3, m[1].split('.').length)}); }));
      l.innerHTML = `<h3>Obsah</h3>${ob.length ? ob.slice(0, 400).map(o => `<button class="nr-ob u${o.u}" data-s="${o.si}" data-l="${o.li}">${esc(o.c)} ${esc(o.t)}</button>`).join('') : '<p style="font-size:12.5px;color:#777;padding:0 12px">Nadpisy článků nenalezeny.</p>'}<h3>Strany</h3><div style="padding:0 12px;display:flex;flex-wrap:wrap;gap:4px">${t.strany.map((_, i) => `<button class="nr-b mini" data-s="${i}">${i + 1}</button>`).join('')}</div>`;
      l.querySelectorAll('[data-s]').forEach(b => b.onclick = () => skocNa(+b.dataset.s, b.dataset.l != null ? +b.dataset.l : -1));
    } else l.innerHTML = '';
    kresliStrany(rezim);
    if (t) hledejVNorme(false);
    if (RD.strana) { const s = RD.strana; RD.strana = 0; setTimeout(() => skocNa(s - 1, -1), 50); }
  }
  function kresliStrany(rezim) {
    const m = RD.el.querySelector('#nr-m'), t = T.get(RD.n.rec.id);
    if (rezim === 'text' && t) {
      const mapa = RD.mapa;
      m.innerHTML = t.strany.map((s, si) => `<section class="nr-str" data-str="${si}"><div class="nr-sh"><span>Strana ${si + 1} z ${t.strany.length}</span><button class="nr-b mini" data-orig="${si}">Originál strany</button></div><div class="nr-tx">${textStranyHtml(t, si, mapa)}</div></section>`).join('');
      m.querySelectorAll('[data-orig]').forEach(b => b.onclick = () => { RD.rezim = 'orig'; kresliCtecku(); setTimeout(() => skocNa(+b.dataset.orig, -1), 60); });
      m.querySelectorAll('.nr-odk').forEach(b => b.onclick = ev => {
        const x = {klic: b.dataset.k, text: b.textContent.replace(/^⚠\s*/, ''), cil: najdiNormu(b.dataset.k, mapa, RD.n.rec.id)};
        if (x.cil) otevri(x.cil.rec.id, {q: '', mod: 'vse'}); else popChybi(x, ev.currentTarget);
      });
    } else {
      const pocet = t ? t.strany.length : 0;
      m.innerHTML = (t ? '' : cekaniHtml()) + `<div id="nr-orig-str"></div>`;
      origStrany(m.querySelector('#nr-orig-str'), pocet);
    }
  }
  function textStranyHtml(t, si, mapa, zz) {
    const P = t.P[si], odk = t.odk[si], z = (zz || []).slice(), zac = t.zac[si];
    // značky: zásahy hledání + odkazy na normy
    const body = [];
    odk.forEach(o => body.push({od: o.od, do: o.do, typ: 'odk', o}));
    z.forEach(([a, b], i) => body.push({od: a, do: b, typ: 'mark', i}));
    body.sort((a, b) => a.od - b.od || (a.typ === 'odk' ? -1 : 1));
    let h = '', i = 0;
    const radky = new Set(zac);
    const usek = (a, b) => { let s = ''; for (let k = a; k < b; k++) { if (radky.has(k) && k) s += '</div><div class="nr-ln' + (nadpis(P, k) ? ' nad' : '') + '" data-l="' + radekNa(zac, k) + '">'; const c = P[k]; s += c === '\n' ? '' : esc(c); } return s; };
    for (const b of body) {
      if (b.od < i) continue;
      h += usek(i, b.od);
      if (radky.has(b.od) && b.od) h += '</div><div class="nr-ln' + (nadpis(P, b.od) ? ' nad' : '') + '" data-l="' + radekNa(zac, b.od) + '">';
      const zi = b.typ === 'odk' ? z.findIndex(([x, y]) => x < b.do && b.od < y) : -1, m0 = zi >= 0 ? `<mark data-z="${si}-${zi}">` : '', m1 = zi >= 0 ? '</mark>' : '';
      if (b.typ === 'odk' && jeVlastni(b.o.klic)) { h += `${m0}<b>${esc(P.slice(b.od, b.do).replace(/\n/g, ' '))}</b>${m1}`; i = b.do; continue; }
      if (b.typ === 'odk') { const cil = najdiNormu(b.o.klic, mapa, RD.n.rec.id); h += m0 + `<button class="nr-odk ${cil ? 'ok' : 'chybi'}" data-k="${esc(b.o.klic)}" title="${cil ? 'Otevřít: ' + esc(cil.tema || cil.nazev) : 'Tato norma není nahraná v Constructu'}">${cil ? '' : '⚠ '}${esc(P.slice(b.od, b.do).replace(/\n/g, ' '))}</button>` + m1; }
      else h += `<mark data-z="${si}-${b.i}">${esc(P.slice(b.od, b.do).replace(/\n/g, ' '))}</mark>`;
      i = b.do;
    }
    h += usek(i, P.length);
    return `<div class="nr-ln${nadpis(P, 0) ? ' nad' : ''}" data-l="0">${h}</div>`;
  }
  const jeVlastni = kl => { const k = klicNormy(RD.n); return !!k && (kl === k || (zakladKlice(kl) === zakladKlice(k) && kl === zakladKlice(kl))); };
  const nadpisTxt = t => { const m = /^\s*(\d{1,2}(?:\.\d{1,2}){0,3})\.?\s+(\p{Lu}.{2,80})$/u.exec(t); if (!m) return null; const sl = m[2].trim().split(/\s+/); return sl.length <= 7 && !/[-.,;:]$/.test(m[2].trim()) && !/\d{3,}/.test(m[2]) ? m : null; };
  const nadpis = (P, k) => { const e = P.indexOf('\n', k); return !!nadpisTxt(P.slice(k, e < 0 ? P.length : e)); };
  // originál: strany jako obrázky (kreslí se, až když jsou vidět)
  let origDoc = null, origDocId = '';
  async function origStrany(box, pocetZnamy) {
    const n = RD.n;
    try {
      if (origDocId !== n.rec.id || !origDoc) {
        if (origDoc) { try { origDoc.destroy(); } catch (e) {} origDoc = null; }
        box.innerHTML = '<div class="nr-msg">Načítám originál…</div>';
        const blob = await H.soubor(n.rec);
        if (jeObr(n.rec)) { origDoc = {obr: URL.createObjectURL(blob), numPages: 1}; }
        else { const lib = await H.pdfjs(); origDoc = await lib.getDocument({data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: PDFJS + 'standard_fonts/', wasmUrl: PDFJS + 'wasm/', isEvalSupported: false}).promise; }
        origDocId = n.rec.id;
      }
      if (!RD || RD.n !== n) return;
      const doc = origDoc, N = doc.numPages || pocetZnamy;
      box.innerHTML = Array.from({length: N}, (_, i) => `<section class="nr-str" data-str="${i}"><div class="nr-sh"><span>Strana ${i + 1} z ${N}</span>${T.get(n.rec.id) ? `<button class="nr-b mini" data-txt="${i}">Text strany</button>` : ''}</div><div class="nr-orig" data-p="${i}" style="aspect-ratio:1/1.414"></div></section>`).join('');
      box.querySelectorAll('[data-txt]').forEach(b => b.onclick = () => { RD.rezim = 'text'; kresliCtecku(); setTimeout(() => skocNa(+b.dataset.txt, -1), 60); });
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !e.target.dataset.hot) { e.target.dataset.hot = 1; kresliOrig(e.target, +e.target.dataset.p); } }), {root: RD.el.querySelector('#nr-m'), rootMargin: '600px'});
      box.querySelectorAll('.nr-orig').forEach(x => io.observe(x));
    } catch (e) { box.innerHTML = `<div class="nr-msg">Originál se nepodařilo otevřít: ${esc(e.message || e)}</div>`; }
  }
  async function kresliOrig(div, i) {
    const doc = origDoc; if (!doc) return;
    if (doc.obr) { div.style.aspectRatio = ''; div.innerHTML = `<img src="${doc.obr}" style="width:100%;display:block" alt="">`; boxy(div, i); return; }
    const pg = await doc.getPage(i + 1), v1 = pg.getViewport({scale: 1}), k = Math.min(2.5, 1800 / v1.width), vp = pg.getViewport({scale: k});
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await pg.render({canvas: c, canvasContext: g, viewport: vp}).promise;
    div.style.aspectRatio = `${c.width}/${c.height}`; div.innerHTML = ''; div.appendChild(c); boxy(div, i);
  }
  function boxy(div, si) {
    div.querySelectorAll('.nr-box').forEach(x => x.remove());
    const t = T.get(RD.n.rec.id); if (!t || !RD.vys.length) return;
    const s = t.strany[si];
    RD.vys.forEach((v, vi) => { if (v.si !== si) return; const ln = s.l[v.l]; if (!ln) return; const b = document.createElement('div'); b.className = 'nr-box' + (vi === RD.i ? ' akt' : ''); b.style.cssText = `left:${ln[1] / s.w * 100}%;top:${ln[2] / s.h * 100}%;width:${ln[3] / s.w * 100}%;height:${ln[4] / s.h * 100}%`; div.appendChild(b); });
  }
  function hledejVNorme(skoc) {
    if (!RD) return;
    const t = T.get(RD.n.rec.id), poc = RD.el.querySelector('#nr-poc');
    RD.vys = [];
    if (t && RD.q.trim()) {
      hledej(RD.q, RD.mod, RD.n.rec.id).forEach(h => h.z.forEach(z => RD.vys.push({si: h.strana - 1, z, l: radekNa(t.zac[h.strana - 1], z[0])})));
    }
    if (RD.i >= RD.vys.length || skoc) RD.i = 0;
    if (poc) poc.innerHTML = !RD.q.trim() ? '' : RD.vys.length ? `<b>${RD.i + 1}</b> z ${RD.vys.length}` : 'nenalezeno';
    // překreslit zvýraznění
    if (RD.rezim === 'text' && t) {
      const byS = new Map(); RD.vys.forEach(v => { if (!byS.has(v.si)) byS.set(v.si, []); byS.get(v.si).push(v.z); });
      RD.el.querySelectorAll('.nr-str').forEach(sec => { const si = +sec.dataset.str, tx = sec.querySelector('.nr-tx'); const nove = textStranyHtml(t, si, RD.mapa, byS.get(si)); if (tx.dataset.h !== String(nove.length) + (byS.get(si) || []).length) { tx.innerHTML = nove; tx.dataset.h = String(nove.length) + (byS.get(si) || []).length; } });
      RD.el.querySelectorAll('.nr-tx .nr-odk').forEach(b => b.onclick = ev => { const x = {klic: b.dataset.k, text: b.textContent.replace(/^⚠\s*/, ''), cil: najdiNormu(b.dataset.k, RD.mapa, RD.n.rec.id)}; if (x.cil) otevri(x.cil.rec.id, {q: '', mod: 'vse'}); else popChybi(x, ev.currentTarget); });
    } else RD.el.querySelectorAll('.nr-orig[data-hot]').forEach(d => boxy(d, +d.dataset.p));
    if (RD.vys.length && skoc) ukazZasah();
  }
  function posun(k) { if (!RD || !RD.vys.length) return; RD.i = (RD.i + k + RD.vys.length) % RD.vys.length; const poc = RD.el.querySelector('#nr-poc'); if (poc) poc.innerHTML = `<b>${RD.i + 1}</b> z ${RD.vys.length}`; ukazZasah(); }
  function ukazZasah() {
    const v = RD.vys[RD.i]; if (!v) return;
    RD.el.querySelectorAll('mark.akt').forEach(x => x.classList.remove('akt'));
    if (RD.rezim === 'text' && T.get(RD.n.rec.id)) {
      const t = T.get(RD.n.rec.id), sec = RD.el.querySelector(`.nr-str[data-str="${v.si}"]`); if (!sec) return;
      const idx = RD.vys.filter(x => x.si === v.si).indexOf(v);
      let mk = null; for (let k = idx; k >= 0 && !mk; k--) mk = sec.querySelector(`mark[data-z="${v.si}-${k}"]`);
      if (mk) { mk.classList.add('akt'); mk.scrollIntoView({block: 'center'}); } else sec.scrollIntoView({block: 'start'});
      void t;
    } else {
      const sec = RD.el.querySelector(`.nr-str[data-str="${v.si}"]`); if (!sec) return;
      const d = sec.querySelector('.nr-orig'); if (d && !d.dataset.hot) { d.dataset.hot = 1; kresliOrig(d, v.si).then(() => ukazBox(sec, v)); } else { d && boxy(d, v.si); ukazBox(sec, v); }
    }
  }
  function ukazBox(sec, v) { const t = T.get(RD.n.rec.id), s = t.strany[v.si], ln = s.l[v.l], m = RD.el.querySelector('#nr-m'); if (!ln) { sec.scrollIntoView(); return; } const d = sec.querySelector('.nr-orig'); m.scrollTop = sec.offsetTop + d.offsetTop + d.clientHeight * ln[2] / s.h - m.clientHeight / 2; }
  function skocNa(si, li) {
    const sec = RD.el.querySelector(`.nr-str[data-str="${si}"]`); if (!sec) return;
    if (li >= 0 && RD.rezim === 'text') { const ln = sec.querySelector(`.nr-ln[data-l="${li}"]`); if (ln) { RD.el.querySelectorAll('.nr-ln.akt').forEach(x => x.classList.remove('akt')); ln.classList.add('akt'); ln.scrollIntoView({block: 'start'}); return; } }
    sec.scrollIntoView({block: 'start'});
  }
  function zavriPop() { document.querySelectorAll('.nr-pop').forEach(x => x.remove()); document.removeEventListener('mousedown', popVen, true); }
  function popVen(e) { if (!e.target.closest('.nr-pop')) zavriPop(); }
  function popChybi(x, kotva) {
    zavriPop();
    const p = document.createElement('div'); p.className = 'nr-pop'; p.setAttribute('role', 'dialog');
    const kdo = odkazujiciNa(x.klic);
    p.innerHTML = `<b style="color:#b42318">⚠ ${esc(x.text)} není nahraná</b><br>Tato norma v Constructu chybí, proto ji nejde otevřít.${kdo.length > 1 ? `<br><small>Odkazuje na ni i: ${kdo.filter(n => !RD || n.rec.id !== RD.n.rec.id).map(n => esc(n.cislo || n.tema)).join(', ')}</small>` : ''}
      <div class="r">${H.ro() ? '' : '<button class="nr-b zl" data-a="nahrat">⬆ Nahrát tuto normu</button>'}<button class="nr-b" data-a="kopie">Zkopírovat číslo</button><button class="nr-b" data-a="vsude">Kde všude se na ni odkazuje</button></div>`;
    document.body.appendChild(p);
    const r = kotva.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(innerWidth - 370, r.left)) + 'px'; p.style.top = (r.bottom + 6 + p.offsetHeight > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px';
    p.querySelector('[data-a=kopie]').onclick = () => { try { navigator.clipboard.writeText(x.text); H.toast('Zkopírováno: ' + x.text); } catch (e) {} zavriPop(); };
    p.querySelector('[data-a=vsude]').onclick = () => { zavriPop(); zavri(); H.hledatVsude && H.hledatVsude(x.text, 'norma'); };
    const nb = p.querySelector('[data-a=nahrat]'); if (nb) nb.onclick = () => { zavriPop(); H.nahrat && H.nahrat(); };
    setTimeout(() => document.addEventListener('mousedown', popVen, true), 0);
  }
  function odkazujiciNa(kl) { const mapa = mapaNorem(); return H.normy().filter(n => { const z = odkazyZ(n.rec.id, mapa); return z && z.some(o => o.klic === kl); }); }

  window.CXNormy = {
    pripoj(host) { H = host; styl(); },
    spust, stav, hledej, prehled, otevri, zavri, klicCisla, odkazyZ,
    MODY,
    jeText: id => T.has(id),
    get otevreno() { return !!RD; },
    popChybi: (x, kotva) => popChybi(x, kotva),
  };
})();
