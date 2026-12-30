/* FRITZ!Box Call Card – current call and call list (answered, dialled, missed) from the FRITZ!Box call monitor integration.
   MIT License – see LICENSE */
const FCC_VERSION = '1.4.0';
// English and German are built in. All other languages of Home Assistant are in fritzbox-call-card-lang.js (made from translations/*.json) and are loaded when needed.
const FCC_ALIAS = { 'es-419': 'es', gsw: 'de', nn: 'nb', no: 'nb' };
const FCC_CODES = ['af', 'ar', 'bg', 'bn', 'bs', 'ca', 'cs', 'cy', 'da', 'el', 'eo', 'es', 'et', 'eu', 'fa', 'fi', 'fr', 'fy', 'ga', 'gl', 'he', 'hi', 'hr', 'hu', 'hy', 'id', 'is', 'it', 'ja', 'ka', 'ko', 'lb', 'lt', 'lv', 'mk', 'ml', 'ms', 'nb', 'nl', 'pl', 'pt', 'pt-BR', 'ro', 'ru', 'sk', 'sl', 'sq', 'sr', 'sr-Latn', 'sv', 'ta', 'te', 'th', 'tr', 'uk', 'ur', 'vi', 'zh-Hans', 'zh-Hant'];
const FCC_CARDS = new Set(), FCC_WAIT = {};
const FCC_LOAD = (l) => {
  if (FCC_WAIT[l]) return;
  FCC_WAIT[l] = import(new URL('./fritzbox-call-card-lang.js?v=' + FCC_VERSION, import.meta.url)).then((m) => {
    const x = m.load(l); if (!x) return;
    FCC_FORM[l] = x.FCC_FORM; FCC_I18N[l] = x.FCC_I18N;
    FCC_CARDS.forEach((ref) => { const c = ref.deref(); if (!c) { FCC_CARDS.delete(ref); return; } const h = c._hass || c._h; if (h) { c._sig = null; c.hass = h; } });
  }).catch((e) => console.warn('fritzbox-call-card: language file not loaded, texts stay in English', e));
};
const FCC_LANG = (h) => {
  const w = String((h && ((h.locale && h.locale.language) || h.language)) || 'en'), l = FCC_ALIAS[w] || (FCC_CODES.includes(w) ? w : w.split('-')[0]);
  if (FCC_I18N[l]) return l;
  if (FCC_CODES.includes(l)) FCC_LOAD(l);
  return 'en';
};
const FCC_I18N = {
  en: { title: 'Phone', unknown: 'Unknown number', today: 'today', yesterday: 'yesterday', ringing: 'Ringing', silent: ' · phones stay silent', dialing: 'Dialling', talking: 'On a call', loading: 'Loading calls …', missed: 'missed', called: 'called', notReached: 'called, not reached', answered: 'answered', empty: 'No calls recorded yet. The list fills up from the next call on.', newMissed: (n) => `${n} missed`, nothingMissed: 'nothing missed', seen: 'seen', quietOn: (to, hm) => `🔕 Do not disturb · phones silent until ${hm(to)}`, quietOff: (f, t, hm) => `🔔 Do not disturb daily ${hm(f)}–${hm(t)}` },
  de: { title: 'Telefon', unknown: 'Unbekannte Nummer', today: 'heute', yesterday: 'gestern', ringing: 'Es klingelt', silent: ' · Telefone bleiben stumm', dialing: 'Es wird gewählt', talking: 'Im Gespräch', loading: 'Anrufe werden geladen …', missed: 'verpasst', called: 'angerufen', notReached: 'angerufen, nicht erreicht', answered: 'angenommen', empty: 'Noch keine Anrufe aufgezeichnet. Die Liste füllt sich ab dem nächsten Anruf.', newMissed: (n) => `${n} verpasst`, nothingMissed: 'nichts verpasst', seen: 'gesehen', quietOn: (to) => `🔕 Klingelsperre aktiv · Telefone stumm bis ${to} Uhr`, quietOff: (f, t) => `🔔 Klingelsperre täglich ${f}–${t} Uhr` },
};
// Labels of the visual editor follow the language of the Home Assistant user.
const FCC_UI = (o) => { const el = document.querySelector('home-assistant'); return o[FCC_LANG(el && el.hass)]; };
const FCC_FORM = {
  en: { entity: 'Call monitor', entity_: 'Sensor of the FRITZ!Box call monitor integration', title: 'Title', compact: 'Compact', max: 'Calls in the list', days: 'Days of history', quiet: 'Do not disturb', from: 'From (hour)', to: 'Until (hour)', phonebook: 'Phone book', phonebook_: 'Sensor with the attribute “book”: names for phone numbers', history: 'More call monitors', missed_flag: 'Switch for missed calls', missed_flag_: 'Tapping the note turns it off for all devices' },
  de: { entity: 'Anrufmonitor', entity_: 'Sensor der Integration FRITZ!Box-Anrufmonitor', title: 'Titel', compact: 'Kompakt', max: 'Anrufe in der Liste', days: 'Tage im Verlauf', quiet: 'Klingelsperre', from: 'Von (Stunde)', to: 'Bis (Stunde)', phonebook: 'Telefonbuch', phonebook_: 'Sensor mit dem Attribut „book“: Namen zu Rufnummern', history: 'Weitere Anrufmonitore', missed_flag: 'Schalter für verpasste Anrufe', missed_flag_: 'Tippen auf den Hinweis schaltet ihn für alle Geräte aus' },
};
const fccIs = (h, id) => { const s = h && h.states && h.states[id], e = h && h.entities && h.entities[id], o = (s && s.attributes && s.attributes.options) || []; return !!s && id.startsWith('sensor.') && ((e && e.platform === 'fritzbox_callmonitor') || ['ringing', 'dialing', 'talking', 'idle'].every((x) => o.includes(x))); };
// Numbers and times follow the user's Home Assistant profile (number format, 12/24 hours).
let FCC_F = { n: 'en', t: {} }, FCC_L = null;
const FCC_SYNC = (h) => {
  const l = (h && h.locale) || null; if (!l || l === FCC_L) return; FCC_L = l;
  const num = { comma_decimal: 'en-US', decimal_comma: 'de', space_comma: 'fr', quote_decimal: 'de-CH', system: undefined }, f = l.number_format in num ? num[l.number_format] : l.language || 'en';
  let n = f; try { new Intl.NumberFormat(f); } catch (e) { n = 'en'; }
  FCC_F = { n, t: l.time_format === '12' ? { hour: 'numeric', hour12: true } : l.time_format === '24' ? { hourCycle: 'h23' } : {} };
};
// Accessibility: keyboard operation, names for screen readers, visible focus, no motion when the system asks for it.
const FCC_A11Y = (card, o) => {
  if (!card._i18n) { card._i18n = true; FCC_CARDS.add(new WeakRef(card)); }
  const root = card.shadowRoot; if (!root || root._a11y) return; root._a11y = true;
  try { const s = new CSSStyleSheet(); s.replaceSync('@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}svg{direction:ltr}:is(button,a,input,select,[tabindex]):focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:-2px}'); root.adoptedStyleSheets = [...root.adoptedStyleSheets, s]; } catch (e) { /* old browser */ }
  const all = (q) => (q ? [...root.querySelectorAll(q)] : []), set = (e, k, v) => { if (v && !e.hasAttribute(k)) e.setAttribute(k, v); }, txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const foc = () => all('button,a[href],input,select,[tabindex="0"]');
  // Name of a field or group: the label in front of it; for a switch the chosen side.
  const before = (e) => { for (let n = e; n && n !== root; n = n.parentNode) for (let p = n.previousElementSibling; p; p = p.previousElementSibling) if (p.matches(o.label)) return txt(p.querySelector('.on') || p); return ''; };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let last = null;
  // Right-to-left languages: a number and its unit stay together and in their order.
  const ltr = () => {
    if (getComputedStyle(card).direction !== 'rtl') return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    const unit = '(?:°[CF]?|%|mph|km\\/h|m\\/s|kn|Bft|mm|cm|in|hPa|mbar|inHg|mmHg|kPa|psi|kg|g|AM|PM|min|h|s)(?:\\/h)?(?![A-Za-z])(?:\\s?\\/\\s?3\\s?h)?', num = '\\d(?:[\\d.,:/–]*\\d)?'; const re = new RegExp(`(?<![\\w.,])(?:[-+−]?${num}\\s?${unit}|[-+−]${num})|°[CF]`, 'g');
    l.forEach((n) => { if (/[\d°]/.test(n.data) && !n.data.includes('\u2066') && !n.parentNode.closest('style,svg,option')) n.data = n.data.replace(re, '\u2066$&\u2069'); });
  };
  const run = () => {
    ltr();
    all(o.keys).forEach((e) => { if (!e.matches('button,a')) { set(e, 'tabindex', '0'); set(e, 'role', 'button'); } });
    all(o.toggles).forEach((e) => set(e, 'aria-pressed', String(e.classList.contains('on'))));
    all(o.hide).forEach((e) => set(e, 'aria-hidden', 'true'));
    all(o.alert).forEach((e) => set(e, 'role', 'alert'));
    if (o.label) { all('input:not([type=checkbox]),select').forEach((e) => set(e, 'aria-label', before(e))); all(o.groups).forEach((e) => { set(e, 'role', 'group'); set(e, 'aria-label', before(e)); }); }
    all('svg').forEach((e) => { const n = o.svg ? o.svg(e, txt, card) : ''; if (n) { set(e, 'role', 'img'); set(e, 'aria-label', n); } else if (!e.hasAttribute('role')) set(e, 'aria-hidden', 'true'); });
    if (o.more) o.more(root, set, card);
    if (calm) all('animate,animateTransform,animateMotion').forEach((e) => e.remove());
    // The card is redrawn on updates: give the focus back to the same control.
    if (last && !last.el.isConnected && !root.activeElement) { const n = foc()[last.i]; if (n && n.tagName === last.el.tagName) setTimeout(() => { if (n.isConnected && !root.activeElement) n.focus({ preventScroll: true }); }); else last = null; }
  };
  root.addEventListener('focusin', (e) => { last = { el: e.target, i: foc().indexOf(e.target) }; });
  root.addEventListener('focusout', (e) => { const el = e.target; setTimeout(() => { if (last && last.el === el && el.isConnected) last = null; }); });
  root.addEventListener('keydown', (e) => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && o.keys && t.matches(o.keys) && !t.matches('button,a')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); } });
  new MutationObserver(run).observe(root, { childList: true });  new MutationObserver(ltr).observe(root, { childList: true, subtree: true }); run();
};
// Country code and the prefix it stands for within the country (country as set in Home Assistant).
const FCC_CC = { DE: ['49', '0'], AT: ['43', '0'], CH: ['41', '0'], NL: ['31', '0'], BE: ['32', '0'], FR: ['33', '0'], GB: ['44', '0'], IT: ['39', ''], LU: ['352', ''], ES: ['34', ''], PL: ['48', ''] };
class FritzboxCallCard extends HTMLElement {
  static getStubConfig(h) { return { entity: Object.keys((h && h.states) || {}).find((i) => fccIs(h, i)) || '' }; }
  static getConfigForm() {
    const T = FCC_UI(FCC_FORM);
    return {
      schema: [
        { name: 'entity', required: true, selector: { entity: { filter: { domain: 'sensor' } } } },
        { name: 'title', selector: { text: {} } },
        { name: 'compact', selector: { boolean: {} } },
        { name: '', type: 'grid', schema: [{ name: 'max', selector: { number: { mode: 'box', min: 1, max: 100 } } }, { name: 'days', selector: { number: { mode: 'box', min: 1, max: 60 } } }] },
        { name: 'history', selector: { entity: { multiple: true, filter: { domain: 'sensor' } } } },
        { name: 'phonebook', selector: { entity: { filter: { domain: 'sensor' } } } },
        { name: 'missed_flag', selector: { entity: { filter: { domain: 'input_boolean' } } } },
        { name: 'quiet', type: 'expandable', title: T.quiet, schema: [{ name: '', type: 'grid', schema: ['from', 'to'].map((name) => ({ name, selector: { number: { mode: 'box', min: 0, max: 24 } } })) }] },
      ],
      computeLabel: (s) => T[s.name], computeHelper: (s) => T[s.name + '_'],
    };
  }
  setConfig(c) { if (!c || !c.entity) throw new Error('entity (call monitor sensor) is required'); this._c = c; this._st = null; this._calls = null; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); FCC_A11Y(this, { hide: '.av, .dir' }); }
  getCardSize() { return this._c.compact ? 3 : 6; }
  getGridOptions() { return { columns: 12, rows: 'auto' }; }
  connectedCallback() { this._tm = setInterval(() => { const s = this._hass && this._hass.states[this._c.entity]; const hh = new Date().getHours(); if ((s && s.state !== 'idle') || hh !== this._hh) { this._hh = hh; this._render(); } }, 1000); }
  disconnectedCallback() { clearInterval(this._tm); }

  set hass(h) { FCC_SYNC(h);
    this._hass = h;
    const s = h.states[this._c.entity], f = this._flag(), pb = h.states[this._c.phonebook], sig = (s ? s.state + s.last_updated : '-') + FCC_LANG(h) + (f ? f.state + f.last_changed : '') + (pb ? pb.last_updated : '');
    if (sig !== this._st) { const was = this._st; this._st = sig; this._render(); if (!was || (s && s.state === 'idle')) this._load(true); }
    this._load();
  }

  // Switch for missed calls (optional): set by an automation, reset from the card on any device.
  _flag() { const i = this._c.missed_flag; return typeof i === 'string' && i.startsWith('input_boolean.') ? this._hass.states[i] : undefined; }
  // One form for all spellings of a number: national with 0, other countries with 00.
  _nz(n) {
    let x = String(n == null ? '' : n).replace('(0)', '').replace(/[^\d+]/g, ''); const cc = FCC_CC[(this._hass.config && this._hass.config.country) || ''];
    if (x.startsWith('+')) x = '00' + x.slice(1);
    return cc && x.startsWith('00' + cc[0]) ? cc[1] + x.slice(2 + cc[0].length) : x;
  }
  // Names from the attribute `book` of the phone book sensor: { "number": "name" }.
  _name(num) {
    const p = this._hass.states[this._c.phonebook], b = p && p.attributes && p.attributes.book;
    if (!b || typeof b !== 'object' || !num) return '';
    if (this._pbs !== b) { this._pbs = b; this._pbm = new Map(Object.keys(b).map((k) => [this._nz(k), b[k]])); }
    const n = this._pbm.get(this._nz(num)); return typeof n === 'string' ? n : '';
  }

  async _load(force) {
    if (this._busy || (!force && Date.now() - (this._t || 0) < 600000) || !this._hass.callWS) return;
    this._busy = true;
    try {
      const c = this._c, now = new Date(), ids = [...new Set([c.entity].concat(c.history || []))].filter((i) => typeof i === 'string' && i);
      const r = await this._hass.callWS({ type: 'history/history_during_period', start_time: new Date(now.getTime() - (c.days || 10) * 86400e3).toISOString(), end_time: now.toISOString(), entity_ids: ids, minimal_response: false, no_attributes: false, significant_changes_only: false });
      const nm = (v) => (v && !['unknown', 'Unknown', 'None', ''].includes(String(v)) ? String(v) : ''), calls = [];
      ids.forEach((id) => {
        let cur = null;
        ((r && r[id]) || []).forEach((x) => {
          const s = x.s != null ? x.s : x.state, a = x.a || x.attributes || {}, t = x.lu != null ? x.lu * 1000 : new Date(x.last_updated || x.last_changed).getTime();
          if (s === 'ringing') cur = { dir: 'in', num: nm(a.from), name: nm(a.from_name), t, ans: false };
          else if (s === 'dialing') cur = { dir: 'out', num: nm(a.to), name: nm(a.to_name), t, ans: false };
          else if (s === 'talking') { if (!cur) cur = { dir: 'in', num: nm(a.with), name: nm(a.with_name), t }; cur.ans = true; if (!cur.name) cur.name = nm(a.with_name); if (!cur.num) cur.num = nm(a.with); }
          else if (s === 'idle' && cur) { cur.dur = Number(a.duration) || 0; calls.push(cur); cur = null; }
        });
      });
      // Two monitors of the same box report the same call: keep the one that knows the name.
      calls.sort((p, q) => q.t - p.t);
      this._calls = calls.filter((x, i) => { const y = calls.slice(0, i).find((z) => z.dir === x.dir && Math.abs(z.t - x.t) < 5000 && this._nz(z.num) === this._nz(x.num)); if (y) { if (!y.name) y.name = x.name; if (x.ans && !y.ans) { y.ans = true; y.dur = x.dur; } } return !y; });
      this._t = Date.now();
    } catch (e) { this._t = Date.now() - 540000; if (!this._calls) this._calls = []; }
    this._busy = false; this._render();
  }

  _key() { return 'fritzbox-call-card-seen-' + this._c.entity; }
  _seen() { try { return Number(localStorage.getItem(this._key()) || 0); } catch (e) { return 0; } }

  _render() {
    const h = this._hass, c = this._c; if (!h) return;
    const T = FCC_I18N[FCC_LANG(h)], loc = (h.locale && h.locale.language) || h.language || 'en';
    const s = h.states[c.entity], a = (s && s.attributes) || {};
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
    const nm = (v) => (v && !['unknown', 'Unknown', 'None', ''].includes(String(v)) ? String(v) : '');
    const iso = (num) => '\u2066' + esc(num) + '\u2069'; // numbers keep their order in right-to-left languages
    const who = (name0, num) => ((name) => (name ? esc(name) : num ? iso(num) : T.unknown))(name0 || this._name(num));
    const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    const clock = (t) => new Date(t).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', ...FCC_F.t });
    const dayKey = (t) => new Date(t).setHours(0, 0, 0, 0), today = dayKey(Date.now()), yest = new Date(today); yest.setDate(yest.getDate() - 1);
    const dayName = (k) => (k === today ? T.today : k === yest.getTime() ? T.yesterday : new Date(k).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }));
    const un = (v, unit) => { try { return new Intl.NumberFormat(loc, { style: 'unit', unit, unitDisplay: 'short' }).format(v); } catch (e) { return v + ' ' + unit; } };
    const dur = (sec) => { const m = Math.round(sec / 60); return sec < 60 ? un(Math.round(sec), 'second') : m < 60 ? un(m, 'minute') : un(Math.floor(m / 60), 'hour') + (m % 60 ? ' ' + un(m % 60, 'minute') : ''); };
    // Contacts get a circle in a colour of their own with their initials, unknown numbers a phone.
    const PAL = ['#3b6cc9', '#b8446f', '#217a5f', '#8a5d0e', '#7a57c7', '#b04a32', '#237389', '#5c6b20'], PHONE = '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/>';
    const hue = (k) => { let x = 0; for (const ch of String(k)) x = (x * 31 + ch.codePointAt(0)) >>> 0; return PAL[x % PAL.length]; };
    const ini = (name) => { const p = String(name).replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean).map((w) => [...w][0]); return p.length ? (p[0] + (p.length > 1 ? p[p.length - 1] : '')).toLocaleUpperCase(loc) : '#'; };
    const av = (name, cls) => (name ? `<span class="av ${cls || ''}" style="background:${hue(name)}">${esc(ini(name))}</span>` : `<span class="av anon ${cls || ''}"><svg viewBox="0 0 24 24">${PHONE}</svg></span>`);
    const hm = (x) => new Date(2024, 0, 1, x).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', ...FCC_F.t });
    let live = '';
    const qh = (v) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 24 ? n : null; }, q = c.quiet && qh(c.quiet.from) != null && qh(c.quiet.to) != null ? { from: qh(c.quiet.from), to: qh(c.quiet.to) } : null, hr = new Date().getHours(), qon = !!q && (q.from > q.to ? hr >= q.from || hr < q.to : hr >= q.from && hr < q.to);
    if (s && !['idle', 'unavailable', 'unknown'].includes(s.state)) {
      const since = Math.max(0, (Date.now() - new Date(s.last_changed || s.last_updated).getTime()) / 1000);
      const st = s.state === 'ringing' || s.state === 'dialing' ? s.state : 'talking', k = { ringing: ['from', 'from_name'], dialing: ['to', 'to_name'], talking: ['with', 'with_name'] }[st], num = nm(a[k[0]]), name = nm(a[k[1]]) || this._name(num);
      live = `<div class="lv ${st}"><div class="ring">${av(name, 'big')}${st === 'ringing' ? '<i></i><i></i>' : ''}</div><div class="lt"><span class="ll">${T[st]}${st === 'ringing' && qon ? T.silent : ''}</span><b>${who(name, num)}</b>${name && num ? `<span class="ln">${iso(num)}</span>` : ''}</div><div class="lc">${mmss(since)}</div></div>`;
    }
    const calls = this._calls, flag = this._flag(), on = !!flag && flag.state === 'on', since = flag ? new Date(flag.last_changed).getTime() || 0 : 0, seen = Math.max(this._seen(), on ? since - 300000 : since), missed = (calls || []).filter((x) => x.dir === 'in' && !x.ans), fresh = missed.filter((x) => x.t > seen);
    let body = `<div class="em">${T.loading}</div>`;
    if (calls) {
      const list = calls.slice(0, c.max || (c.compact ? 4 : 15));
      let last = null;
      body = list.length ? list.map((x) => {
        const k = dayKey(x.t), dh = k !== last ? `<div class="dh">${esc(dayName(k))}</div>` : '', miss = x.dir === 'in' && !x.ans, nw = miss && x.t > seen, name = x.name || this._name(x.num); last = k;
        const ico = miss ? '<path d="M5 5l14 14M19 5L5 19"/>' : x.dir === 'out' ? '<path d="M7 17L17 7M9 7h8v8"/>' : '<path d="M17 7L7 17M15 17H7V9"/>';
        return `${dh}<div class="r${miss ? ' ms' : ''}${nw ? ' nw' : ''}"><div class="ap">${av(name)}<span class="dir ${miss ? 'm' : x.dir}"><svg viewBox="0 0 24 24">${ico}</svg></span></div><div class="tx"><div class="a">${who(name, x.num)}</div><div class="b">${miss ? T.missed : x.dir === 'out' ? (x.ans ? T.called : T.notReached) : T.answered}${x.ans && x.dur ? ' · ' + esc(dur(x.dur)) : ''}${name && x.num && !c.compact ? ' · ' + iso(x.num) : ''}</div></div><div class="w">${clock(x.t)}${nw ? '<i class="dot"></i>' : ''}</div></div>`;
      }).join('') : `<div class="em">${T.empty}</div>`;
    }
    const hd = fresh.length || on ? `<button class="pl no">${fresh.length ? T.newMissed(fresh.length) : T.missed}<span>✓ ${T.seen}</span></button>` : calls && calls.length ? `<span class="pl ok">${T.nothingMissed}</span>` : '';
    this.shadowRoot.innerHTML = `<style>
:host{--ok:#2e9b57;--in:#3d7fc4;--ms:#d63b36}
ha-card{display:block;padding:16px 16px 12px;overflow:hidden}
.hd{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
.tt{display:flex;align-items:center;gap:8px;font-size:18px;font-weight:500}.tt svg{width:20px;height:20px;fill:var(--primary-color,#03a9f4)}
.pl{font:inherit;font-size:12px;padding:4px 11px;border-radius:99px;border:none;display:inline-flex;gap:6px;align-items:center}
.pl.ok{background:rgba(46,155,87,.13);color:var(--ok);color:color-mix(in srgb,var(--ok) 50%,var(--primary-text-color,#212121))}
.pl.no{background:rgba(214,59,54,.13);color:var(--ms);color:color-mix(in srgb,var(--ms) 50%,var(--primary-text-color,#212121));font-weight:600;cursor:pointer}.pl.no span{font-weight:400;border-inline-start:1px solid rgba(214,59,54,.35);padding-inline-start:6px}.pl.no:hover{background:rgba(214,59,54,.22)}
.lv{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;border-radius:18px;padding:14px 16px;margin-bottom:12px;color:#fff;position:relative;overflow:hidden}
.lv.ringing{background:linear-gradient(135deg,#a81f1b,#c93a2c)}.lv.talking{background:linear-gradient(135deg,#1b6b3a,#27804a)}.lv.dialing{background:linear-gradient(135deg,#28598f,#3570b0)}
.ring{position:relative;width:52px;height:52px}.ring i{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(255,255,255,.7);animation:wv 1.8s ease-out infinite}.ring i+i{animation-delay:.9s}
@keyframes wv{from{transform:scale(1);opacity:.9}to{transform:scale(1.7);opacity:0}}
.lt{min-width:0}.ll{display:block;font-size:12px;letter-spacing:.02em}.lt b{display:block;font-size:19px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ln{font-size:12px}
.lc{font-variant-numeric:tabular-nums;font-size:15px;font-weight:600;background:rgba(0,0,0,.18);padding:4px 10px;border-radius:99px}
.av{width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:13.5px;font-weight:600;letter-spacing:.02em;flex:none}
.av.anon{background:rgba(127,127,127,.22)}.av.anon svg{width:17px;height:17px;fill:var(--secondary-text-color,#777)}
.av.big{width:52px;height:52px;font-size:18px;box-shadow:0 0 0 3px rgba(255,255,255,.35)}.lv .av.anon{background:rgba(255,255,255,.25)}.lv .av.anon svg{fill:#fff}
.dh{font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--secondary-text-color,#777);margin:10px 0 2px}.dh:first-child{margin-top:0}
.r{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:7px 6px;margin:0 -6px;border-radius:12px}
.r.nw{background:rgba(214,59,54,.07);cursor:pointer}
.ap{position:relative}.dir{position:absolute;inset-inline-end:-6px;bottom:-4px;width:16px;height:16px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid var(--card-background-color,#fff)}
.dir svg{width:9px;height:9px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.dir.in{background:var(--ok)}.dir.out{background:var(--in)}.dir.m{background:var(--ms)}
.tx{min-width:0}.a{font-size:14.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ms .a{color:var(--ms);color:color-mix(in srgb,var(--ms) 50%,var(--primary-text-color,#212121));font-weight:600}
.b{font-size:12px;color:var(--secondary-text-color,#777);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.w{font-size:12.5px;color:var(--secondary-text-color,#777);font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--ms);display:inline-block}
.em{font-size:13.5px;color:var(--secondary-text-color,#666);padding:6px 0}
.qt{margin-top:8px;font-size:12.5px;color:var(--secondary-text-color,#666);border-radius:9px;padding:6px 10px;background:rgba(127,127,127,.10)}.qt.on{background:rgba(92,107,192,.16);color:#3f51b5;color:color-mix(in srgb,#3f51b5 50%,var(--primary-text-color,#212121));font-weight:600}
</style><ha-card><div class="hd"><div class="tt"><svg viewBox="0 0 24 24">${PHONE}</svg>${esc(c.title || T.title)}</div>${hd}</div>${live}${body}${q ? `<div class="qt${qon ? ' on' : ''}">${qon ? T.quietOn(q.to, hm) : T.quietOff(q.from, q.to, hm)}</div>` : ''}</ha-card>`;
    const mark = () => { try { localStorage.setItem(this._key(), String(Date.now())); } catch (e) { /* no storage */ } const g = this._flag(); if (g && g.state === 'on') h.callService('input_boolean', 'turn_off', { entity_id: c.missed_flag }); this._render(); };
    const p = this.shadowRoot.querySelector('.pl.no'); if (p) p.addEventListener('click', mark);
    this.shadowRoot.querySelectorAll('.r.nw').forEach((e) => e.addEventListener('click', mark));
  }
}
if (!customElements.get('fritzbox-call-card')) customElements.define('fritzbox-call-card', FritzboxCallCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'fritzbox-call-card')) window.customCards.push({ type: 'fritzbox-call-card', name: 'FRITZ!Box Call Card', description: 'Current call and call list from the FRITZ!Box call monitor', preview: true, documentationURL: 'https://github.com/matthiasnattke/fritzbox-call-card', getEntitySuggestion: (h, id) => (!fccIs(h, id) ? null : FCC_LANG(h) === 'de' ? [{ label: 'Liste', config: { type: 'custom:fritzbox-call-card', entity: id } }, { label: 'Kompakt', config: { type: 'custom:fritzbox-call-card', entity: id, compact: true } }] : [{ label: 'List', config: { type: 'custom:fritzbox-call-card', entity: id } }, { label: 'Compact', config: { type: 'custom:fritzbox-call-card', entity: id, compact: true } }]) });
console.info(`%c FRITZBOX-CALL-CARD %c ${FCC_VERSION} `, 'color:#fff;background:#d63b36;font-weight:700', 'color:#d63b36;background:#fff');
{ const el = document.querySelector('home-assistant'); if (el && el.hass) FCC_LANG(el.hass); }
