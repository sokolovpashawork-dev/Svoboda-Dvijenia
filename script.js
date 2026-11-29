(function () {
  'use strict';

  document.documentElement.classList.add('js');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Год в футере
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // ----- Мобильное меню -----
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ----- Девиз в подвале: растягиваем на всю ширину -----
  // Замер делаем на невидимой копии вне потока (position:fixed), чтобы страница не менялась
  // и не «подпрыгивала» при прокрутке на телефоне.
  function fitMotto() {
    var m = document.querySelector('.footer__motto');
    if (!m) return;
    var avail = m.parentElement.clientWidth;
    var probe = m.cloneNode(true);
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:max-content;justify-content:flex-start;font-size:100px;margin:0;';
    document.body.appendChild(probe);
    var natural = probe.scrollWidth;
    document.body.removeChild(probe);
    if (natural > 0 && avail > 0) m.style.fontSize = Math.floor(avail / natural * 100 * 10) / 10 + 'px';
  }
  fitMotto();
  window.addEventListener('load', fitMotto);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMotto);
  var mottoTimer;
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; // адресная строка на телефоне меняет только высоту
    lastW = window.innerWidth;
    clearTimeout(mottoTimer); mottoTimer = setTimeout(fitMotto, 120);
  });

  // ----- Вкладки целей -----
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var pn = document.getElementById(t.getAttribute('aria-controls'));
      pn.hidden = !on;
      if (!on) pn.style.animation = '';
    });
    if (focus) tab.focus();
    // на телефоне вкладки листаются по горизонтали: показываем выбранную по центру
    var box = tab.parentElement;
    if (box && box.scrollWidth > box.clientWidth) {
      var shift = tab.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - tab.offsetWidth) / 2;
      box.scrollBy({ left: shift, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  // ----- Свайп по целям: карточка идёт за пальцем, затем уходит, а следующая плавно выезжает вслед -----
  var hint = document.querySelector('.swipe-hint');
  var swipeBusy = false;
  function curTab() { return tabs.findIndex(function (x) { return x.getAttribute('aria-selected') === 'true'; }); }
  document.querySelectorAll('.panel').forEach(function (panel) {
    var sx = 0, sy = 0, t0 = 0, mode = 'skip', last = 0;
    function dragTo(dx) {
      var has = !!tabs[curTab() + (dx < 0 ? 1 : -1)], k = has ? 1 : 0.25;
      panel.style.transform = 'translateX(' + (dx * k) + 'px)';
      panel.style.opacity = String(1 - Math.min(Math.abs(dx) / panel.offsetWidth, 0.6) * (has ? 0.9 : 0.3));
    }
    function clear() { panel.style.transform = ''; panel.style.opacity = ''; }
    panel.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || swipeBusy) { mode = 'skip'; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; t0 = Date.now(); mode = 'wait'; last = 0;
    }, { passive: true });
    panel.addEventListener('touchmove', function (e) {
      if (mode === 'skip' || swipeBusy || reduceMotion) return;
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (mode === 'wait') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'drag' : 'skip';
        if (mode === 'skip') return;
      }
      last = dx; dragTo(dx);
    }, { passive: true });
    panel.addEventListener('touchcancel', function () { if (mode === 'drag') clear(); mode = 'skip'; }, { passive: true });
    panel.addEventListener('touchend', function (e) {
      var wasDrag = mode === 'drag'; mode = 'skip';
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      var next = tabs[curTab() + (dx < 0 ? 1 : -1)];
      if (reduceMotion) {   // без анимации: просто переключаем
        if (next && Math.abs(dx) >= 50 && Math.abs(dx) >= Math.abs(dy) * 1.5) selectTab(next, false);
        return;
      }
      if (!wasDrag) return;
      var w = panel.offsetWidth, v = Math.abs(dx) / Math.max(1, Date.now() - t0);
      var go = next && (Math.abs(dx) > w * 0.25 || (Math.abs(dx) > 40 && v > 0.4));
      var from = { transform: panel.style.transform || 'none', opacity: panel.style.opacity || '1' };
      if (!go) {   // не дотянули: карточка возвращается на место
        clear();
        panel.animate([from, { transform: 'none', opacity: '1' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return;
      }
      swipeBusy = true;
      var dir = dx < 0 ? -1 : 1;
      var out = panel.animate([from, { transform: 'translateX(' + (dir * w * 0.5) + 'px)', opacity: '0' }],
        { duration: 170, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = function () {
        clear(); out.cancel();
        var np = document.getElementById(next.getAttribute('aria-controls'));
        np.style.animation = 'none';   // убираем обычное «проявление», чтобы не накладывалось
        selectTab(next, false);
        var inn = np.animate([{ transform: 'translateX(' + (-dir * w * 0.5) + 'px)', opacity: '0' }, { transform: 'none', opacity: '1' }],
          { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
        inn.onfinish = function () { swipeBusy = false; };
        inn.oncancel = function () { swipeBusy = false; };
        if (hint) hint.classList.add('is-done');
        var top = document.querySelector('.tabs-wrap').getBoundingClientRect().top;
        if (top < 70) window.scrollBy({ top: top - 70, behavior: 'smooth' });
      };
    }, { passive: true });
  });

  // ----- Плавное появление блоков -----
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // ----- Кнопка «Наверх» -----
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    window.addEventListener('scroll', function () {
      toTop.hidden = window.scrollY < 700;
    }, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ----- Плавающий чат (Telegram / ВК) над кнопкой «Наверх» -----
  // Виден, пока на экране нет первого экрана, финального призыва и подвала: там свои кнопки или контакты.
  var chat = document.querySelector('.dock__chat');
  if (chat) {
    var chatBtn = chat.querySelector('.dock__btn');
    function setChat(on) { chat.classList.toggle('is-open', on); chatBtn.setAttribute('aria-expanded', String(on)); }
    chatBtn.addEventListener('click', function () { setChat(!chat.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!chat.contains(e.target)) setChat(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setChat(false); });
    chat.querySelectorAll('.dock__link').forEach(function (a) { a.addEventListener('click', function () { setChat(false); }); });
    if ('IntersectionObserver' in window) {
      var seen = {};
      var updateChat = function () {
        chat.hidden = seen.hero !== false || seen.cta || seen.footer;
        if (chat.hidden) setChat(false);
      };
      [['.hero', 'hero'], ['.cta', 'cta'], ['.footer', 'footer']].forEach(function (p) {
        var el = document.querySelector(p[0]); if (!el) { seen[p[1]] = false; return; }
        new IntersectionObserver(function (entries) {
          seen[p[1]] = entries[entries.length - 1].isIntersecting; updateChat();
        }).observe(el);
      });
    } else { chat.hidden = false; }
  }

  // ----- Выбор мессенджера в карточках услуг -----
  var chooses = document.querySelectorAll('.choose');
  function closeChoose(except) {
    chooses.forEach(function (c) {
      if (c === except) return;
      c.querySelector('.choose__list').hidden = true;
      c.querySelector('.choose__btn').setAttribute('aria-expanded', 'false');
    });
  }
  chooses.forEach(function (c) {
    var b = c.querySelector('.choose__btn'), l = c.querySelector('.choose__list');
    b.addEventListener('click', function () {
      var open = l.hidden; closeChoose(c);
      l.hidden = !open; b.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.choose')) closeChoose(null); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeChoose(null); });

  // ----- Значки соцсетей -----
  // Адреса впишите в index.html: атрибут href у ссылок data-social="telegram" и data-social="vk".
  // Если там «#» или адрес без страницы (только t.me, vk.com, vk.ru), значок не ведёт никуда и показывает подсказку.
  function isRealUrl(href) {
    return /^https?:\/\/[^\s]+\.[^\s]+/.test(href || '') && !/^https?:\/\/(www\.)?(t\.me|vk\.com|vk\.ru)\/?$/.test(href);
  }
  document.querySelectorAll('[data-social]').forEach(function (a) {
    if (!isRealUrl(a.getAttribute('href'))) {
      a.title = 'Ссылка скоро появится';
      a.addEventListener('click', function (e) { e.preventDefault(); });
    }
  });
})();

// Связь «цель → формат»: рекомендации во вкладках целей и ссылки назад
(function(){
  var cards={}; document.querySelectorAll('.offer--tier').forEach(function(c){var b=c.querySelector('[data-service]'); if(b)cards[b.dataset.service]=c;});
  function clear(){Object.keys(cards).forEach(function(k){var c=cards[k];c.classList.remove('is-rec');});}
  document.querySelectorAll('[data-pick]').forEach(function(a){a.addEventListener('click',function(e){
    e.preventDefault(); clear();
    var c=cards[a.dataset.pick]; if(!c)return;
    var st=c.closest('.fstep'); if(st&&!st.classList.contains('is-open'))st.querySelector('.chev__c').click();
    c.classList.add('is-rec');
    // На телефоне карточки стоят друг под другом: прокручиваем к нужному формату (1 или 2), на компьютере — к началу раздела «Услуги»
    var target=(st&&window.matchMedia('(max-width: 760px)').matches)?st:document.getElementById('services');
    target.scrollIntoView({behavior:'smooth',block:'start'});
  });});
})();

// Шаги 1 и 2: плавное раскрытие карточек форматов
(function(){
  document.querySelectorAll('.fstep').forEach(function(step){
    var btn=step.querySelector('.chev__c'), more=btn.querySelector('.chev__more');
    btn.addEventListener('click',function(){
      var open=!step.classList.contains('is-open');
      step.classList.toggle('is-open',open);
      btn.setAttribute('aria-expanded',open?'true':'false');
      if(more)more.textContent=open?'Свернуть':'Подробнее';
    });
  });
})();

// Окна «Оферта и реквизиты» (#terms) и «Политика конфиденциальности» (#privacy): открываются по ссылкам [data-terms] / [data-privacy] и по адресу с якорем
(function(){
  var items=[['terms','data-terms'],['privacy','data-privacy']].map(function(p){ var d=document.getElementById(p[0]); return d?{id:p[0],attr:p[1],dlg:d}:null; }).filter(Boolean);
  if(!items.length)return;
  function setHash(h){ try{ history.replaceState(null,'',h?'#'+h:location.pathname+location.search); }catch(e){} }
  function closeDlg(d){ if(d.close)d.close(); else d.removeAttribute('open'); }
  function open(it){
    if(it.dlg.open)return;
    items.forEach(function(o){ if(o!==it&&o.dlg.open)closeDlg(o.dlg); });   // одновременно открыто только одно окно
    if(it.dlg.showModal)it.dlg.showModal(); else it.dlg.setAttribute('open','');
    it.dlg.querySelector('.terms__body').scrollTop=0; setHash(it.id);
  }
  items.forEach(function(it){
    document.querySelectorAll('['+it.attr+']').forEach(function(a){ a.addEventListener('click',function(e){ e.preventDefault(); open(it); }); });
    it.dlg.querySelector('.terms__close').addEventListener('click',function(){ closeDlg(it.dlg); });
    it.dlg.addEventListener('click',function(e){ if(e.target===it.dlg)closeDlg(it.dlg); });   // клик по затемнению
    it.dlg.addEventListener('close',function(){ if(location.hash==='#'+it.id)setHash(''); });
  });
  function fromHash(){ items.forEach(function(it){ if(location.hash==='#'+it.id)open(it); }); }
  fromHash(); window.addEventListener('hashchange',fromHash);
})();

// Подсказка прокрутки вкладок целей: затухание по краям и стрелка
(function(){
  var wrap=document.querySelector('.tabs-wrap'); if(!wrap)return;
  var box=wrap.querySelector('.tabs'), next=wrap.querySelector('[data-tabs-next]');
  function upd(){
    var max=box.scrollWidth-box.clientWidth;
    wrap.classList.toggle('can-left', box.scrollLeft>4);
    wrap.classList.toggle('can-right', box.scrollLeft<max-4);
  }
  box.addEventListener('scroll',upd,{passive:true});
  window.addEventListener('resize',upd);
  window.addEventListener('load',upd);
  if(next) next.addEventListener('click',function(){ box.scrollBy({left:Math.max(160,box.clientWidth*.6),behavior:'smooth'}); });
  upd();
})();

// Просмотр сертификатов
(function(){
  var lb=document.getElementById('lb'); var items=[].slice.call(document.querySelectorAll('[data-cert]'));
  if(!lb||!items.length)return;
  var img=document.getElementById('lb-img'),cur=0;
  function show(i){
    cur=(i+items.length)%items.length; var b=items[cur];
    img.src=b.getAttribute('data-full'); img.alt=b.querySelector('img').alt;
    document.getElementById('lb-title').textContent=b.getAttribute('data-title');
    document.getElementById('lb-meta').textContent=b.getAttribute('data-meta');
    document.getElementById('lb-count').textContent='Документ '+(cur+1)+' из '+items.length;
  }
  items.forEach(function(b,i){ b.addEventListener('click',function(){ show(i); if(lb.showModal)lb.showModal(); else lb.setAttribute('open',''); }); });
  lb.addEventListener('click',function(e){
    if(e.target===lb||e.target.closest('[data-lb-close]')){ lb.close(); return; }
    var n=e.target.closest('[data-lb-nav]'); if(n)show(cur+parseInt(n.getAttribute('data-lb-nav'),10));
  });
  lb.addEventListener('keydown',function(e){ if(e.key==='ArrowLeft')show(cur-1); if(e.key==='ArrowRight')show(cur+1); });
  lb.addEventListener('close',function(){ img.removeAttribute('src'); });
})();
