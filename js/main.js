/* ============================================================
   Mason Wong — Folio 2026
   GSAP + ScrollTrigger + Lenis + Three.js
   ============================================================ */
import * as THREE from "../vendor/three.module.min.js";

gsap.registerPlugin(ScrollTrigger, SplitText);

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ------------------------------------------------------------
   Smooth scroll (Lenis)
   ------------------------------------------------------------ */
let lenis = null;
if (!prefersReducedMotion) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.stop();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Anchor navigation that respects Lenis + pinned sections
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView();
  });
});

/* ------------------------------------------------------------
   WebGL hero — flowing fbm gradient, mouse reactive
   ------------------------------------------------------------ */
function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;

      // hash + value noise + fbm
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.0;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        vec2 p = uv;
        p.x *= uRes.x / uRes.y;

        float t = uTime * 0.055;

        // mouse warp — gentle gravity well around the pointer
        vec2 m = uMouse;
        m.x *= uRes.x / uRes.y;
        float md = length(p - m);
        vec2 pull = (p - m) * 0.35 * exp(-md * 2.2);

        vec2 q = vec2(fbm(p * 0.9 + t + pull), fbm(p * 0.9 - t * 0.7));
        float n = fbm(p * 1.1 + q * 1.3 + t * 0.5);
        float n2 = fbm(p * 1.7 - q + vec2(t * -0.4, t * 0.3));

        vec3 bg     = vec3(0.039, 0.039, 0.043);
        vec3 violet = vec3(0.14, 0.10, 0.30);
        vec3 teal   = vec3(0.04, 0.19, 0.18);
        vec3 lime   = vec3(0.83, 1.0, 0.31);

        vec3 col = bg;
        col = mix(col, violet, smoothstep(0.38, 0.9, n) * 0.6);
        col = mix(col, teal, smoothstep(0.5, 1.0, n2) * 0.45);

        // thin acid filament where the two fields cross
        float band = smoothstep(0.006, 0.0, abs(n - n2 - 0.06));
        col = mix(col, lime, band * 0.4);

        // soft lime glow near the pointer
        col += lime * exp(-md * 5.0) * 0.05;

        // vignette so type stays readable
        float vig = smoothstep(1.25, 0.35, distance(uv, vec2(0.5, 0.45)));
        col *= mix(0.55, 1.0, vig);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  if (isFinePointer) {
    window.addEventListener("pointermove", (e) => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = 1 - e.clientY / window.innerHeight;
    });
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  resize();
  window.addEventListener("resize", resize);

  let active = true;
  ScrollTrigger.create({
    trigger: "#hero",
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (active = self.isActive),
  });

  const clock = new THREE.Clock();
  function render() {
    if (active && !document.hidden) {
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      uniforms.uMouse.value.set(mouse.x, mouse.y);
      uniforms.uTime.value = clock.getElapsedTime();
      renderer.render(scene, camera);
    }
    if (!prefersReducedMotion) requestAnimationFrame(render);
  }

  if (prefersReducedMotion) {
    uniforms.uTime.value = 12;
    renderer.render(scene, camera);
  } else {
    requestAnimationFrame(render);
  }
}

/* ------------------------------------------------------------
   Preloader → hero intro
   ------------------------------------------------------------ */
function initPreloader() {
  const counter = { value: 0 };
  const countEl = document.getElementById("preloader-count");

  const heroIntro = gsap.timeline({ paused: true });
  heroIntro
    .from(".hero__line-inner", {
      yPercent: 115,
      duration: 1.2,
      ease: "power4.out",
      stagger: 0.12,
    })
    .to("[data-hero-fade]", { opacity: 1, duration: 1, stagger: 0.15, ease: "power2.out" }, "-=0.6")
    .from(".nav", { y: -24, opacity: 0, duration: 0.8, ease: "power3.out" }, "-=0.9");

  const finish = () => {
    document.body.removeAttribute("data-loading");
    if (lenis) lenis.start();
    heroIntro.play();
    ScrollTrigger.refresh();
  };

  if (prefersReducedMotion) {
    gsap.set(".preloader", { display: "none" });
    gsap.set(".hero__line-inner, [data-hero-fade], .nav", { clearProps: "all", opacity: 1 });
    document.body.removeAttribute("data-loading");
    return;
  }

  gsap
    .timeline({ onComplete: finish })
    .to(counter, {
      value: 100,
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate: () => (countEl.textContent = Math.round(counter.value)),
    })
    .to(".preloader__inner", { yPercent: -40, opacity: 0, duration: 0.5, ease: "power2.in" }, "-=0.1")
    .to(".preloader__curtain", { yPercent: -100, duration: 0.9, ease: "power4.inOut" }, "-=0.25")
    .set(".preloader", { display: "none" });
}

/* ------------------------------------------------------------
   Custom cursor
   ------------------------------------------------------------ */
function initCursor() {
  if (!isFinePointer || prefersReducedMotion) return;
  const cursor = document.getElementById("cursor");
  const label = cursor.querySelector(".cursor__label");

  const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  window.addEventListener("pointermove", (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
  });

  document.querySelectorAll("[data-cursor], a, button").forEach((el) => {
    el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
  });
  document.querySelectorAll("[data-cursor-label]").forEach((el) => {
    el.addEventListener("mouseenter", () => {
      label.textContent = el.dataset.cursorLabel;
      cursor.classList.add("has-label");
    });
    el.addEventListener("mouseleave", () => cursor.classList.remove("has-label"));
  });
}

/* ------------------------------------------------------------
   Magnetic elements
   ------------------------------------------------------------ */
