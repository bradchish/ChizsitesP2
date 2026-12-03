/* chizsites - small, dependency-free script */
(function () {
  var d = document, root = d.documentElement;
  root.classList.remove('no-js'); root.classList.add('js');

  // Mobile menu
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Scroll reveal
  var items = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    items.forEach(function (el) { io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add('in'); }); }

  // Reviews
  var list = d.getElementById('reviews-list');
  if (list) {
    var rs = window.CHIZ_REVIEWS || [], link = window.CHIZ_REVIEW_LINK || 'https://www.google.com/search?q=chizsites+coffs+harbour';
    var cta = d.getElementById('review-link'); if (cta) cta.href = link;
    if (!rs.length) {
      list.innerHTML = '<div class="empty-reviews"><p><strong>Reviews are on their way.</strong></p><p class="note">Worked with chizsites? We would love to hear how it went.</p></div>';
    } else {
      rs.forEach(function (r) {
        var n = Math.max(1, Math.min(5, +r.stars || 5)), a = d.createElement('article');
        a.className = 'card review reveal in';
        var s = d.createElement('div'); s.className = 'stars'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' out of 5 stars');
        s.textContent = '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
        var p = d.createElement('p'); p.textContent = r.text;
        var f = d.createElement('footer'); f.textContent = r.name + (r.date ? ' \u00B7 ' + r.date : '') + ' \u00B7 Google review';
        a.appendChild(s); a.appendChild(p); a.appendChild(f); list.appendChild(a);
      });
    }
  }

  // YouTube click-to-load (no tracking until played)
  d.querySelectorAll('[data-yt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = d.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = b.getAttribute('data-title') || 'Video';
      f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      b.replaceWith(f); f.focus();
    });
  });

  // Quote form: send to Netlify without leaving the page, then show thank-you
  var form = d.getElementById('quote-form');
  if (form && window.fetch) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = d.getElementById('quote-error'), sub = form.querySelector('button[type=submit]');
      err.classList.remove('show'); sub.disabled = true; sub.textContent = 'Sending\u2026';
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString() })
        .then(function (r) {
          if (!r.ok) throw new Error('bad');
          form.hidden = true;
          var t = d.getElementById('quote-thanks'); t.classList.add('show'); t.focus();
        })
        .catch(function () {
          err.classList.add('show'); sub.disabled = false; sub.textContent = 'Send my free quote request';
        });
    });
  }

  // Pay page (no cart: one amount, paid through Stripe Checkout)
  var pform = d.getElementById('pay-form');
  if (pform) {
    var q = new URLSearchParams(location.search).get('status'), msg = d.getElementById('pay-msg');
    if (q === 'success') { msg.className = 'banner ok'; msg.textContent = 'Payment received. Thank you! A receipt is on its way from Stripe, and we will be in touch shortly.'; }
    if (q === 'cancelled') { msg.className = 'banner warn'; msg.textContent = 'Payment cancelled. Nothing was charged. You can try again below.'; }
    pform.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = d.getElementById('pay-error'), btn = d.getElementById('pay-btn'); err.classList.remove('show');
      if (!pform.checkValidity()) { pform.reportValidity(); return; }
      btn.disabled = true; btn.textContent = 'Taking you to Stripe\u2026';
      var f = new FormData(pform);
      fetch('/.netlify/functions/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.get('name'), email: f.get('email'), reference: f.get('reference'), amount: f.get('amount') }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Error'); return j; }); })
        .then(function (j) { location.href = j.url; })
        .catch(function (e) { err.textContent = 'Sorry, checkout could not start (' + e.message + '). Please call 0490 095 333 and we will sort it out.'; err.classList.add('show'); btn.disabled = false; btn.textContent = 'Continue to secure payment'; });
    });
  }
})();
