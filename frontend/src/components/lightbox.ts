/* Visionneuse plein écran (gabarit lightbox.html) — clavier : ← → Échap. */
import { el } from "@/core/dom";
import { render } from "@/core/template";
import tpl from "./lightbox.html?raw";

export interface LightboxItem { src: string; caption?: string; alt: string; credit?: string; embed?: string }

export function openLightbox(items: LightboxItem[], start: number) {
  let index = start;
  const box = el(`<div class="fixed inset-0 z-[90] flex flex-col bg-nuit-900/95" role="dialog" aria-modal="true" aria-label="Visionneuse"></div>`);
  const draw = () => {
    const it = items[index];
    const src = it.src.includes("images.unsplash.com") ? it.src.replace(/w=\d+/, "w=2000") : it.src;
    box.innerHTML = render(tpl, { item: { ...it, src, embed: it.embed ?? "", caption: it.caption ?? "", credit: it.credit ?? "" },
      position: index + 1, total: items.length, multiple: items.length > 1 });
    box.querySelector<HTMLElement>("[data-act=close]")?.focus();
  };
  const go = (d: number) => { index = (index + d + items.length) % items.length; draw(); };
  const close = () => { box.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", key); };
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
  box.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-act]")?.dataset.act;
    if (act === "close") close(); else if (act === "prev") go(-1); else if (act === "next") go(1);
  });
  document.addEventListener("keydown", key);
  document.body.style.overflow = "hidden";
  document.body.appendChild(box);
  draw();
}
