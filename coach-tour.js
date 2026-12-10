/* coach-tour.js — "?" tutorial: dims the page, spotlights one element, draws a line to a speech bubble.
   CoachTour.start({ steps:[{sel, title, text, before, place}], accent:'#ff6b35', manualUrl, manualLabel })
   - sel: CSS selector or function returning an element (missing/hidden -> centered bubble)
   - before: function run before the step (switch tab, open panel...); may return a Promise
   - place: 'top' | 'bottom' (optional hint)
   Shared by members-page.html (member/admin) and the facility board. No dependencies. */
(function () {
  if (window.CoachTour) return;
  var CSS = '' +
    '.ct-root{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:inherit}' +
    '.ct-block{position:fixed;inset:0;pointer-events:auto;background:transparent}' +
    '.ct-spot{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(12,12,22,.74);transition:all .45s cubic-bezier(.2,.9,.25,1);pointer-events:none}' +
    '.ct-spot.ct-none{box-shadow:0 0 0 9999px rgba(12,12,22,.78);width:0!important;height:0!important}' +
    '.ct-ring{position:fixed;border-radius:16px;border:2.5px solid var(--ct-ac);pointer-events:none;transition:all .45s cubic-bezier(.2,.9,.25,1);animation:ct-pulse 1.6s ease-out infinite}' +
    '@keyframes ct-pulse{0%{box-shadow:0 0 0 0 var(--ct-ac2)}100%{box-shadow:0 0 0 14px transparent}}' +
    '.ct-svg{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}' +
    '.ct-svg path{fill:none;stroke:var(--ct-ac);stroke-width:2.5;stroke-linecap:round;stroke-dasharray:6 7;filter:drop-shadow(0 0 4px var(--ct-ac2))}' +
    '.ct-svg circle{fill:var(--ct-ac)}' +
    '.ct-bub{position:fixed;width:min(340px,calc(100vw - 24px));background:#fff;color:#1d1d26;border-radius:18px;padding:16px 16px 12px;' +
      'box-shadow:0 18px 50px rgba(0,0,0,.35);pointer-events:auto;opacity:0;transform:translateY(8px) scale(.98);transition:opacity .3s,transform .3s,left .45s cubic-bezier(.2,.9,.25,1),top .45s cubic-bezier(.2,.9,.25,1)}' +
    '.ct-bub.ct-in{opacity:1;transform:none}' +
    '.ct-bub:before{content:"";position:absolute;left:0;top:0;right:0;height:5px;border-radius:18px 18px 0 0;background:linear-gradient(90deg,var(--ct-ac),var(--ct-ac3))}' +
    '.ct-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}' +
    '.ct-no{font-size:11px;font-weight:800;color:#fff;background:var(--ct-ac);border-radius:999px;padding:2px 9px;letter-spacing:.04em}' +
    '.ct-dots{display:flex;gap:4px;margin-left:auto}.ct-dots i{width:6px;height:6px;border-radius:50%;background:#dcdce4}.ct-dots i.on{background:var(--ct-ac);width:14px;border-radius:3px}' +
    '.ct-x{border:0;background:#f1f1f5;color:#666;width:26px;height:26px;border-radius:50%;font-size:15px;line-height:26px;cursor:pointer;padding:0;margin-left:6px}' +
    '.ct-t{font-size:16px;font-weight:800;margin:2px 0 6px;line-height:1.4}' +
    '.ct-b{font-size:14px;line-height:1.7;color:#3a3a46}.ct-b b{color:#111}' +
    '.ct-nav{display:flex;align-items:center;gap:8px;margin-top:12px}' +
    '.ct-nav button{border:0;border-radius:10px;padding:9px 14px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.ct-prev{background:#f1f1f5;color:#444}.ct-next{background:var(--ct-ac);color:#fff;margin-left:auto;box-shadow:0 4px 12px var(--ct-ac2)}' +
    '.ct-man{display:block;text-align:center;margin-top:10px;font-size:12px;color:#777;text-decoration:underline;cursor:pointer;background:none;border:0;width:100%;font-family:inherit}';

  function hexA(hex, a) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function find(sel) {
    var e = typeof sel === 'function' ? sel() : (sel ? document.querySelector(sel) : null);
    if (!e) return null;
    var r = e.getBoundingClientRect();
    return (r.width || r.height) ? e : null;
  }

  var cur = null;
  function start(opt) {
    if (cur) cur.close();
    if (!document.getElementById('ct-style')) { var s = el('style'); s.id = 'ct-style'; s.textContent = CSS; document.head.appendChild(s); }
    var ac = opt.accent || '#ff6b35';
    var root = el('div', 'ct-root');
    root.style.setProperty('--ct-ac', ac); root.style.setProperty('--ct-ac2', hexA(ac, .45)); root.style.setProperty('--ct-ac3', opt.accent2 || ac);
    var block = el('div', 'ct-block'), spot = el('div', 'ct-spot'), ring = el('div', 'ct-ring');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'ct-svg');
    var path = document.createElementNS(svg.namespaceURI, 'path'), dot = document.createElementNS(svg.namespaceURI, 'circle');
    dot.setAttribute('r', '5'); svg.appendChild(path); svg.appendChild(dot);
    var bub = el('div', 'ct-bub');
    root.appendChild(block); root.appendChild(spot); root.appendChild(ring); root.appendChild(svg); root.appendChild(bub);
    document.body.appendChild(root);
    var steps = opt.steps, i = 0, target = null, busy = false;
    window.__coachTourOpen = true;

    function layout() {
      var vw = window.innerWidth, vh = window.innerHeight, pad = 8;
      var bw = bub.offsetWidth, bh = bub.offsetHeight;
      if (!target) {
        spot.className = 'ct-spot ct-none'; spot.style.left = vw / 2 + 'px'; spot.style.top = vh / 2 + 'px';
        ring.style.display = 'none'; svg.style.display = 'none';
        bub.style.left = (vw - bw) / 2 + 'px'; bub.style.top = Math.max(12, (vh - bh) / 2) + 'px';
        return;
      }
      var r = target.getBoundingClientRect();
      var x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
      var w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
      spot.className = 'ct-spot';
      spot.style.left = x + 'px'; spot.style.top = y + 'px'; spot.style.width = w + 'px'; spot.style.height = h + 'px';
      ring.style.display = ''; ring.style.left = x - 3 + 'px'; ring.style.top = y - 3 + 'px'; ring.style.width = w + 6 - 5 + 'px'; ring.style.height = h + 6 - 5 + 'px';
      // bubble: below or above the spot with a gap for the line; else the side with more room
      var gap = 46, below = vh - (y + h), above = y, st = steps[i], bx, by;
      var wantTop = st.place === 'top' ? true : st.place === 'bottom' ? false : above > below;
      if (!wantTop && below >= bh + gap) by = y + h + gap;
      else if (wantTop && above >= bh + gap) by = y - gap - bh;
      else if (below >= bh + gap) by = y + h + gap;
      else if (above >= bh + gap) by = y - gap - bh;
      else by = below > above ? vh - bh - 12 : 12;                  // big target: overlap at the far edge
      bx = Math.min(Math.max(12, x + w / 2 - bw / 2 + (vw > 700 ? 40 : 0)), vw - bw - 12);
      by = Math.min(Math.max(12, by), vh - bh - 12);
      bub.style.left = bx + 'px'; bub.style.top = by + 'px';
      // curved line from bubble edge to spot edge
      var bTop = by > y + h / 2;                                     // bubble lies below the target
      var sx = bx + Math.min(bw - 30, Math.max(30, x + w / 2 - bx)), sy = bTop ? by : by + bh;
      var tx = Math.min(Math.max(x + 14, sx + (x + w / 2 - sx) * .6), x + w - 14), ty = bTop ? y + h : y;
      if (Math.abs(sy - ty) < 14) { svg.style.display = 'none'; return; }
      svg.style.display = '';
      var mx = (sx + tx) / 2 + (tx > sx ? -30 : 30), my = (sy + ty) / 2;
      path.setAttribute('d', 'M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + tx + ',' + ty);
      dot.setAttribute('cx', tx); dot.setAttribute('cy', ty);
    }

    function render() {
      var st = steps[i], n = steps.length;
      var dots = ''; for (var k = 0; k < n; k++) dots += '<i class="' + (k === i ? 'on' : '') + '"></i>';
      bub.innerHTML = '<div class="ct-top"><span class="ct-no">' + (i + 1) + ' / ' + n + '</span>' + (n <= 14 ? '<span class="ct-dots">' + dots + '</span>' : '<span class="ct-dots"></span>') +
        '<button class="ct-x" data-ct="x" title="とじる">×</button></div>' +
        '<div class="ct-t">' + st.title + '</div><div class="ct-b">' + st.text + '</div>' +
        '<div class="ct-nav">' + (i > 0 ? '<button class="ct-prev" data-ct="p">‹ もどる</button>' : '') +
        '<button class="ct-next" data-ct="n">' + (i === n - 1 ? 'おわり ✓' : 'つぎへ ›') + '</button></div>' +
        (opt.manualUrl ? '<button class="ct-man" data-ct="m">' + (opt.manualLabel || 'くわしいマニュアルを開く') + '</button>' : '');
    }

    function go(k) {
      if (busy || k < 0 || k >= steps.length) return;
      busy = true; i = k; bub.classList.remove('ct-in');
      Promise.resolve(steps[i].before ? steps[i].before() : null).catch(function () {}).then(function () {
        return new Promise(function (res) { setTimeout(res, steps[i].before ? 120 : 0); });
      }).then(function () {
        target = find(steps[i].sel);
        if (target) {
          var r = target.getBoundingClientRect();
          if (r.top < 70 || r.bottom > window.innerHeight - 70) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        render();
        setTimeout(function () { layout(); bub.classList.add('ct-in'); busy = false; }, target ? 380 : 30);
      });
    }

    function close() {
      window.removeEventListener('resize', layout); window.removeEventListener('scroll', layout, true);
      document.removeEventListener('keydown', key);
      root.remove(); cur = null; window.__coachTourOpen = false;
      if (opt.onClose) try { opt.onClose(); } catch (e) {}
    }
    function key(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); i === steps.length - 1 ? close() : go(i + 1); }
      else if (e.key === 'ArrowLeft') go(i - 1);
    }
    bub.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ct]'); if (!b) return;
      var a = b.getAttribute('data-ct');
      if (a === 'x') close();
      else if (a === 'n') { i === steps.length - 1 ? close() : go(i + 1); }
      else if (a === 'p') go(i - 1);
      else if (a === 'm') { window.open(opt.manualUrl, '_blank'); }
    });
    block.addEventListener('click', function () { bub.animate && bub.animate([{ transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 220 }); });
    window.addEventListener('resize', layout); window.addEventListener('scroll', layout, true);
    document.addEventListener('keydown', key);
    cur = { close: close };
    go(0);
    return cur;
  }
  window.CoachTour = { start: start, close: function () { if (cur) cur.close(); } };
})();
