/* YouTube AI Automation System — landing interactions
   Three.js hero scene + GSAP ScrollTrigger reveals, each with a graceful fallback. */
(function () {
  "use strict";
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Reveal animations (GSAP if available, else IntersectionObserver) ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (!reducedMotion && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    revealEls.forEach(function (el) {
      gsap.from(el, {
        opacity: 0,
        y: 38,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });
  } else if (!reducedMotion && "IntersectionObserver" in window) {
    revealEls.forEach(function (el) { el.classList.add("pre"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }
  /* No JS animation path: elements simply stay visible (no .pre class). */

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll("[data-count]");
  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reducedMotion) { el.textContent = target.toLocaleString("en-US"); return; }
    var duration = 1600, start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- 3D tilt cards (desktop fine pointer only) ---------- */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      var raf = null;
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          var base = card.classList.contains("price-card-featured") && window.innerWidth > 1020
            ? "translateY(-14px) " : "";
          card.style.transform =
            base + "perspective(1000px) rotateX(" + (-y * 7).toFixed(2) + "deg) rotateY(" + (x * 9).toFixed(2) + "deg)";
        });
      });
      card.addEventListener("pointerleave", function () {
        if (raf) cancelAnimationFrame(raf);
        card.style.transform = "";
      });
    });
  }

  /* ---------- Currency toggle ---------- */
  var currencyBtns = document.querySelectorAll(".currency-btn");
  currencyBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      currencyBtns.forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      var cur = btn.getAttribute("data-currency");
      document.querySelectorAll("[data-egp]").forEach(function (el) {
        el.textContent = el.getAttribute("data-" + cur);
      });
    });
  });

  /* ---------- Copy payment number ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      function done() {
        var original = btn.textContent;
        btn.textContent = "اتنسخ ✓";
        btn.classList.add("copied");
        setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove("copied");
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(function () { fallback(); });
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = value;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* leave number visible */ }
        document.body.removeChild(ta);
      }
    });
  });

  /* ---------- Three.js hero scene ----------
     Abstract play prism + orbiting rings + particles.
     Falls back silently to the CSS gradient/grid background if
     Three.js CDN is unavailable, WebGL fails, or reduced motion is on. */
  var canvas = document.getElementById("hero3d");
  if (!canvas || reducedMotion || !window.THREE) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (e) {
    canvas.style.display = "none";
    return;
  }

  var hero = canvas.parentElement;
  var isSmall = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  var group = new THREE.Group();
  scene.add(group);
  /* Shift the sculpture toward the visual side on wide screens so it never sits under the headline. */
  function layoutGroup() {
    var w = window.innerWidth;
    if (w > 1020) { group.position.set(-2.6, 0.2, 0); group.scale.set(0.92, 0.92, 0.92); }
    else if (w > 860) { group.position.set(0, 0.4, 0); group.scale.set(0.8, 0.8, 0.8); }
    /* Narrow screens: keep the sculpture small and high so it never sits behind the copy. */
    else { group.position.set(0, 3.1, -3); group.scale.set(0.34, 0.34, 0.34); }
  }

  /* Play prism */
  var triShape = new THREE.Shape();
  triShape.moveTo(-0.85, -1.05);
  triShape.lineTo(-0.85, 1.05);
  triShape.lineTo(1.15, 0);
  triShape.closePath();
  var prismGeo = new THREE.ExtrudeGeometry(triShape, {
    depth: 0.55, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 3
  });
  prismGeo.center();
  var prism = new THREE.Mesh(prismGeo, new THREE.MeshStandardMaterial({
    color: 0xC8102E, emissive: 0x5a0716, metalness: 0.35, roughness: 0.28
  }));
  group.add(prism);

  var prismWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(prismGeo),
    new THREE.LineBasicMaterial({ color: 0xFF3B5C, transparent: true, opacity: 0.55 })
  );
  prismWire.scale.set(1.06, 1.06, 1.06);
  group.add(prismWire);

  /* Orbiting rings */
  var rings = [];
  [
    { r: 2.25, tube: 0.035, color: 0xFF3B5C, rx: 1.15, rz: 0.35, speed: 0.32 },
    { r: 2.75, tube: 0.025, color: 0xE8B34B, rx: 1.45, rz: -0.5, speed: -0.22 },
    { r: 3.25, tube: 0.018, color: 0x8b93a5, rx: 0.85, rz: 0.9, speed: 0.15 }
  ].forEach(function (cfg) {
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.r, cfg.tube, 12, 140),
      new THREE.MeshStandardMaterial({ color: cfg.color, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = cfg.rx;
    ring.rotation.z = cfg.rz;
    ring.userData.speed = cfg.speed;
    group.add(ring);
    rings.push(ring);
  });

  /* Wireframe icosahedron shell */
  var shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.85, 1),
    new THREE.MeshBasicMaterial({ color: 0xFF3B5C, wireframe: true, transparent: true, opacity: 0.1 })
  );
  group.add(shell);

  /* Particles */
  var particleCount = isSmall ? 260 : 750;
  var positions = new Float32Array(particleCount * 3);
  var colors = new Float32Array(particleCount * 3);
  var palette = [new THREE.Color(0xFF3B5C), new THREE.Color(0xffffff), new THREE.Color(0xE8B34B)];
  for (var i = 0; i < particleCount; i++) {
    var radius = 3.4 + Math.random() * 6.5;
    var theta = Math.random() * Math.PI * 2;
    var phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.62;
    positions[i * 3 + 2] = radius * Math.cos(phi) - 2.5;
    var c = palette[Math.random() < 0.55 ? 0 : (Math.random() < 0.75 ? 1 : 2)];
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  var particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.045, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false
  }));
  scene.add(particles);

  /* Lights */
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  var key = new THREE.PointLight(0xFF3B5C, 2.2, 40);
  key.position.set(5, 4, 6);
  scene.add(key);
  var rim = new THREE.PointLight(0xE8B34B, 1.1, 40);
  rim.position.set(-6, -3, 4);
  scene.add(rim);
  var fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(2, 3, 8);
  scene.add(fill);

  function resize() {
    var w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    isSmall = window.innerWidth < 768;
    layoutGroup();
  }
  resize();
  window.addEventListener("resize", resize);

  /* Gentle mouse parallax */
  var targetX = 0, targetY = 0, currentX = 0, currentY = 0;
  if (finePointer) {
    hero.addEventListener("pointermove", function (e) {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  /* Pause rendering when hero is off-screen */
  var heroVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
    }).observe(hero);
  }

  var clock = new THREE.Clock();
  (function animate() {
    requestAnimationFrame(animate);
    if (!heroVisible || document.hidden) return;
    var t = clock.getElapsedTime();

    currentX += (targetX - currentX) * 0.045;
    currentY += (targetY - currentY) * 0.045;

    prism.rotation.y = Math.sin(t * 0.55) * 0.5 + currentX * 0.35;
    prism.rotation.x = Math.cos(t * 0.42) * 0.22 + currentY * 0.22;
    prism.position.y = Math.sin(t * 0.9) * 0.16;
    prismWire.rotation.copy(prism.rotation);
    prismWire.position.copy(prism.position);

    rings.forEach(function (ring, idx) {
      ring.rotation.z += ring.userData.speed * 0.008;
      ring.rotation.x += ring.userData.speed * 0.0035 * (idx + 1);
    });
    shell.rotation.y = t * 0.07;
    shell.rotation.x = t * 0.045;
    particles.rotation.y = t * 0.02 + currentX * 0.05;

    group.rotation.y = currentX * 0.14;
    group.rotation.x = currentY * 0.09;
    camera.position.x = currentX * 0.55;
    camera.position.y = -currentY * 0.4;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  })();
})();