function initMagnetic() {
  if (!isFinePointer || prefersReducedMotion) return;
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener("mouseleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* ------------------------------------------------------------
   Nav — clock + menu overlay
   ------------------------------------------------------------ */
let closeMenu = () => {};
function initNav() {
  const timeEl = document.getElementById("nav-time");
  const tick = () => {
    const t = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Amsterdam",
    }).format(new Date());
    timeEl.textContent = `AMS ${t}`;
  };
  tick();
  setInterval(tick, 30000);

  const burger = document.getElementById("burger");
  const menu = document.getElementById("menu");
  let open = false;

  const tl = gsap.timeline({ paused: true });
  tl.set(menu, { visibility: "visible" })
    .to(menu, { clipPath: "inset(0% 0 0% 0)", duration: 0.7, ease: "power4.inOut" })
    .from("[data-menu-link]", { yPercent: 60, opacity: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" }, "-=0.25")
    .from(".menu__footer", { opacity: 0, duration: 0.4 }, "-=0.3");

  const setOpen = (next) => {
    open = next;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", String(!open));
    if (open) {
      if (lenis) lenis.stop();
      tl.timeScale(1).play();
    } else {
      if (lenis) lenis.start();
      tl.timeScale(1.6).reverse();
    }
  };

  burger.addEventListener("click", () => setOpen(!open));
  closeMenu = () => open && setOpen(false);
  window.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
}

/* ------------------------------------------------------------
   Marquee — infinite loop, speed reacts to scroll velocity
   ------------------------------------------------------------ */
function initMarquee() {
  if (prefersReducedMotion) return;
  const track = document.getElementById("marquee-track");
  const loop = gsap.to(track, { xPercent: -50, duration: 22, ease: "none", repeat: -1 });

  ScrollTrigger.create({
    trigger: ".marquee",
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const v = Math.min(Math.abs(self.getVelocity()) / 900, 3);
      gsap.to(loop, { timeScale: 1 + v, duration: 0.4, overwrite: true });
    },
  });
}

/* ------------------------------------------------------------
   Work — pinned horizontal scroll (desktop) / reveals (mobile)
   ------------------------------------------------------------ */
function initWork() {
  if (prefersReducedMotion) return;

  const mm = gsap.matchMedia();

  mm.add("(min-width: 901px)", () => {
    const track = document.getElementById("work-track");
    const getDistance = () => track.scrollWidth - window.innerWidth;

    const tween = gsap.to(track, {
      x: () => -getDistance(),
      ease: "none",
      scrollTrigger: {
        trigger: "#work-pin",
        start: "top top",
        end: () => "+=" + getDistance(),
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // gentle parallax inside each card while the track slides
    document.querySelectorAll(".project__art").forEach((art) => {
      gsap.fromTo(
        art,
        { xPercent: -5 },
        {
          xPercent: 5,
          ease: "none",
          scrollTrigger: {
            trigger: art.closest(".project"),
            containerAnimation: tween,
            start: "left right",
            end: "right left",
            scrub: true,
          },
        }
      );
    });
  });

  mm.add("(max-width: 900px)", () => {
    document.querySelectorAll(".project").forEach((project) => {
      gsap.from(project, {
        y: 60,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: project, start: "top 88%" },
      });
    });
  });
}

/* ------------------------------------------------------------
   Scroll reveals — labels, split titles, stats, about scrub
   ------------------------------------------------------------ */
function initReveals() {
  if (prefersReducedMotion) return;

  document.querySelectorAll("[data-reveal]").forEach((el) => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  document.querySelectorAll("[data-split-lines]").forEach((el) => {
    const split = new SplitText(el, { type: "lines", mask: "lines", linesClass: "split-line" });
    gsap.from(split.lines, {
      yPercent: 110,
      duration: 1,
      stagger: 0.1,
      ease: "power4.out",
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });

  // About statement — words light up as you scroll through
  const statement = document.getElementById("about-statement");
  const split = new SplitText(statement, { type: "words", wordsClass: "w" });
  gsap.to(split.words, {
    opacity: 1,
    stagger: 0.04,
    ease: "none",
    scrollTrigger: {
      trigger: statement,
      start: "top 78%",
      end: "bottom 45%",
      scrub: 0.6,
    },
  });

  // Stat counters
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    gsap.to(el, {
      innerText: target,
      duration: 1.6,
      snap: { innerText: 1 },
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  // Service rows cascade in
  gsap.from(".service", {
    y: 40,
    opacity: 0,
    duration: 0.8,
    stagger: 0.08,
    ease: "power3.out",
    scrollTrigger: { trigger: ".services__list", start: "top 85%" },
  });

  // Footer giant title
  gsap.from(".footer__title-line > span", {
    yPercent: 110,
    duration: 1.1,
    stagger: 0.12,
    ease: "power4.out",
    scrollTrigger: { trigger: ".footer__title", start: "top 85%" },
  });
  gsap.from(".footer__cta", {
    scale: 0,
    duration: 0.9,
    ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".footer__title", start: "top 70%" },
  });
}

/* ------------------------------------------------------------
   Boot
   ------------------------------------------------------------ */
initNav();
initCursor();
initMagnetic();
initHeroCanvas();
initMarquee();
initWork();
initReveals();
initPreloader();

document.getElementById("to-top").addEventListener("click", () => {
  if (lenis) lenis.scrollTo(0, { duration: 1.6 });
  else window.scrollTo({ top: 0 });
});

// Re-measure pinned sections once fonts settle
document.fonts.ready.then(() => ScrollTrigger.refresh());
