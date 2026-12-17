(() => {
 const originalTitle = document.title;
 const controls = [...document.querySelectorAll('[data-language]')];
 const supported = new Set(['en', 'mi']);
 if (controls.some(el => el.dataset.language === 'fr')) supported.add('fr');
 const url = new URL(location.href);
 const requested = url.searchParams.get('lang');
 const settingsKey = 'site-language';
 let preferred = 'en';
 try { preferred = localStorage.getItem(settingsKey) || 'en'; } catch (_) {}
 let language = supported.has(requested) ? requested : supported.has(preferred) ? preferred : 'en';
 let messages;
 const fields = [
   ['data-i18n', null], ['data-i18n-aria', 'aria-label'],
   ['data-i18n-alt', 'alt'], ['data-i18n-title', 'title']
 ].map(([keyAttr, valueAttr]) => [keyAttr, valueAttr, new WeakMap()]);
 function apply(next, persist = true) {
   if (!messages || !supported.has(next) || !messages[next]) return;
   language = next;
   const strings = messages[language];
   document.documentElement.lang = language;
   fields.forEach(([keyAttr, valueAttr, originals]) => {
     document.querySelectorAll('[' + keyAttr + ']').forEach(el => {
       if (!originals.has(el)) originals.set(el, valueAttr ? el.getAttribute(valueAttr) : el.textContent);
       const value = strings[el.getAttribute(keyAttr)] ?? originals.get(el);
       if (valueAttr) {
         if (value === null) el.removeAttribute(valueAttr);
         else el.setAttribute(valueAttr, value);
       } else {
         el.textContent = value;
       }
     });
   });
   controls.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.language === language)));
   document.querySelectorAll('.published-paper h2,.preprint-panel h3').forEach(el => { el.lang = language; });
   document.title = location.pathname.includes('scene-review') ? strings.sceneReview + ' · Logan Chalmers' :
     location.pathname.includes('mathematics') ? strings.mathematics + ' · Logan Chalmers' :
     language === 'en' ? originalTitle : 'Logan Chalmers · ' + (language === 'mi' ? 'Mātai aumoana me te Pāngarau' : strings.hero);
   if (persist) {
     try { localStorage.setItem(settingsKey, language); } catch (_) {}
   }
   document.dispatchEvent(new CustomEvent('site-language-change', {detail: {language}}));
 }
 controls.forEach(el => el.addEventListener('click', () => {
   if (!messages) return;
   const current = new URL(location.href);
   if (current.searchParams.has('lang')) {
     current.searchParams.delete('lang');
     try { history.replaceState(history.state, '', current); } catch (_) {}
   }
   apply(el.dataset.language);
 }));
 window.addEventListener('storage', e => {
   if (e.key === settingsKey && e.newValue !== language && supported.has(e.newValue)) apply(e.newValue, false);
 });
 fetch('/assets/i18n/messages.json?v=20261218-fr1')
   .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
   .then(data => { messages = data; apply(language, supported.has(requested) || supported.has(preferred)); })
   .catch(() => controls.forEach(el => { el.disabled = true; }));
})();