/* ---------- Source tracking (no external analytics) ----------
   Captures UTM params / external referrer and appends a short source
   line to every WhatsApp message, so Youssef sees where each lead
   came from. Also exposes data-* attributes for future analytics. */
(function () {
  try {
    var params = new URLSearchParams(window.location.search);
    function clean(v) {
      return (v || "").toString().trim().slice(0, 60).replace(/[^\p{L}\p{N}._\- ]/gu, "");
    }
    var source = clean(params.get("utm_source"));
    var medium = clean(params.get("utm_medium"));
    var campaign = clean(params.get("utm_campaign"));
    var referrerHost = "";
    if (document.referrer) {
      try {
        var refUrl = new URL(document.referrer);
        if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
          referrerHost = clean(refUrl.hostname.replace(/^www\./, ""));
        }
      } catch (e) { /* ignore malformed referrer */ }
    }
    var label = source || referrerHost;
    if (label && campaign) label += " / " + campaign;
    if (!label) return;

    document.documentElement.dataset.trafficSource = source || referrerHost;
    if (medium) document.documentElement.dataset.trafficMedium = medium;
    if (campaign) document.documentElement.dataset.trafficCampaign = campaign;

    document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
      try {
        var url = new URL(a.href);
        var text = url.searchParams.get("text") || "";
        if (text.indexOf("(المصدر:") === -1) {
          url.searchParams.set("text", text + "\n(المصدر: " + label + ")");
          a.href = url.toString();
        }
        a.dataset.source = source || referrerHost;
        if (medium) a.dataset.medium = medium;
        if (campaign) a.dataset.campaign = campaign;
      } catch (e) { /* leave the original link untouched */ }
    });
  } catch (e) { /* tracking must never break the page */ }

  /* Analytics-ready: push WhatsApp clicks to dataLayer if one is added later. */
  document.querySelectorAll('a[data-analytics="whatsapp_click"]').forEach(function (a) {
    a.addEventListener("click", function () {
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push({
          event: "whatsapp_click",
          package: a.dataset.package || "",
          price_egp: a.dataset.priceEgp || "",
          source: a.dataset.source || ""
        });
      }
    });
  });
})();

