/* =========================================================
   .Tori — interactions
   - smooth section scrolling from the nav
   - Works & Trials lists rendered from js/projects.js
   - record-crate preview: hovering a title pulls its sleeve out of the
     crate, then turns it to face you and fills the circle
   - soft page transitions into project pages
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  doc.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var BASE = body.getAttribute('data-base') || '';      // '' on index, '../' inside /projects
  var DATA = window.TORI_PROJECTS || { works: [], trials: [] };
  var ALL = DATA.works.concat(DATA.trials);

  /* ---------------------------------------------------------
     helpers
     --------------------------------------------------------- */
  function isPlaceholder(link) {
    return window.TORI_isPlaceholderLink ? window.TORI_isPlaceholderLink(link) : !link;
  }
  function hrefFor(p) {
    return isPlaceholder(p.link) ? BASE + 'projects/' + p.slug + '.html' : p.link;
  }
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------------------------------------------------
     smooth scrolling (nav → sections)
     --------------------------------------------------------- */
  function easeInOutQuart(t) { return t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }

  var scrollRAF = null;
  function scrollToY(y) {
    var start = window.pageYOffset;
    var max = doc.documentElement.scrollHeight - window.innerHeight;
    var end = clamp(y, 0, max);
    var dist = end - start;
    if (reduceMotion || Math.abs(dist) < 2) { window.scrollTo(0, end); return; }
    var dur = clamp(Math.abs(dist) * 0.55, 650, 1400);
    var t0 = null;
    cancelAnimationFrame(scrollRAF);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = clamp((ts - t0) / dur, 0, 1);
      window.scrollTo(0, start + dist * easeInOutQuart(p));
      if (p < 1) scrollRAF = requestAnimationFrame(step);
    }
    scrollRAF = requestAnimationFrame(step);
  }
  // user input interrupts an in-flight scroll
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { cancelAnimationFrame(scrollRAF); }, { passive: true });
  });

  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-scroll]');
    if (!a) return;
    var hash = a.hash;
    var target = hash && doc.getElementById(hash.slice(1));
    if (!target) return;           // link to another page's section → normal navigation
    e.preventDefault();
    var y = hash === '#top' ? 0 : target.getBoundingClientRect().top + window.pageYOffset;
    scrollToY(y);
    if (history.replaceState) history.replaceState(null, '', hash === '#top' ? location.pathname : hash);
  });

  // arriving with a hash (e.g. from a project page) → glide to it
  window.addEventListener('load', function () {
    if (!location.hash) return;
    var t = doc.getElementById(location.hash.slice(1));
    if (!t) return;
    window.scrollTo(0, 0);
    setTimeout(function () { scrollToY(t.getBoundingClientRect().top + window.pageYOffset); }, 250);
  });

  // nav state follows the section in view
  var navLinks = [].slice.call(doc.querySelectorAll('.nav a[href*="#"]'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.hash.slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = byId[en.target.id];
        if (a) a.classList.toggle('is-active', en.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = doc.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------------------------------------------------------
     hero wordmark: leans toward the cursor with a little perspective
     --------------------------------------------------------- */
  (function () {
    var mark = doc.querySelector('.wordmark--hero .wordmark__svg');
    if (!mark || reduceMotion || !canHover) return;
    var TILT_X = 16, TILT_Y = 22, SHIFT = 14;    // degrees / px at the screen edges
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, visible = true;
    function frame() {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      mark.style.transform =
        'translate3d(' + (cx * SHIFT).toFixed(2) + 'px,' + (cy * SHIFT * 0.6).toFixed(2) + 'px,0) ' +
        'rotateX(' + (-cy * TILT_X).toFixed(2) + 'deg) rotateY(' + (cx * TILT_Y).toFixed(2) + 'deg)';
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005) raf = requestAnimationFrame(frame);
      else raf = null;
    }
    function aim(x, y) {
      tx = x; ty = y;
      if (!raf && visible) raf = requestAnimationFrame(frame);
    }
    window.addEventListener('pointermove', function (e) {
      aim(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
    }, { passive: true });
    doc.documentElement.addEventListener('pointerleave', function () { aim(0, 0); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (!visible) aim(0, 0); })
        .observe(mark);
    }
  })();

  /* ---------------------------------------------------------
     page transitions
     --------------------------------------------------------- */
  function leaveTo(url) {
    if (reduceMotion) { location.href = url; return; }
    body.classList.add('is-leaving');
    setTimeout(function () { location.href = url; }, 430);
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-transition]');
    if (!a || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    leaveTo(a.href);
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) body.classList.remove('is-leaving');
  });
  requestAnimationFrame(function () { body.classList.remove('is-loading'); });

  /* ---------------------------------------------------------
     sleeves (shared by the crate and project covers)
     --------------------------------------------------------- */
  // tones for sleeves that don't have a cover image yet
  var PALETTE = [
    ['#2c3831', '#fffbfb'], ['#c9bfa8', '#2c3831'], ['#7b8a76', '#fffbfb'], ['#a4583a', '#fffbfb'],
    ['#e6e1d6', '#2c3831'], ['#3e5566', '#fffbfb'], ['#9aa6ad', '#2c3831'], ['#584848', '#fffbfb'],
    ['#b8925f', '#2c3831'], ['#4f6457', '#fffbfb']
  ];
  function buildSleeve(p, i) {
    if (i == null) i = ALL.indexOf(p);
    var s = el('div', 'sleeve' + (p.cover ? '' : ' sleeve--type'));
    if (!p.cover) {
      var tone = PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
      s.style.setProperty('--sleeve', tone[0]);
      s.style.setProperty('--sleeve-ink', tone[1]);
    }
    var face = el('div', 'sleeve__face');
    if (p.cover) {
      face.style.backgroundImage = 'url("' + BASE + p.cover + '")';
      // cover missing on disk → fall back to the typographic sleeve
      var probe = new Image();
      probe.onerror = function () {
        face.style.backgroundImage = '';
        s.classList.add('sleeve--type');
        var tone = PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
        s.style.setProperty('--sleeve', tone[0]);
        s.style.setProperty('--sleeve-ink', tone[1]);
        face.appendChild(el('div', 'sleeve__title', p.title));
        var m2 = el('div', 'sleeve__meta');
        m2.appendChild(el('span', '', p.date));
        m2.appendChild(el('span', '', '/' + p.category));
        face.appendChild(m2);
      };
      probe.src = BASE + p.cover;
    } else {
      face.appendChild(el('div', 'sleeve__title', p.title));
      var meta = el('div', 'sleeve__meta');
      meta.appendChild(el('span', '', p.date));
      meta.appendChild(el('span', '', '/' + p.category));
      face.appendChild(meta);
    }
    s.appendChild(face);
    s.appendChild(el('div', 'sleeve__shade'));
    return s;
  }
  window.TORI_buildSleeve = buildSleeve;

  /* ---------------------------------------------------------
     caption under the crate
     --------------------------------------------------------- */
  function captionLines(p) {
    var lines = [p.title, ' /' + p.category];
    if (p.tag) lines.push(' /' + p.tag);
    return lines;
  }

  // Three fixed line slots. Each change rolls the old text up and the new
  // text in, in place; a change that arrives mid-roll snaps the previous
  // roll to its end first, so lines never pile up.
  function Caption(node, initial) {
    this.node = node;
    this.current = null;
    this.slots = [];
    if (!node) return;
    node.textContent = '';
    for (var i = 0; i < 3; i++) {
      var slot = el('span', 'caption__line');
      node.appendChild(slot);
      this.slots.push(slot);
    }
    this.set(initial, true);
  }
  Caption.prototype.set = function (p, instant) {
    // p = null clears the caption (nothing hovered)
    var key = p ? p.slug : null;
    if (!this.node || this.current === key) return;
    this.current = key;
    var lines = p ? captionLines(p) : [];
    var animate = !instant && !reduceMotion && !!this.node.animate;
    var ease = 'cubic-bezier(.19,1,.22,1)';

    this.slots.forEach(function (slot, i) {
      var text = lines[i] || '';
      var kids = [].slice.call(slot.children);
      var cur = kids[kids.length - 1] || null;
      // settle anything still rolling: keep only the latest line, in place
      kids.forEach(function (k) {
        if (k.getAnimations) k.getAnimations().forEach(function (a) { a.cancel(); });
        if (k !== cur) k.remove();
      });
      if (cur && cur.textContent === text) return;

      var next = el('span', '', text);
      slot.appendChild(next);
      if (!animate) { if (cur) cur.remove(); return; }

      var delay = i * 40;
      if (cur) {
        var out = cur.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }],
          { duration: 460, delay: delay, easing: ease, fill: 'forwards' });
        out.onfinish = function () { if (cur.parentNode) cur.remove(); };
      }
      next.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 560, delay: delay + 40, easing: ease, fill: 'backwards' });
    });
  };

  /* ---------------------------------------------------------
     record crate — one square sleeve per project, isometric
     Hovering a title splits the crate around that record and lifts it
     out; moving to the next title drops the previous record onto the
     front pile and lifts the next one.
     --------------------------------------------------------- */
  // camera + scene origin — keep in sync with .crate__scene in style.css
  var CAM_X = -30, CAM_Y = -50, SCENE_X = 0.49, SCENE_Y = 0.68;

  var CRATE = {
    size: 0.30,     // sleeve edge, as a fraction of the circle
    gap: 0.024,     // spacing between sleeves
    split: 0.12,    // how far the two piles part
    lift: 0.15,     // how high the chosen sleeve rises
    grow: 1.3       // and how much it grows
  };

  function Crate(root, captionNode) {
    var self = this;
    this.root = root;
    this.scene = root.querySelector('[data-scene]');
    this.shadow = root.querySelector('[data-shadow]');
    this.caption = new Caption(captionNode, null);
    this.active = -1;
    this.cards = ALL.map(function (p, i) {
      var s = buildSleeve(p, i);
      s.classList.add('crate__sleeve');
      self.scene.appendChild(s);
      return s;
    });
    this.layout();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { self.layout(); }, 120); });
  }

  Crate.prototype.layout = function () {
    var S = this.root.clientWidth;
    var W = S * CRATE.size;
    this.S = S; this.W = W;
    this.cards.forEach(function (c) {
      c.style.width = W + 'px';
      c.style.height = W + 'px';
      c.style.left = (-W / 2) + 'px';
      c.style.top = (-W) + 'px';
    });
    if (this.shadow) {
      var len = (ALL.length - 1) * CRATE.gap * S + 2 * CRATE.split * S + W * 0.6;
      this.shadow.style.width = (W * 1.25) + 'px';
      this.shadow.style.height = len + 'px';
      this.shadow.style.left = (-W * 0.625) + 'px';
      this.shadow.style.top = (-len / 2) + 'px';
    }
    this.apply(true);
  };

  // Every pose uses the same transform list so the browser interpolates each
  // part (move, turn, scale) on its own — that keeps the motion smooth.
  Crate.prototype.pose = function (j) {
    var S = this.S, a = this.active, n = ALL.length;
    var z = ((n - 1) / 2 - j) * CRATE.gap * S;        // index 0 sits at the front
    var y = 0, sc = 1;
    if (this.filling && j === a) {
      // turn to face the viewer (undo the camera) and cover the circle
      var k = (S * 1.04) / this.W;
      var tx = (0.5 - SCENE_X) * S;
      var ty = (0.5 - SCENE_Y) * S + (k * this.W) / 2;
      return 'translate3d(0px,0px,0px) rotateY(' + (-CAM_Y) + 'deg) rotateX(' + (-CAM_X) + 'deg) ' +
             'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,' + S.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
    }
    if (a >= 0) {
      if (j < a) z += CRATE.split * S;
      else if (j > a) z -= CRATE.split * S;
      else { y = -CRATE.lift * S; sc = CRATE.grow; }
    }
    return 'translate3d(0px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(0deg) rotateX(0deg) ' +
           'translate3d(0px,0px,0px) scale(' + sc + ')';
  };

  Crate.prototype.apply = function (instant) {
    var self = this, a = this.active;
    this.cards.forEach(function (c, j) {
      var d = a < 0 ? Math.abs(j - (ALL.length - 1) / 2) : Math.abs(j - a);
      c.style.transitionDelay = instant || reduceMotion ? '0ms' : Math.min(d * 16, 160) + 'ms';
      if (instant) c.style.transition = 'none';
      c.style.transform = self.pose(j);
      c.classList.toggle('is-lifted', j === a);
      if (instant) { void c.offsetWidth; c.style.transition = ''; }
    });
    this.root.classList.toggle('is-open', a >= 0);
  };

  // clicked: the lifted record takes over the circle, then we leave
  Crate.prototype.fill = function (p) {
    this.locked = true;
    this.open(p, true);
    this.filling = true;
    this.root.classList.add('is-filling');
    this.apply(false);
  };

  Crate.prototype.reset = function () {
    this.locked = false;
    this.filling = false;
    this.root.classList.remove('is-filling');
    this.active = -1;
    this.caption.set(null, true);
    this.apply(true);
  };

  Crate.prototype.open = function (p, force) {
    if (this.locked && !force) return;
    var i = ALL.indexOf(p);
    if (i < 0 || i === this.active) return;
    this.active = i;
    this.caption.set(p);
    this.apply(false);
  };

  Crate.prototype.close = function () {
    if (this.active < 0 || this.locked) return;
    this.active = -1;
    this.caption.set(null);
    this.apply(false);
  };

  /* ---------------------------------------------------------
     lists
     --------------------------------------------------------- */
  function renderRow(p) {
    var li = el('li');
    var a = el('a', 'row');
    var external = !isPlaceholder(p.link);
    a.href = hrefFor(p);
    a.setAttribute('data-slug', p.slug);
    if (external) { a.target = '_blank'; a.rel = 'noopener'; }
    else a.setAttribute('data-transition', '');
    a.appendChild(el('span', 'row__date', p.date));
    var title = el('span', 'row__title');
    title.appendChild(el('span', 'row__line', p.title + ' /' + p.category));
    a.appendChild(title);
    var end = el('span', 'row__end');
    end.appendChild(el('span', 'row__arrow', '↗'));
    a.appendChild(end);
    a.setAttribute('aria-label', p.title + ', ' + p.category + ', ' + p.date + (external ? ' (opens in a new tab)' : ''));
    li.appendChild(a);
    return li;
  }

  var lists = doc.querySelectorAll('[data-list]');
  [].forEach.call(lists, function (ul) {
    var key = ul.getAttribute('data-list');
    (DATA[key] || []).forEach(function (p) { ul.appendChild(renderRow(p)); });
  });

  var crateNode = doc.querySelector('[data-crate]');
  var listsNode = doc.querySelector('.lists');
  if (crateNode && listsNode) {
    var crate = new Crate(crateNode, doc.querySelector('[data-caption]'));
    window.TORI_crate = crate;
    var bySlug = {};
    ALL.forEach(function (p) { bySlug[p.slug] = p; });

    var intent = null, leaveTimer = null;
    function activate(slug) {
      clearTimeout(leaveTimer);
      clearTimeout(intent);
      intent = setTimeout(function () {
        var p = bySlug[slug];
        if (p) crate.open(p);
        [].forEach.call(listsNode.querySelectorAll('.row'), function (r) {
          r.classList.toggle('is-current', r.getAttribute('data-slug') === slug);
        });
      }, crate.active >= 0 ? 45 : 20);
    }
    function deactivate(delay) {
      clearTimeout(intent);
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () {
        crate.close();
        [].forEach.call(listsNode.querySelectorAll('.row.is-current'), function (r) { r.classList.remove('is-current'); });
      }, delay);
    }

    if (canHover) {
      listsNode.addEventListener('pointerover', function (e) {
        var row = e.target.closest('.row');
        if (row) activate(row.getAttribute('data-slug'));
      });
      listsNode.addEventListener('pointerleave', function () { deactivate(140); });
    }
    listsNode.addEventListener('focusin', function (e) {
      var row = e.target.closest('.row');
      if (row) activate(row.getAttribute('data-slug'));
    });
    listsNode.addEventListener('focusout', function (e) {
      if (!listsNode.contains(e.relatedTarget)) deactivate(60);
    });

    // click → the record fills the circle, then the page glides to the project
    listsNode.addEventListener('click', function (e) {
      var row = e.target.closest('.row[data-transition]');
      if (!row || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      clearTimeout(leaveTimer); clearTimeout(intent);
      if (crate.locked) return;
      var href = row.href;
      row.classList.add('is-current');
      crate.fill(bySlug[row.getAttribute('data-slug')]);
      setTimeout(function () { leaveTo(href); }, reduceMotion ? 0 : 1000);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        crate.reset();
        [].forEach.call(listsNode.querySelectorAll('.row.is-current'), function (r) { r.classList.remove('is-current'); });
      }
    });

    // warm image cache once idle
    var warm = function () { ALL.forEach(function (p) { if (p.cover) { var i = new Image(); i.src = BASE + p.cover; } }); };
    if ('requestIdleCallback' in window) requestIdleCallback(warm); else setTimeout(warm, 1200);
  }

  /* ---------------------------------------------------------
     project pages: cover + reveal on scroll
     --------------------------------------------------------- */
  [].forEach.call(doc.querySelectorAll('[data-cover]'), function (node) {
    var p = null;
    ALL.forEach(function (x) { if (x.slug === node.getAttribute('data-cover')) p = x; });
    if (p) node.appendChild(buildSleeve(p));
  });

  [].forEach.call(doc.querySelectorAll('[data-more]'), function (ul) {
    var current = ul.getAttribute('data-more');
    var idx = -1;
    ALL.forEach(function (x, i) { if (x.slug === current) idx = i; });
    var picks = [];
    for (var i = 1; picks.length < 3 && i < ALL.length; i++) picks.push(ALL[(idx + i) % ALL.length]);
    picks.forEach(function (p) { ul.appendChild(renderRow(p)); });
  });

  // story images fade in once decoded
  [].forEach.call(doc.querySelectorAll('.story__img img'), function (img) {
    if (img.complete && img.naturalWidth) img.classList.add('is-loaded');
    else img.addEventListener('load', function () { img.classList.add('is-loaded'); });
  });

  var reveals = doc.querySelectorAll('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window && !reduceMotion) {
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      [].forEach.call(reveals, function (r) { rio.observe(r); });
    } else {
      [].forEach.call(reveals, function (r) { r.classList.add('is-in'); });
    }
  }
})();
