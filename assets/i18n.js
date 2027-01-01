/* DonTranQuiL portfolio — lightweight static i18n loader.
   Languages are declared in /i18n/languages.json; each language has /i18n/<code>.json.
   Add a language: add an entry to languages.json and a matching <code>.json with the same keys as en.json.
   Pages work without JavaScript and then stay in English. */
(function () {
  'use strict';
  var script = document.currentScript;
  var base = script ? new URL('../', script.src) : new URL('./', location.href);
  var STORE = 'dtq-lang';
  var registry = null;
  var dict = {};
  var enDict = {};
  var textMap = {};
  var current = 'en';
  var applying = false;

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function decode(html) { var t = document.createElement('textarea'); t.innerHTML = html; return t.value; }
  function plain(html) { return norm(decode(String(html).replace(/<[^>]+>/g, ''))); }
  function stored() { try { return localStorage.getItem(STORE); } catch (e) { return null; } }
  function save(code) { try { localStorage.setItem(STORE, code); } catch (e) {} }

  function supported(code) {
    if (!code || !registry) return null;
    var list = registry.languages, i;
    var low = String(code).toLowerCase();
    for (i = 0; i < list.length; i++) if (list[i].code.toLowerCase() === low) return list[i];
    var baseCode = low.split('-')[0];
    for (i = 0; i < list.length; i++) if (list[i].code.toLowerCase().split('-')[0] === baseCode) return list[i];
    return null;
  }

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  }

  function choose() {
    var q = new URLSearchParams(location.search).get('lang');
    var fromUrl = supported(q);
    if (fromUrl) { save(fromUrl.code); return fromUrl; }
    var s = supported(stored());
    if (s) return s;
    if (!stored()) {
      var navs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < navs.length; i++) { var m = supported(navs[i]); if (m) return m; }
    }
    return supported('en') || { code: 'en', dir: 'ltr' };
  }

  function buildTextMap() {
    textMap = {};
    Object.keys(enDict).forEach(function (k) {
      if (dict[k] == null) return;
      var src = plain(enDict[k]);
      if (!src) return;
      var translated = plain(dict[k]);
      if (!(src in textMap) || (textMap[src] === src && translated !== src)) textMap[src] = translated;
    });
  }

  function applyKeyed(root) {
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var v = current === 'en' ? enDict[k] : (dict[k] != null ? dict[k] : enDict[k]);
      if (v != null && norm(el.innerHTML) !== norm(v)) el.innerHTML = v;
    });
    root.querySelectorAll('[data-i18n-content]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-content');
      var v = current === 'en' ? enDict[k] : (dict[k] != null ? dict[k] : enDict[k]);
      if (v != null) el.setAttribute('content', decode(v));
    });
    root.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-alt');
      var v = current === 'en' ? enDict[k] : (dict[k] != null ? dict[k] : enDict[k]);
      if (v != null) el.setAttribute('alt', decode(v));
    });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      var v = current === 'en' ? enDict[k] : (dict[k] != null ? dict[k] : enDict[k]);
      if (v != null) el.setAttribute('aria-label', decode(v));
    });
  }

  function applyText(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      var p = n.parentNode;
      if (!p || p.closest('[data-i18n],script,style,.lang-switch')) continue;
      var key = norm(n.nodeValue);
      if (!key) continue;
      var src = n.__i18nSrc || key;
      if (!n.__i18nSrc && textMap[key] != null) n.__i18nSrc = key;
      src = n.__i18nSrc;
      if (!src) continue;
      var target = current === 'en' ? src : (textMap[src] != null ? textMap[src] : src);
      if (key !== target) n.nodeValue = n.nodeValue.replace(key, target);
    }
    root.querySelectorAll('[alt]').forEach(function (el) {
      if (el.hasAttribute('data-i18n-alt')) return;
      var a = norm(el.getAttribute('alt'));
      if (!el.__i18nSrc && textMap[a] != null) el.__i18nSrc = a;
      if (!el.__i18nSrc) return;
      var target = current === 'en' ? el.__i18nSrc : (textMap[el.__i18nSrc] != null ? textMap[el.__i18nSrc] : el.__i18nSrc);
      if (a !== target) el.setAttribute('alt', target);
    });
  }

  function applyAll() {
    applying = true;
    applyKeyed(document);
    if (document.body) applyText(document.body);
    applying = false;
  }

  function buildSwitcher() {
    var navs = document.querySelectorAll('nav.nav, nav[aria-label="Main"], nav[aria-label="Portfolio"], nav[data-lang-nav]');
    if (!navs.length || document.querySelector('.lang-switch')) return;
    var label = document.createElement('label');
    label.className = 'lang-switch';
    var span = document.createElement('span');
    span.className = 'lang-switch-icon';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = '\uD83C\uDF10';
    var sel = document.createElement('select');
    sel.id = 'lang-select';
    sel.setAttribute('aria-label', 'Language');
    sel.setAttribute('data-i18n-aria', 'ui001');
    registry.languages.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.code;
      o.textContent = l.native;
      o.lang = l.code;
      sel.appendChild(o);
    });
    sel.value = current;
    sel.addEventListener('change', function () { setLanguage(sel.value, true); });
    label.appendChild(span);
    label.appendChild(sel);
    navs[0].appendChild(label);
  }

  function setLanguage(code, persist) {
    var lang = supported(code) || supported('en');
    var load = lang.code === 'en' ? Promise.resolve(enDict) : fetchJSON(new URL('i18n/' + encodeURIComponent(lang.code) + '.json', base).href);
    return load.then(function (d) {
      dict = d || {};
      current = lang.code;
      if (persist) save(lang.code);
      document.documentElement.setAttribute('lang', lang.code);
      document.documentElement.setAttribute('dir', lang.dir || 'ltr');
      buildTextMap();
      applyAll();
      var sel = document.getElementById('lang-select');
      if (sel) sel.value = lang.code;
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang.code); history.replaceState(null, '', u.href); }
      } catch (e) {}
      document.dispatchEvent(new CustomEvent('i18n:changed', { detail: { lang: lang.code } }));
    }).catch(function (e) {
      console.warn('i18n:', e.message);
      if (lang.code !== 'en') return setLanguage('en', false);
    });
  }

  function start() {
    fetchJSON(new URL('i18n/languages.json', base).href)
      .then(function (reg) { registry = reg; return fetchJSON(new URL('i18n/en.json', base).href); })
      .then(function (en) {
        enDict = en;
        if (!enDict.ui001) enDict.ui001 = 'Language';
        var lang = choose();
        return setLanguage(lang.code, false).then(function () {
          buildSwitcher();
          applyAll();
          if (window.MutationObserver && document.body) {
            var pending = false;
            new MutationObserver(function () {
              if (applying || pending) return;
              pending = true;
              setTimeout(function () { pending = false; applyAll(); }, 60);
            }).observe(document.body, { childList: true, subtree: true, characterData: true });
          }
        });
      })
      .catch(function (e) { console.warn('i18n:', e.message); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