/* ---------- Consultation booking (proposed evening slots) ----------
   Google Calendar is connected for Youssef, but this page does not book
   automatically: slots below are proposed evening times (Africa/Cairo).
   The visitor confirms on WhatsApp first, then the slot is added to the
   calendar. data-calendar-sync="pending" marks the future integration point. */
(function () {
  var panel = document.querySelector("[data-booking-panel]");
  if (!panel) return;
  var slotsWrap = panel.querySelector("[data-booking-slots]");
  var typeBtns = panel.querySelectorAll(".booking-type");
  var consultType = "free";
  var EVENING_TIMES = ["6:00 مساءً", "7:00 مساءً", "8:00 مساءً", "9:00 مساءً"];

  function cairoToday() {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    var map = {};
    parts.forEach(function (p) { map[p.type] = parseInt(p.value, 10); });
    return new Date(Date.UTC(map.year, map.month - 1, map.day, 12));
  }
  function dayLabel(date) {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long"
    }).format(date);
  }
  function renderSlots() {
    slotsWrap.innerHTML = "";
    var base = cairoToday();
    for (var i = 1; i <= 5; i++) {
      var date = new Date(base.getTime() + i * 86400000);
      var label = dayLabel(date);
      var dayEl = document.createElement("div");
      dayEl.className = "slot-day";
      var h = document.createElement("h4");
      h.textContent = label;
      dayEl.appendChild(h);
      var row = document.createElement("div");
      row.className = "slot-row";
      EVENING_TIMES.forEach(function (time) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slot-btn";
        btn.textContent = time;
        btn.dataset.slotDay = label;
        btn.dataset.slotTime = time;
        btn.dataset.slotDate = date.toISOString().slice(0, 10);
        btn.addEventListener("click", function () { openWhatsApp(label, time); });
        row.appendChild(btn);
      });
      dayEl.appendChild(row);
      slotsWrap.appendChild(dayEl);
    }
  }
  function openWhatsApp(day, time) {
    var typeText = consultType === "free"
      ? "استشارة مجانية (15 دقيقة كحد أقصى)"
      : "استشارة خاصة مدفوعة (599 جنيه للساعة)";
    var msg = "أهلاً، عايز أحجز " + typeText + " يوم " + day + " الساعة " + time +
      " بتوقيت القاهرة. ده موعد مقترح من الصفحة، منتظر التأكيد النهائي.";
    window.open("https://wa.me/201067890109?text=" + encodeURIComponent(msg), "_blank", "noopener");
  }
  typeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      typeBtns.forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      consultType = btn.getAttribute("data-consult-type");
      panel.dataset.selectedConsultType = consultType;
    });
  });
  renderSlots();
})();

/* Scroll experience: progress bar + velocity marquee + stagger */
(function(){
  var bar=document.getElementById('scrollProgress');
  var track=document.getElementById('mqTrack');
  if(track){var words=['يوتيوب','فيسبوك','إنستجرام','سيستم محتوى','أدوات مجانية','خطة جاهزة','نشر باستمرار','AI Content Automation'];
    var html='';for(var r=0;r<4;r++)words.forEach(function(w){html+='<span>'+w+' ✦</span>'});track.innerHTML=html;}
  var x=0,vel=1.2,lastY=window.scrollY;
  function tick(){
    var y=window.scrollY,d=document.documentElement;
    if(bar){var max=d.scrollHeight-innerHeight;bar.style.width=(max>0?(y/max*100):0)+'%';}
    vel+=(Math.min(Math.abs(y-lastY)*0.25,14)-vel)*0.06;lastY=y;
    if(track){x-=Math.max(vel,1.2);var half=track.scrollWidth/2;if(-x>=half)x+=half;track.style.transform='translateX('+x+'px)';}
    requestAnimationFrame(tick);
  }
  tick();
  /* stagger reveals inside grids */
  document.querySelectorAll('.section').forEach(function(sec){
    sec.querySelectorAll('.reveal').forEach(function(el,i){el.style.transitionDelay=(Math.min(i,6)*70)+'ms';});
  });
})();
