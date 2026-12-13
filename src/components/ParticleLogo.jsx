"use client"; // needed for Next.js App Router
import { useEffect, useRef } from "react";
import logoSrc from "../assets/px4 main logo.svg";

export default function ParticleLogo({ src = logoSrc }) {
  const ref = useRef(null);
  const dots = useRef([]);

  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();
    let raf = 0, visible = false, ready = false, mx = -999, my = -999;

    function build() {
      const W = c.clientWidth, H = c.clientHeight;
      if (!ready || !W || !H) return;
      const r = Math.min(devicePixelRatio, 2);
      c.width = W * r; c.height = H * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);

      const s = Math.min(W / img.width, H / img.height) * 0.85;
      const w = Math.round(img.width * s), h = Math.round(img.height * s);
      const off = document.createElement("canvas");
      off.width = w; off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true });
      o.drawImage(img, 0, 0, w, h);
      const d = o.getImageData(0, 0, w, h).data, pts = [];
      for (let y = 0; y < h; y += 3)
        for (let x = 0; x < w; x += 3) {
          const i = (y * w + x) * 4;
          if (d[i + 3] > 128)
            pts.push([x + (W - w) / 2, y + (H - h) / 2]);
        }
      if (!pts.length) return;

      const n = Math.min(3800, pts.length);
      const list = dots.current;
      while (list.length < n)
        list.push({ x: 0, y: 0, vx: 0, vy: 0 });
      list.length = n;
      list.forEach((p, i) => {
        [p.tx, p.ty] = pts[Math.floor((i * pts.length) / n)];
        p.x = p.tx;
        p.y = p.ty;
        p.vx = 0;
        p.vy = 0;
      });
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, c.clientWidth, c.clientHeight);
      ctx.fillStyle = "#f3f0ea";
      for (const p of dots.current) {
        const dx = p.x - mx, dy = p.y - my, dist = Math.hypot(dx, dy);
        if (!calm && dist > 0 && dist < 80) {
          const f = ((80 - dist) / 80) * 5;
          p.vx += (dx / dist) * f; p.vy += (dy / dist) * f;
        }
        p.vx = (p.vx + (p.tx - p.x) * 0.02) * 0.85;
        p.vy = (p.vy + (p.ty - p.y) * 0.02) * 0.85;
        p.x += p.vx; p.y += p.vy;
        ctx.fillRect(p.x, p.y, 1.7, 1.7);
      }
    }

    function loop() {
      draw();
      raf = requestAnimationFrame(loop);
    }

    const move = (e) => {
      const b = c.getBoundingClientRect();
      mx = e.clientX - b.left; my = e.clientY - b.top;
    };
    const leave = () => { mx = my = -999; };
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("pointercancel", leave);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !calm) loop();
    });
    io.observe(c);
    const ro = new ResizeObserver(build);
    ro.observe(c);
    img.onload = () => { ready = true; build(); };
    img.onerror = () => console.error(`ParticleLogo: failed to load image "${src}"`);
    img.src = src;

    return () => {
      img.onload = null;
      img.onerror = null;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerleave", leave);
      c.removeEventListener("pointercancel", leave);
    };
  }, [src]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="PX4 logo"
      className="block w-full h-75 md:h-130 touch-pan-y"
    />
  );
}