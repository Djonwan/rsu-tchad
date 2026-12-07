/* Éditeur de texte riche (TipTap, sans framework). Le balisage est dans partials/admin-richtext.html. */
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { $ } from "@/core/dom";
import { api, errorMessage } from "@/services/api";
import { toast } from "./kit";

export function mountRichText(root: HTMLElement, id: string, value: string, placeholder = "Rédigez le contenu…") {
  const box = $(`#${id}`, root)!;
  const editor = new Editor({
    element: $(".area", box)!,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: false }), Link.configure({ openOnClick: false, autolink: true }), Image, Placeholder.configure({ placeholder })],
    content: value || "",
    editorProps: { attributes: { class: "rich px-4 py-3" } },
  });
  const ACTIVE: Record<string, () => boolean> = {
    h2: () => editor.isActive("heading", { level: 2 }), h3: () => editor.isActive("heading", { level: 3 }),
    bold: () => editor.isActive("bold"), italic: () => editor.isActive("italic"), ul: () => editor.isActive("bulletList"),
    ol: () => editor.isActive("orderedList"), quote: () => editor.isActive("blockquote"), link: () => editor.isActive("link"),
  };
  const refresh = () => box.querySelectorAll<HTMLElement>("[data-cmd]").forEach((b) => {
    const on = ACTIVE[b.dataset.cmd!]?.() ?? false;
    b.classList.toggle("bg-nuit", on); b.classList.toggle("text-white", on); b.setAttribute("aria-pressed", String(on));
  });
  editor.on("transaction", refresh);

  const file = $<HTMLInputElement>("input[type=file]", box)!;
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    file.value = "";
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const r = await api.post("/admin/uploads/", fd);
      const alt = window.prompt("Description de l'image (texte alternatif)", "") || "";
      editor.chain().focus().setImage({ src: r.data.url, alt }).run();
    } catch (e) { toast("err", errorMessage(e)); }
  });

  const toolbar = $(".toolbar", box)!;
  // Garde le curseur dans l'éditeur quand on clique sur un bouton de la barre d'outils.
  toolbar.addEventListener("mousedown", (e) => { if ((e.target as Element).closest("[data-cmd]")) e.preventDefault(); });
  toolbar.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-cmd]");
    if (!b) return;
    const c = editor.chain().focus();
    switch (b.dataset.cmd) {
      case "h2": c.toggleHeading({ level: 2 }).run(); break;
      case "h3": c.toggleHeading({ level: 3 }).run(); break;
      case "bold": c.toggleBold().run(); break;
      case "italic": c.toggleItalic().run(); break;
      case "ul": c.toggleBulletList().run(); break;
      case "ol": c.toggleOrderedList().run(); break;
      case "quote": c.toggleBlockquote().run(); break;
      case "hr": c.setHorizontalRule().run(); break;
      case "undo": c.undo().run(); break;
      case "redo": c.redo().run(); break;
      case "unlink": c.unsetLink().run(); break;
      case "image": file.click(); break;
      case "link": {
        const prev = editor.getAttributes("link").href as string | undefined;
        const url = window.prompt("Adresse du lien (https://…)", prev || "https://");
        if (url === null) return;
        if (!url || url === "https://") editor.chain().focus().unsetLink().run();
        else editor.chain().focus().extendMarkRange("link").setLink({ href: url, target: "_blank" }).run();
      }
    }
  });
  refresh();
  return { getHTML: () => (editor.isEmpty ? "" : editor.getHTML()), destroy: () => editor.destroy() };
}
export type RichTextHandle = ReturnType<typeof mountRichText>;
