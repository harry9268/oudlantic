/* Oudlantic · tienda (carrito, filtros, pago) */
(() => {
  const O = window.OUD || {productos: {}, envios: []};
  const B = O.base || '';   // subcarpeta (GitHub Pages)
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => new Intl.NumberFormat('es-ES', {style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0}).format(n);
  const r2 = n => Math.round(n * 100) / 100;
  const waUrl = t => `https://wa.me/${O.wa || ''}?text=${encodeURIComponent(t)}`;

  /* ---------- carrito ---------- */
  const KEY = 'oud_carrito';
  const load = () => { try { const c = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in c) if (!O.productos[k] || !(c[k] > 0)) delete c[k]; return c; } catch { return {}; } };
  const save = c => { localStorage.setItem(KEY, JSON.stringify(c)); badge(true); };
  const max = id => Math.max(0, Math.min(10, O.productos[id]?.s ?? 10));
  const add = (id, q = 1) => { const c = load(); c[id] = Math.min(max(id), (c[id] || 0) + q); if (!c[id]) delete c[id]; save(c); };
  const setQ = (id, q) => { const c = load(); if (q <= 0) delete c[id]; else c[id] = Math.min(max(id), q); save(c); };
  const items = () => Object.entries(load()).map(([id, q]) => ({id, q, ...O.productos[id]}));
  function badge(bump) {
    const n = Object.values(load()).reduce((a, b) => a + b, 0), el = $('.cart-count');
    if (!el) return; el.textContent = n; el.hidden = !n;
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function toast(html) {
    $('.toast')?.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const id = b.dataset.add, from = b.dataset.qtyFrom ? $(b.dataset.qtyFrom) : null;
    const q = from ? Math.max(1, parseInt(from.value) || 1) : 1;
    add(id, q);
    const p = O.productos[id];
    toast(`Añadido: <b>${p.m} ${p.n}</b> <a href="${B}/carrito/">Ver carrito →</a>`);
    if (b.classList.contains('btn-add')) { const t = b.textContent; b.textContent = '✓'; b.classList.add('done'); setTimeout(() => { b.textContent = t; b.classList.remove('done'); }, 1400); }
  });
  // selector de cantidad de la ficha
  $$('.prod-info .qty button').forEach(bt => bt.addEventListener('click', () => {
    const i = $('#qty'); i.value = Math.min(+i.max || 10, Math.max(1, (+i.value || 1) + +bt.dataset.q));
  }));

  /* ---------- menú móvil ---------- */
  const mb = $('.menu-btn'), nav = $('.nav');
  mb?.addEventListener('click', () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
  const here = location.pathname + location.search;
  $$('.nav a').forEach(a => { if (a.getAttribute('href') === here) a.classList.add('on'); });

  /* ---------- chat ---------- */
  const chat = $('.chat');
  if (chat && !sessionStorage.getItem('oud_chat') && !document.body.classList.contains('carrito')) {
    setTimeout(() => { chat.hidden = false; }, 9000);
  }
  $('.chat-close')?.addEventListener('click', () => { chat.hidden = true; sessionStorage.setItem('oud_chat', '1'); });
  $$('.chat-opts a').forEach(a => { a.href = waUrl(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', () => sessionStorage.setItem('oud_chat', '1')); });

  /* ---------- tienda: filtros ---------- */
  const grid = $('#grid');
  if (grid) {
    const cards = $$('.pcard', grid), orig = cards.slice();
    const st = Object.fromEntries(new URLSearchParams(location.search));
    const q = $('#q'), marca = $('#marca'), orden = $('#orden');
    q.value = st.q || ''; marca.value = st.marca || ''; orden.value = st.orden || '';
    const titles = {hombre: 'Perfumes árabes para hombre', mujer: 'Perfumes árabes para mujer', unisex: 'Perfumes árabes unisex'};
    function apply(push) {
      st.q = q.value.trim(); st.marca = marca.value; st.orden = orden.value;
      $$('.chip').forEach(c => c.classList.toggle('on', (st[c.dataset.f] || '') === c.dataset.v));
      const t = st.q.toLowerCase(); let n = 0;
      cards.forEach(c => {
        const ok = (!st.genero || c.dataset.genero === st.genero) && (!st.familia || c.dataset.familia === st.familia)
          && (!st.marca || c.dataset.marca === st.marca) && (!t || c.dataset.texto.includes(t));
        c.hidden = !ok; if (ok) n++;
      });
      const sorted = st.orden === 'asc' ? cards.slice().sort((a, b) => a.dataset.precio - b.dataset.precio)
        : st.orden === 'desc' ? cards.slice().sort((a, b) => b.dataset.precio - a.dataset.precio)
        : st.orden === 'az' ? cards.slice().sort((a, b) => $('h3', a).textContent.localeCompare($('h3', b).textContent, 'es')) : orig;
      sorted.forEach(c => grid.appendChild(c));
      $('#count').textContent = `${n} perfume${n === 1 ? '' : 's'}`;
      $('#empty').hidden = n > 0;
      $('#tienda-title').textContent = titles[st.genero] || 'Todos los perfumes';
      if (push) {
        const u = new URLSearchParams(); for (const k of ['genero', 'familia', 'marca', 'q', 'orden']) if (st[k]) u.set(k, st[k]);
        history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
      }
    }
    $$('.chip').forEach(c => c.addEventListener('click', () => {
      const f = c.dataset.f; st[f] = (st[f] === c.dataset.v && f !== 'genero') ? '' : c.dataset.v; apply(true);
    }));
    q.addEventListener('input', () => apply(true)); marca.addEventListener('change', () => apply(true)); orden.addEventListener('change', () => apply(true));
    $('#reset').addEventListener('click', () => { for (const k in st) st[k] = ''; q.value = ''; marca.value = ''; orden.value = ''; apply(true); });
    apply(false);
  }

  /* ---------- carrito y pago ---------- */
  const lines = $('#lines');
  if (lines) {
    const form = $('#datos'), err = $('#form-err');
    const envio = () => O.envios.find(e => e.id === ($('input[name=envio]:checked')?.value)) || O.envios[0];
    const totals = () => {
      const sub = r2(items().reduce((a, i) => a + i.p * i.q, 0));
      const e = envio(), ship = sub >= O.gratisDesde ? 0 : e.precio;
      return {sub, ship, total: r2(sub + ship), e};
    };
    const needsAddr = () => envio().id !== 'laguna';
    function render() {
      const it = items();
      $('#cart-empty').hidden = it.length > 0; $('#checkout').hidden = !it.length;
      if (!it.length) return;
      lines.innerHTML = it.map(i => `<div class="line"><img src="${B}/img/p/${i.id}-480.webp" alt="">
        <div><b>${i.n}</b><small>${i.m} · ${i.ml} ml · ${fmt(i.p)}</small>
          <div style="display:flex;align-items:center"><div class="qty"><button data-l="${i.id}" data-d="-1" aria-label="Menos">−</button><input value="${i.q}" readonly aria-label="Cantidad"><button data-l="${i.id}" data-d="1" aria-label="Más">+</button></div>
          <button class="rm" data-rm="${i.id}">Quitar</button></div></div>
        <div class="line-price">${fmt(r2(i.p * i.q))}</div></div>`).join('');
      const t = totals();
      $('#s-sub').textContent = fmt(t.sub);
      $('#s-ship').textContent = t.ship ? fmt(t.ship) : 'Gratis';
      $('#s-total').textContent = fmt(t.total);
      const fh = $('#free-hint'), falta = r2(O.gratisDesde - t.sub);
      fh.hidden = !(falta > 0 && t.e.precio > 0); fh.textContent = `Te faltan ${fmt(falta)} para el envío gratis`;
      O.envios.forEach(e => { const el = $(`[data-ship-price="${e.id}"]`); if (el) el.textContent = (!e.precio || t.sub >= O.gratisDesde) ? 'Gratis' : fmt(e.precio); });
      $('.addr').hidden = !needsAddr();
      $$('.addr [required]').forEach(i => i.disabled = !needsAddr());
    }
    lines.addEventListener('click', e => {
      const b = e.target.closest('[data-l]'), rm = e.target.closest('[data-rm]');
      if (b) { const c = load(); setQ(b.dataset.l, (c[b.dataset.l] || 0) + +b.dataset.d); render(); }
      if (rm) { setQ(rm.dataset.rm, 0); render(); }
    });
    $$('input[name=envio]').forEach(r => r.addEventListener('change', render));

    // datos del cliente (se recuerdan en este navegador)
    const FK = 'oud_cliente';
    try { const d = JSON.parse(localStorage.getItem(FK)) || {}; for (const k in d) if (form.elements[k] && k !== 'acepto') form.elements[k].value = d[k]; } catch {}
    const datos = () => Object.fromEntries([...new FormData(form)].filter(([k]) => k !== 'acepto'));
    form.addEventListener('input', e => { e.target.classList.remove('bad'); localStorage.setItem(FK, JSON.stringify(datos())); check(false); });
    form.addEventListener('change', e => {
      // la isla elegida decide el tipo de envío (Tenerife / otras islas)
      if (e.target.name === 'isla' && e.target.value && envio().id !== 'laguna') {
        const want = e.target.value === 'Tenerife' ? 'tenerife' : 'islas';
        const r = $(`input[name=envio][value=${want}]`); if (r && !r.checked) { r.checked = true; render(); }
      }
      check(false);
    });
    $$('input[name=envio]').forEach(r => r.addEventListener('change', () => {
      const isla = form.elements.isla;
      if (r.value === 'tenerife' && isla.value && isla.value !== 'Tenerife') isla.value = '';
      if (r.value === 'islas' && isla.value === 'Tenerife') isla.value = '';
      check(false);
    }));
    function check(show) {
      let ok = true, first = null;
      $$('[required]', form).forEach(i => {
        if (i.disabled) return;
        const v = i.type === 'checkbox' ? i.checked : i.checkValidity() && i.value.trim() !== '';
        if (!v) { ok = false; first = first || i; if (show) i.classList.add('bad'); }
      });
      if (show) {
        err.hidden = ok;
        err.textContent = ok ? '' : (first?.name === 'cp' ? 'El código postal debe ser de Canarias (35xxx o 38xxx).'
          : first?.name === 'acepto' ? 'Acepta las condiciones de venta para continuar.' : 'Revisa los campos marcados en rojo.');
        if (first) first.focus();
      }
      $('#paypal-buttons').classList.toggle('locked', !ok);
      return ok;
    }
    const resumenTxt = () => {
      const t = totals(), d = datos();
      return 'Hola Oudlantic, quiero hacer este pedido:\n' + items().map(i => `• ${i.q} × ${i.m} ${i.n} (${i.ml} ml) – ${fmt(r2(i.p * i.q))}`).join('\n')
        + `\nEntrega: ${t.e.nombre}${t.ship ? ' (' + fmt(t.ship) + ')' : ''}\nTotal: ${fmt(t.total)}`
        + (d.nombre ? `\n\nNombre: ${d.nombre}\nTeléfono: ${d.telefono || ''}` : '')
        + (needsAddr() && d.direccion ? `\nDirección: ${d.direccion}, ${d.cp || ''} ${d.localidad || ''} (${d.isla || ''})` : '')
        + (d.notas ? `\nNotas: ${d.notas}` : '');
    };
    $('#wa-order').addEventListener('click', () => window.open(waUrl(resumenTxt()), '_blank', 'noopener'));

    function terminar(numero) {
      const t = totals();
      sessionStorage.setItem('oud_ultimo', JSON.stringify({numero, total: t.total, envio: t.e.nombre,
        items: items().map(i => ({n: `${i.m} ${i.n}`, q: i.q, p: r2(i.p * i.q)}))}));
      localStorage.removeItem(KEY);
      location.href = B + '/gracias/';
    }

    // PayPal
    const note = $('#pay-note');
    function paypal() {
      if (!O.paypalClientId) { note.textContent = 'El pago online aún no está activado. Haz tu pedido por WhatsApp.'; return; }
      note.textContent = O.modo === 'live' ? 'Paga con PayPal o con tarjeta de débito/crédito (sin cuenta de PayPal).'
        : 'Modo de prueba: los pagos son simulados (sandbox de PayPal), no se cobra nada.';
      if (O.modo !== 'live') note.classList.add('warn');
      const s = document.createElement('script');
      s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(O.paypalClientId)}&currency=EUR&intent=capture&components=buttons&enable-funding=card&disable-funding=paylater,sepa,bancontact,blik,eps,giropay,ideal,mybank,p24,sofort&locale=es_ES`;
      s.onerror = () => { note.textContent = 'No se pudo cargar PayPal. Haz tu pedido por WhatsApp.'; note.classList.add('warn'); };
      s.onload = () => {
        paypal_render();
      };
      document.head.appendChild(s);
    }
    async function api(accion, body) {
      const r = await fetch(`${B}/api/paypal.php?accion=${accion}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new Error(j.error || 'Error de conexión');
      return j;
    }
    function paypal_render() {
      window.paypal.Buttons({
        style: {layout: 'vertical', color: 'gold', shape: 'pill', label: 'pay', height: 48},
        onClick: (d, actions) => check(true) ? actions.resolve() : actions.reject(),
        createOrder: async (d, actions) => {
          const t = totals(), cli = datos();
          if (O.modo === 'live') {
            const j = await api('crear', {items: items().map(i => ({id: i.id, q: i.q})), envio: t.e.id, cliente: cli});
            return j.id;
          }
          return actions.order.create({intent: 'CAPTURE', purchase_units: [{
            description: 'Pedido Oudlantic (prueba)',
            amount: {currency_code: 'EUR', value: t.total.toFixed(2), breakdown: {item_total: {currency_code: 'EUR', value: t.sub.toFixed(2)}, shipping: {currency_code: 'EUR', value: t.ship.toFixed(2)}}},
            items: items().map(i => ({name: `${i.m} ${i.n} ${i.ml} ml`.slice(0, 120), quantity: String(i.q), unit_amount: {currency_code: 'EUR', value: i.p.toFixed(2)}}))
          }], application_context: {shipping_preference: 'NO_SHIPPING', brand_name: 'Oudlantic'}});
        },
        onApprove: async (d, actions) => {
          note.textContent = 'Confirmando el pago…'; note.classList.remove('warn');
          if (O.modo === 'live') { const j = await api('capturar', {orderID: d.orderID}); terminar(j.numero); }
          else { await actions.order.capture(); terminar('PRUEBA-' + d.orderID.slice(-6)); }
        },
        onError: e => { console.error(e); note.textContent = 'No se pudo completar el pago. Prueba otra vez o haz el pedido por WhatsApp.'; note.classList.add('warn'); }
      }).render('#paypal-buttons').catch(e => { console.error(e); note.textContent = 'PayPal no está disponible ahora mismo. Haz tu pedido por WhatsApp.'; note.classList.add('warn'); });
    }
    render(); check(false);
    if (items().length) paypal();
  }

  /* ---------- gracias ---------- */
  const gr = $('#g-resumen');
  if (gr) {
    try {
      const u = JSON.parse(sessionStorage.getItem('oud_ultimo'));
      if (u) {
        gr.hidden = false;
        gr.innerHTML = `<h2>Pedido ${u.numero}</h2>` + u.items.map(i => `<div class="sum"><span>${i.q} × ${i.n}</span><span>${fmt(i.p)}</span></div>`).join('')
          + `<div class="sum"><span>${u.envio}</span><span></span></div><div class="sum total"><span>Total</span><span>${fmt(u.total)}</span></div>`;
      }
    } catch {}
  }

  badge(false);
})();
