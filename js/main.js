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
  // The record crate, its caption and the phone hint keep their motion even with
  // the system's Reduce Motion setting on: they only move when you ask them to
  // (hover, swipe, tap). Set this to true to make them snap instead.
  var crateStill = false;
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
  var THUMBS = 'assets/projects/covers/sm/';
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
      // sleeves use a small square copy of the cover (covers/sm/<slug>.jpg) so
      // phones don't have to hold fifteen full-size images in 3D at once;
      // without one, the full cover is used
      var srcs = [THUMBS + p.slug + '.jpg', p.cover];
      var probe = new Image();
      probe.onload = function () { face.style.backgroundImage = 'url("' + probe.src + '")'; };
      probe.onerror = function () {
        if (srcs.length) { probe.src = BASE + srcs.shift(); return; }
        // cover missing on disk → fall back to the typographic sleeve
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
      probe.src = BASE + srcs.shift();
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
  var phone = window.matchMedia('(max-width: 820px)');
  // under the crate: "title /category" on desktop; on a phone the list is
  // gone, so the date leads and the category sits under the title
  function captionLines(p) {
    if (phone.matches) {
      var pad = new Array(p.date.length + 3).join(' ');
      return [p.date + '   ' + p.title, pad + '/' + p.category].concat(p.tag ? [pad + '/' + p.tag] : []);
    }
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
    var animate = !instant && !crateStill && !!this.node.animate;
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
     record crate — one square sleeve per project, fanned in a
     perspective cascade. Hovering a title opens a gap around that
     sleeve and lifts it toward you; moving to the next title drops the
     previous one back and lifts the next.
     --------------------------------------------------------- */
  // scene origin inside the circle (fractions) — keep in sync with .crate__scene
  var SCENE_X = 0.5, SCENE_Y = 0.5;

  var CRATE = {
    zoom: 0.92,     // the whole crate, scaled inside the circle…
    shift: -0.02,    // …and moved down by this much (fraction of the circle)
    size: 0.5,      // sleeve edge, as a fraction of the circle
    tilt: -64,      // sleeves lean toward you: top edge nearer and wider (deg)
    gapY: 0.027,    // vertical step between sleeves
    gapZ: 0.075,    // depth step (front ones bigger, back ones smaller)
    front: 0.56,    // where the front sleeve's bottom edge sits (below the centre)
    // when a sleeve is chosen the crate parts completely:
    backTop: 0.34,  // the sleeves behind it gather at the top (bottom edge of the nearest one)…
    backZ: 0.45,    // …and are pushed this much further away, so perspective shrinks them
    frontTop: 0.84, // the sleeves in front of it drop to the bottom of the circle in one go —
                    // low enough that the chosen sleeve never swings through their top edges
    sepY: 0.55,     // beat 1: the chosen sleeve waits alone in the gap, still at its own depth (bottom edge)
    midY: 0.46,     // beat 2: then it is pulled up out of the crate, still tilted (bottom edge)…
    pullZ: 0,       // …brought up to the front of the crate (depth, 0 = front sleeve)…
    pullGrow: 1.0,  // …at this size
    show: 0.52,     // phase 2: it turns to face you at this width (fraction of the circle)
    showY: 0.50,    // …centred in the circle
    nearZ: 0.90,    // how far in front of the crate the held-up sleeve floats
    part: 320,      // ms into beat 1 (the crate parting) when the pull takes over — before it has quite settled, so the two run together
    phase1: 360     // ms from the start of the pull until it turns to face you (just before the .5s pull ends)
  };

  function Crate(root, captionNode) {
    var self = this;
    this.root = root;
    this.scene = root.querySelector('[data-scene]');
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
    // the whole crate sits a little lower and smaller in the circle, so
    // nothing leaves the circle while sleeves are pulled out and held up
    this.scene.style.transform = 'translateY(' + (CRATE.shift * S).toFixed(1) + 'px) scale(' + CRATE.zoom + ')';
    this.cards.forEach(function (c, j) {
      c.style.width = W + 'px';
      c.style.height = W + 'px';
      c.style.left = (-W / 2) + 'px';
      c.style.top = (-W) + 'px';
      c.style.zIndex = ALL.length - j;
    });
    this.apply(true);
  };

  // Every pose uses the same transform list so the browser interpolates each
  // part (move, turn, scale) on its own — that keeps the motion smooth.
  function tf(y, z, rx, sc) {
    return 'translate3d(0px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(0deg) rotateX(' + rx + 'deg) ' +
           'translate3d(0px,0px,0px) scale(' + sc.toFixed(3) + ')';
  }

  Crate.prototype.pose = function (j) {
    var S = this.S, W = this.W, a = this.active;
    var k;
    if (this.filling && j === a) {                  // clicked: cover the circle (undoing shift/zoom)
      k = (S * 1.04) / (W * CRATE.zoom);
      return near((k * W) / 2 - (CRATE.shift * S) / CRATE.zoom, k, W, S);
    }
    if (a < 0) {                                    // resting crate; index 0 is the front sleeve
      return tf(CRATE.front * S - j * CRATE.gapY * S, -j * CRATE.gapZ * S, CRATE.tilt, 1);
    }
    var c = SCENE_Y * S;                            // scene origin, in circle px
    // every sleeve keeps the depth it has in the resting crate, so the piles
    // only slide apart — nothing grows or shrinks while they part
    var z = -j * CRATE.gapZ * S;
    if (j > a) {                                    // behind: gathered at the top, further away
      return tf(CRATE.backTop * S - c - (j - a - 1) * CRATE.gapY * 0.6 * S,
                z - CRATE.backZ * S, CRATE.tilt, 1);
    }
    if (j < a) {                                    // in front: dropped to the bottom
      return tf(CRATE.frontTop * S - c + (a - 1 - j) * CRATE.gapY * S,
                z, CRATE.tilt, 1);
    }
    if (this.phase === 0) return tf(CRATE.sepY * S - c, z, CRATE.tilt, 1);
    if (this.phase === 1) return tf(CRATE.midY * S - c, CRATE.pullZ * S, CRATE.tilt, CRATE.pullGrow);
    k = (CRATE.show * S) / W;                       // phase 2: square, facing you, centred
    return near((CRATE.showY - SCENE_Y) * S + (k * W) / 2, k, W, S);
  };

  // A flat sleeve held up to the eye sits well in front of the whole crate
  // (so the depth sorting always puts it on top), with its position and scale
  // corrected so it still looks exactly as big and as centred as asked.
  var PERSP = 1000, ORIGIN_Y = -40;                 // keep in step with .crate__scene
  function near(y, k, W, S) {
    var z = CRATE.nearZ * S, f = (PERSP - z) / PERSP;
    // sleeves pivot on their bottom edge, so moving that edge along the line
    // of sight (and shrinking by the same factor) leaves the picture unchanged
    return tf(ORIGIN_Y + (y - ORIGIN_Y) * f, z, 0, k * f);
  }

  Crate.prototype.apply = function (instant) {
    var self = this, a = this.active;
    this.cards.forEach(function (c, j) {
      var d = a < 0 ? Math.abs(j - (ALL.length - 1) / 2) : Math.abs(j - a);
      // closing: a soft ripple from the middle; opening: everything parts together
      c.style.transitionDelay = instant || crateStill || a >= 0 ? '0ms' : Math.min(d * 16, 160) + 'ms';
      if (instant) c.style.transition = 'none';
      c.style.transform = self.pose(j);
      // the chosen sleeve starts a beat after the crate begins to part
      if (j === a) c.style.transitionDelay = '0ms';
      c.classList.toggle('is-lifted', j === a);
      c.classList.toggle('is-pulled', j === a && self.phase >= 1);
      c.classList.toggle('is-flat', j === a && self.phase === 2);
      if (instant) { void c.offsetWidth; c.style.transition = ''; }
    });
    this.root.classList.toggle('is-open', a >= 0);
    this.root.classList.toggle('is-focus', a >= 0 && this.phase === 2);
    this.restack(instant ? 0 : 1600);
    if (this.onApply) this.onApply();
  };

  // Sleeves are drawn in order rather than depth-sorted, so the order has to
  // follow them while they move: the wider a sleeve looks, the nearer it is,
  // so it goes on top (a sleeve on its way back stays in front until it has
  // shrunk back into the stack). The chosen sleeve is always on top. Re-sorting
  // every frame during a move keeps fast hovering from flipping layers.
  var DEPTH_SORTED = window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d');
  Crate.prototype.restack = function (ms) {
    var self = this;
    var until = performance.now() + ms;
    function sort() {
      var a = self.active;
      var order = self.cards.map(function (c, j) {
        var r = c.getBoundingClientRect();
        return { c: c, j: j, w: r.width, b: r.bottom };
      }).sort(function (p, q) { return (p.w - q.w) || (p.b - q.b) || (q.j - p.j); });
      order.forEach(function (o, rank) { o.c.style.zIndex = o.j === a ? 100 : rank + 1; });
    }
    if (DEPTH_SORTED) return;               // the browser sorts by real depth
    sort();
    this.restackUntil = Math.max(this.restackUntil || 0, until);
    if (this.restackRAF) return;            // a loop is already running; it now runs to the new deadline
    (function loop() {
      sort();
      if (performance.now() < self.restackUntil) self.restackRAF = requestAnimationFrame(loop);
      else self.restackRAF = null;
    })();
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

  // phases: 0 = waiting alone in the parted crate, 1 = pulled up, 2 = facing you.
  // hold: stay in phase 0 (a finger is still sliding through the crate);
  // settle() later runs the pull and the turn
  Crate.prototype.open = function (p, force, hold) {
    if (this.locked && !force) return;
    var i = ALL.indexOf(p);
    if (i < 0 || i === this.active) return;
    this.active = i;
    this.caption.set(p);
    if (this.onChange) this.onChange(p);
    clearTimeout(this.phaseTimer);
    this.phase = force ? 2 : 0;
    this.apply(false);
    if (!force && !hold) this.settle();
  };

  Crate.prototype.settle = function () {
    var self = this, i = this.active;
    if (i < 0 || this.phase === 2) return;
    clearTimeout(this.phaseTimer);
    function step(phase, wait, then) {
      self.phaseTimer = setTimeout(function () {
        if (self.active !== i) return;
        self.phase = phase;
        self.apply(false);
        if (then) then();
      }, crateStill ? 0 : wait);
    }
    if (this.phase === 0) step(1, CRATE.part, function () { step(2, CRATE.phase1); });
    else step(2, CRATE.phase1);
  };

  Crate.prototype.close = function () {
    if (this.active < 0 || this.locked) return;
    clearTimeout(this.phaseTimer);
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
      setTimeout(function () { leaveTo(href); }, crateStill ? 0 : 1000);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        crate.reset();
        [].forEach.call(listsNode.querySelectorAll('.row.is-current'), function (r) { r.classList.remove('is-current'); });
      }
    });

    /* ---------- phone: slide through the crate by hand ----------
       The list is hidden on a phone, so the crate becomes the menu. Dragging
       up and down on the circle flips one sleeve per STEP px: drag down and the
       sleeves fall toward you (further into the crate), drag up to go back. Let go and the sleeve turns to face you; once it has,
       tapping the circle or the caption opens the project. */
    var STEP = 34;
    var labelNode = doc.querySelector('[data-crate-label]');
    var hintNode = doc.querySelector('[data-crate-hint]');
    var captionNode = doc.querySelector('[data-caption]');
    var isWork = {};
    DATA.works.forEach(function (p) { isWork[p.slug] = true; });
    crate.onChange = function (p) {
      if (labelNode) labelNode.textContent = isWork[p.slug] ? 'Works' : 'Trials';
    };

    /* hint, top right: hidden while a finger is sliding; once a sleeve faces
       you it slowly alternates between "swipe" and "tap"; otherwise "swipe" */
    var HINT = { browse: 'Swipe up / down to browse', open: 'Tap to view project' };
    var HINT_HOLD = 2600, HINT_FADE = 600;       // ms each line stays / fade time (see .crate-hint)
    var hintShown = 'browse', hintCycle = null, hintFade = null, dragging = false;
    function showHint(key) {                     // fade out, swap, fade in
      if (!hintNode) return;
      clearTimeout(hintFade);
      if (key === hintShown && !hintNode.classList.contains('is-hidden')) return;
      hintNode.classList.add('is-hidden');
      hintFade = setTimeout(function () {
        hintShown = key;
        hintNode.textContent = HINT[key];
        hintNode.setAttribute('data-state', key);
        if (!dragging) hintNode.classList.remove('is-hidden');
      }, HINT_FADE);
    }
    function updateHint() {
      if (!hintNode) return;
      var open = crate.active >= 0 && crate.phase === 2 && !crate.filling;
      if (dragging) {
        clearInterval(hintCycle); hintCycle = null; clearTimeout(hintFade);
        hintNode.classList.add('is-hidden');
        return;
      }
      if (open) {
        if (!hintCycle) {
          showHint('open');
          hintCycle = setInterval(function () {
            showHint(hintShown === 'open' ? 'browse' : 'open');
          }, HINT_HOLD + HINT_FADE);
        }
      } else {
        clearInterval(hintCycle); hintCycle = null;
        showHint('browse');
      }
    }
    crate.onApply = updateHint;

    function go(p) {
      if (!p || crate.locked) return;
      var href = hrefFor(p);
      if (!isPlaceholder(p.link)) { window.open(href, '_blank', 'noopener'); return; }
      crate.fill(p);
      setTimeout(function () { leaveTo(href); }, crateStill ? 0 : 1000);
    }

    var drag = null;
    crateNode.addEventListener('pointerdown', function (e) {
      if (!phone.matches || crate.locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: Math.max(crate.active, 0), moved: false };
    });
    crateNode.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dy) < 8) return;
        drag.moved = true;
        dragging = true; updateHint();
        try { crateNode.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var i = clamp(drag.from + Math.round(dy / STEP), 0, ALL.length - 1);
      if (i !== crate.active) crate.open(ALL[i], false, true);
    });
    function endDrag(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      var tapped = !drag.moved && !cancelled;
      drag = null;
      if (dragging) { dragging = false; updateHint(); }
      if (tapped && crate.active >= 0 && crate.phase === 2) go(ALL[crate.active]);
      else crate.settle();
    }
    crateNode.addEventListener('pointerup', function (e) { endDrag(e, false); });
    crateNode.addEventListener('pointercancel', function (e) { endDrag(e, true); });

    if (captionNode) captionNode.addEventListener('click', function () {
      if (phone.matches && crate.active >= 0 && crate.phase === 2) go(ALL[crate.active]);
    });

    // on a phone the first record is already pulled out when the crate comes into view
    var seen = false;
    function wake() { if (phone.matches && seen && crate.active < 0 && !crate.locked) crate.open(ALL[0]); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting) { seen = true; wake(); } }, { threshold: 0.4 })
        .observe(crateNode);
    } else { seen = true; }
    function onPhoneChange() {
      // re-lay the caption for the new layout and open/close to match
      var p = crate.active >= 0 ? ALL[crate.active] : null;
      crate.caption.current = undefined;
      crate.caption.set(p, true);
      if (phone.matches) wake(); else crate.close();
    }
    if (phone.addEventListener) phone.addEventListener('change', onPhoneChange);
    else if (phone.addListener) phone.addListener(onPhoneChange);
    wake();

    // warm image cache once idle
    var warm = function () { ALL.forEach(function (p) { if (p.cover && !phone.matches) { var i = new Image(); i.src = BASE + p.cover; } }); };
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
