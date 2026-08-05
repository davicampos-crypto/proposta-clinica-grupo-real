/* =====================================================================
   CLÍNICA GRUPO REAL — js/main.js
   Sem dependências. Anima apenas transform e opacity.
   Respeita prefers-reduced-motion em todas as rotinas.
   ===================================================================== */
(function () {
  'use strict';

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineHoverMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduce = reduceMQ.matches;

  var head = document.querySelector('.site-head');
  var progressBar = document.querySelector('.progress-bar');
  var nav = document.getElementById('nav-principal');
  var burger = document.querySelector('.burger');
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];
  var fan = document.querySelector('.hero-fan');
  var instMark = document.querySelector('.inst-mark');

  /* ------------------------------------------------------------------
     1. MENU MOBILE
     ------------------------------------------------------------------ */
  navLinks.forEach(function (a, i) { a.style.setProperty('--n', i); });

  function setMenu(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      var first = nav.querySelector('a');
      if (first) { window.setTimeout(function () { first.focus(); }, 220); }
    }
  }

  if (burger) {
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
  }

  navLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) { setMenu(false); }
    });
  });

  /* Fecha ao tocar no fundo do painel (fora da coluna de links) */
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target === nav && nav.classList.contains('is-open')) {
        setMenu(false);
        if (burger) burger.focus();
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) {
      setMenu(false);
      if (burger) burger.focus();
    }
  });

  /* Fecha o menu ao voltar para o desktop */
  var wideMQ = window.matchMedia('(min-width: 1081px)');
  function onWide(e) { if (e.matches) { setMenu(false); } }
  if (wideMQ.addEventListener) { wideMQ.addEventListener('change', onWide); }
  else if (wideMQ.addListener) { wideMQ.addListener(onWide); }

  /* ------------------------------------------------------------------
     2. ROLAGEM — header fixo, filete de progresso, parallax e scroll-spy
        (animação dirigida pela rolagem, com throttle de requestAnimationFrame)
     ------------------------------------------------------------------ */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var ticking = false;
  var lastActive = null;

  function readScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var docH = document.documentElement.scrollHeight - window.innerHeight;

    if (head) { head.classList.toggle('is-stuck', y > 12); }

    if (progressBar) {
      var p = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      progressBar.style.setProperty('--p', p.toFixed(4));
    }

    if (!reduce) {
      if (fan) {
        var heroH = window.innerHeight;
        var k = Math.min(1, y / (heroH || 1));
        fan.style.setProperty('--fan-y', (k * 96).toFixed(2) + 'px');
      }
      if (instMark) {
        var r = instMark.getBoundingClientRect();
        var mid = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        instMark.style.setProperty('--mark-y', (mid * -54).toFixed(2) + 'px');
      }
    }

    /* scroll-spy */
    var probe = y + (window.innerHeight * 0.32);
    var current = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) { current = sections[i].id; }
    }
    if (current !== lastActive) {
      lastActive = current;
      navLinks.forEach(function (a) {
        var target = a.getAttribute('href');
        if (target && target.charAt(0) === '#' && target.slice(1) === current) {
          a.setAttribute('aria-current', 'true');
        } else {
          a.removeAttribute('aria-current');
        }
      });
    }
    ticking = false;
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(readScroll); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  readScroll();

  /* ------------------------------------------------------------------
     3. REVELAÇÃO AO ROLAR — IntersectionObserver com escalonamento
     ------------------------------------------------------------------ */
  var revealables = document.querySelectorAll('.rv, .rv-rule, .rv-mask');

  if (!('IntersectionObserver' in window) || reduce) {
    Array.prototype.forEach.call(revealables, function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(revealables, function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     4. PEÇA EXPOSTA — inclinação 3D leve no ponteiro (só em telas com hover)
     ------------------------------------------------------------------ */
  if (fineHoverMQ.matches && !reduce) {
    var pieces = document.querySelectorAll('.piece');
    Array.prototype.forEach.call(pieces, function (piece) {
      var frame = piece.querySelector('.piece-frame');
      if (!frame) return;
      var raf = null;
      var pending = null;

      function apply() {
        raf = null;
        if (!pending) return;
        piece.style.setProperty('--rx', pending.rx.toFixed(2) + 'deg');
        piece.style.setProperty('--ry', pending.ry.toFixed(2) + 'deg');
      }

      piece.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = frame.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        pending = { rx: -ny * 4.2, ry: nx * 4.2 };
        if (!raf) { raf = window.requestAnimationFrame(apply); }
      });

      piece.addEventListener('pointerleave', function () {
        pending = { rx: 0, ry: 0 };
        if (!raf) { raf = window.requestAnimationFrame(apply); }
      });
    });
  }

  /* ------------------------------------------------------------------
     5. FORMULÁRIO — validação e composição da mensagem
     ------------------------------------------------------------------ */
  var WA = 'https://wa.me/5533998726940';
  var form = document.getElementById('form-contato');
  var done = document.getElementById('form-done');
  var doneText = document.getElementById('form-done-text');
  var waBtn = document.getElementById('form-wa');
  var again = document.getElementById('form-again');

  function fieldOf(input) { return input.closest ? input.closest('.field') : input.parentNode; }

  function mark(input, ok) {
    var f = fieldOf(input);
    if (!f) return;
    f.classList.toggle('is-invalid', !ok);
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
  }

  var rules = {
    'f-nome': function (v) { return v.trim().length >= 5 && v.trim().indexOf(' ') > 0; },
    'f-email': function (v) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()); },
    'f-tel': function (v) { return (v.replace(/\D/g, '')).length >= 10; },
    'f-servico': function (v) { return v.trim() !== ''; },
    'f-msg': function (v) { return v.trim().length >= 10; }
  };

  if (form) {
    Object.keys(rules).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('blur', function () { mark(el, rules[id](el.value)); });
      el.addEventListener('input', function () {
        var f = fieldOf(el);
        if (f && f.classList.contains('is-invalid') && rules[id](el.value)) { mark(el, true); }
      });
      el.addEventListener('change', function () {
        var f = fieldOf(el);
        if (f && f.classList.contains('is-invalid') && rules[id](el.value)) { mark(el, true); }
      });
    });

    var check = document.getElementById('f-ok');
    if (check) {
      check.addEventListener('change', function () { if (check.checked) { mark(check, true); } });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;

      Object.keys(rules).forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var ok = rules[id](el.value);
        mark(el, ok);
        if (!ok && !firstBad) { firstBad = el; }
      });

      if (check) {
        var okCheck = check.checked;
        mark(check, okCheck);
        if (!okCheck && !firstBad) { firstBad = check; }
      }

      if (firstBad) { firstBad.focus(); return; }

      var nome = document.getElementById('f-nome').value.trim();
      var email = document.getElementById('f-email').value.trim();
      var tel = document.getElementById('f-tel').value.trim();
      var servico = document.getElementById('f-servico').value;
      var msg = document.getElementById('f-msg').value.trim();

      var texto =
        'Olá! Meu nome é ' + nome + '.\n' +
        'Interesse: ' + servico + '.\n' +
        'Mensagem: ' + msg + '\n' +
        'Telefone/WhatsApp: ' + tel + '\n' +
        'E-mail: ' + email;

      if (waBtn) { waBtn.setAttribute('href', WA + '?text=' + encodeURIComponent(texto)); }
      if (doneText) {
        doneText.textContent = 'Obrigado, ' + nome.split(' ')[0] +
          '. Sua mensagem sobre ' + servico.toLowerCase() +
          ' está pronta — o botão abaixo abre o WhatsApp da clínica já com o texto escrito.';
      }

      form.hidden = true;
      if (done) {
        done.hidden = false;
        var h = done.querySelector('h4');
        if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
      }
    });
  }

  if (again) {
    again.addEventListener('click', function () {
      if (done) done.hidden = true;
      if (form) {
        form.reset();
        form.hidden = false;
        Array.prototype.forEach.call(form.querySelectorAll('.field'), function (f) {
          f.classList.remove('is-invalid');
        });
        Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) {
          el.removeAttribute('aria-invalid');
        });
        var n = document.getElementById('f-nome');
        if (n) n.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     6. DETALHE — varredura de latão no wordmark do rodapé
     ------------------------------------------------------------------ */
  var footMark = document.getElementById('foot-mark');
  var footWord = document.getElementById('foot-word');
  if (footMark && footWord) {
    footMark.addEventListener('click', function () {
      if (reduce) return;
      footWord.classList.remove('is-flash');
      void footWord.offsetWidth;
      footWord.classList.add('is-flash');
      window.setTimeout(function () { footWord.classList.remove('is-flash'); }, 2400);
    });
  }

  /* ------------------------------------------------------------------
     7. Mudança de preferência de movimento em tempo real
     ------------------------------------------------------------------ */
  function onReduce(e) {
    reduce = e.matches;
    if (reduce) {
      Array.prototype.forEach.call(document.querySelectorAll('.rv, .rv-rule, .rv-mask'), function (el) {
        el.classList.add('in');
      });
      if (fan) fan.style.setProperty('--fan-y', '0px');
      if (instMark) instMark.style.setProperty('--mark-y', '0px');
    }
  }
  if (reduceMQ.addEventListener) { reduceMQ.addEventListener('change', onReduce); }
  else if (reduceMQ.addListener) { reduceMQ.addListener(onReduce); }

})();
