// Peary Glow: shared behaviour (menu, tap-to-change glow, gallery, bundle price, footer year).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const menu = $(".menu-btn"), nav = $(".nav");
  if (menu && nav) {
    menu.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      menu.setAttribute("aria-expanded", String(open));
    });
    // Close the mobile menu after choosing a link (e.g. "Shop" jumps within the page).
    $$("a", nav).forEach((a) => a.addEventListener("click", () => {
      nav.classList.remove("is-open"); menu.setAttribute("aria-expanded", "false");
    }));
  }

  // Tap the lamp: cycles the halo colour like the real lamp's tap control.
  const stage = $(".lamp-stage"), tap = $(".tap-btn");
  const glows = [["#FFC85C", "warm white"], ["#FF6B8A", "pink"], ["#6BE3A0", "green"], ["#FFE45C", "yellow"], ["#B48CFF", "purple"], ["#6BB8FF", "blue"], ["#FF8A4C", "orange"]];
  let gi = 0;
  const hero = $(".hero");
  const cycle = () => {
    gi = (gi + 1) % glows.length;
    const c = glows[gi][0];
    stage.style.setProperty("--halo", c);
    stage.style.setProperty("--tint", gi === 0 ? "0" : "0.85");
    if (hero) hero.style.setProperty("--page-glow", c);
    stage.classList.add("is-on");
    stage.classList.remove("is-pulse"); void stage.offsetWidth; stage.classList.add("is-pulse");
  };
  if (stage) {
    stage.addEventListener("click", cycle);
    stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycle(); } });
    stage.addEventListener("animationend", () => stage.classList.remove("is-pulse"));
  }

  // Gallery: horizontal scroll-snap track. Swipe / trackpad / mouse drag scroll it natively;
  // arrows, thumbnails and arrow keys move it; the counter and thumbnails follow the scroll.
  const track = $(".g-track");
  const thumbs = $$(".thumbs button");
  if (track) {
    const slides = $$("img", track);
    const count = $(".g-count");
    const cur = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i) => {
      const n = slides.length;
      const k = ((i % n) + n) % n;
      track.scrollTo({ left: k * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    const sync = () => {
      const k = Math.min(cur(), slides.length - 1);
      if (count) count.textContent = `${k + 1} / ${slides.length}`;
      thumbs.forEach((b, i) => b.setAttribute("aria-current", String(i === k)));
    };
    track.addEventListener("scroll", () => { clearTimeout(sync.t); sync.t = setTimeout(sync, 60); }, { passive: true });
    track.addEventListener("scrollend", sync);
    window.addEventListener("resize", () => go(cur()));
    thumbs.forEach((b, i) => b.addEventListener("click", () => go(i)));
    const prev = $(".g-prev"), next = $(".g-next");
    if (prev) prev.addEventListener("click", () => go(cur() - 1));
    if (next) next.addEventListener("click", () => go(cur() + 1));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur() - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur() + 1); }
    });
    // Mouse drag on desktop (touch and trackpad already scroll natively).
    let down = null;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = { x: e.clientX, left: track.scrollLeft };
      track.classList.add("is-drag"); track.setPointerCapture(e.pointerId);
    });
    track.addEventListener("pointermove", (e) => { if (down) track.scrollLeft = down.left - (e.clientX - down.x); });
    const end = () => {
      if (!down) return;
      const moved = track.scrollLeft - down.left; down = null;
      track.classList.remove("is-drag");
      go(cur() + (Math.abs(moved) > track.clientWidth * 0.15 && Math.round(moved / track.clientWidth) === 0 ? Math.sign(moved) : 0));
    };
    track.addEventListener("pointerup", end); track.addEventListener("pointercancel", end);
    slides.forEach((img) => img.setAttribute("draggable", "false"));
    sync();
  }

  // Own product video: plays muted on loop only while visible; sound toggle; respects reduced motion.
  const vid = $(".own-video video"), snd = $(".vid-sound");
  if (vid) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) { vid.removeAttribute("autoplay"); vid.pause(); vid.controls = true; }
    if ("IntersectionObserver" in window && !still) {
      new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? vid.play().catch(() => {}) : vid.pause())), { threshold: 0.25 }).observe(vid);
    }
    if (snd) snd.addEventListener("click", () => {
      vid.muted = !vid.muted;
      snd.setAttribute("aria-pressed", String(!vid.muted));
      snd.textContent = vid.muted ? "Sound off" : "Sound on";
      if (vid.paused) vid.play().catch(() => {});
    });
  }

  // Bundle selection updates the buy button and mobile bar.
  const fmt = (n) => "$" + n.toFixed(2);
  const sync = () => {
    const c = $('input[name="bundle"]:checked');
    if (!c) return;
    const p = parseFloat(c.dataset.price);
    $$("[data-buy-price]").forEach((el) => (el.textContent = fmt(p)));
    $$("[data-buy-compare]").forEach((el) => (el.textContent = fmt(parseFloat(c.dataset.compare))));
  };
  $$('input[name="bundle"]').forEach((r) => r.addEventListener("change", sync));
  // Safari/Chrome restore form state on back/forward and reload: always start on "1 Peary"
  // so the hero price ($29.95) and the buy bar never disagree.
  const resetBundle = () => {
    const first = $('input[name="bundle"]');
    if (first) first.checked = true;
    sync();
  };
  resetBundle();
  window.addEventListener("pageshow", resetBundle);

  // Placeholder add-to-cart: on Shopify this becomes the theme's product form.
  $$("[data-add]").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault();
    const c = $('input[name="bundle"]:checked');
    const msg = $("[data-cart-msg]");
    if (msg) msg.textContent = `Preview only: ${c ? c.value : "1 Peary"} would be added to the cart on the live Shopify store.`;
    const buy = document.getElementById("buy");
    if (buy && !buy.contains(b)) buy.scrollIntoView({ behavior: "smooth" });
  }));

  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
