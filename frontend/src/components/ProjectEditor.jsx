import { useState } from "react";
import { Upload, X, ArrowLeft, Trash2 } from "lucide-react";
import http, { resolveUrl } from "../lib/api";
import { toast } from "sonner";

const blank = {
  title: "",
  category: "",
  location: "",
  area: "",
  year: "",
  status: "",
  concept: "",
  hero_image: "",
  thumbnail: "",
  gallery: [],
  video_url: "",
  pdf_url: "",
  span: "small",
  order: 0,
};

export default function ProjectEditor({ initial, onClose, onSaved }) {
  const [p, setP] = useState(initial ? { ...blank, ...initial } : blank);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState({});

  const update = (k, v) => setP((s) => ({ ...s, [k]: v }));

  const uploadField = async (field, accept, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading((u) => ({ ...u, [field]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await http.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      update(field, data.url);
      toast.success("Uploaded.");
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploading((u) => ({ ...u, [field]: false }));
    }
  };

  const uploadGallery = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading((u) => ({ ...u, gallery: true }));
    try {
      const items = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const { data } = await http.post("/upload", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        items.push({ url: data.url, caption: "" });
      }
      setP((s) => ({ ...s, gallery: [...(s.gallery || []), ...items] }));
      toast.success(`${items.length} image(s) added.`);
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploading((u) => ({ ...u, gallery: false }));
    }
  };

  const updateGalleryCaption = (i, caption) => {
    setP((s) => ({
      ...s,
      gallery: s.gallery.map((it, j) => {
        if (j !== i) return it;
        const base = typeof it === "string" ? { url: it, caption: "" } : it;
        return { ...base, caption };
      }),
    }));
  };

  const removeGalleryItem = (i) => {
    setP((s) => ({ ...s, gallery: s.gallery.filter((_, j) => j !== i) }));
  };

  const onSave = async () => {
    if (!p.title || !p.category) {
      toast.error("Title and category are required.");
      return;
    }
    setBusy(true);
    try {
      const payload = { ...p, order: Number(p.order) || 0 };
      if (initial?.id) await http.put(`/projects/${initial.id}`, payload);
      else await http.post("/projects", payload);
      toast.success("Project saved.");
      onSaved();
    } catch {
      toast.error("Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const Field = ({ label, k, type = "text", placeholder }) => (
    <div>
      <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">{label}</label>
      <input
        data-testid={`field-${k}`}
        type={type}
        placeholder={placeholder}
        value={p[k] ?? ""}
        onChange={(e) => update(k, e.target.value)}
        className="w-full border-b border-[#161615]/40 bg-transparent py-2 focus:outline-none focus:border-[#161615]"
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#161615]">
      <header className="border-b border-[#E5E5E0] px-6 md:px-12 py-6 flex items-center justify-between sticky top-0 bg-[#F7F7F5] z-30">
        <button onClick={onClose} data-testid="editor-close-btn" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em]">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="font-display text-xl">{initial?.id ? "Edit Project" : "New Project"}</h1>
        <button
          data-testid="editor-save-btn"
          disabled={busy}
          onClick={onSave}
          className="bg-[#161615] text-[#F7F7F5] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#333] disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save"}
        </button>
      </header>

      <main className="px-6 md:px-12 py-10 max-w-5xl mx-auto space-y-12">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="Title" k="title" />
          <Field label="Category" k="category" placeholder="Residential / Cultural / ..." />
          <Field label="Location" k="location" />
          <Field label="Area" k="area" />
          <Field label="Year" k="year" />
          <Field label="Status" k="status" placeholder="Completed / Under construction" />
          <div>
            <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Grid Emphasis</label>
            <select
              data-testid="field-span"
              value={p.span}
              onChange={(e) => update("span", e.target.value)}
              className="w-full border-b border-[#161615]/40 bg-transparent py-2 focus:outline-none focus:border-[#161615]"
            >
              <option value="small">Small (4/5 ratio)</option>
              <option value="large">Large (16/10 ratio)</option>
            </select>
          </div>
          <Field label="Display Order" k="order" type="number" />
        </section>

        <div>
          <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Concept</label>
          <textarea
            data-testid="field-concept"
            rows={5}
            value={p.concept}
            onChange={(e) => update("concept", e.target.value)}
            className="w-full border border-[#161615]/40 bg-transparent p-3 focus:outline-none focus:border-[#161615]"
          />
        </div>

        {/* Hero / Thumbnail */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <MediaSlot
            label="Hero Image"
            url={p.hero_image}
            testId="hero-image"
            uploading={uploading.hero_image}
            onUpload={(e) => uploadField("hero_image", "image/*", e)}
            onClear={() => update("hero_image", "")}
            accept="image/*"
          />
          <MediaSlot
            label="Thumbnail"
            url={p.thumbnail}
            testId="thumbnail"
            uploading={uploading.thumbnail}
            onUpload={(e) => uploadField("thumbnail", "image/*", e)}
            onClear={() => update("thumbnail", "")}
            accept="image/*"
          />
        </section>

        {/* Gallery */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-2xl">Gallery</h3>
            <label
              data-testid="gallery-upload-label"
              className="cursor-pointer inline-flex items-center gap-2 border border-[#161615] px-4 py-2 text-xs uppercase tracking-[0.22em] hover:bg-[#161615] hover:text-[#F7F7F5]"
            >
              <Upload className="w-4 h-4" />
              {uploading.gallery ? "Uploading..." : "Add Images"}
              <input type="file" accept="image/*" multiple className="hidden" onChange={uploadGallery} />
            </label>
          </div>
          {p.gallery?.length === 0 ? (
            <p className="text-sm text-[#5C5C58]">No images yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {p.gallery.map((g, i) => {
                const url = typeof g === "string" ? g : g.url;
                const caption = typeof g === "string" ? "" : (g.caption || "");
                return (
                  <div key={i} className="space-y-3">
                    <div className="relative aspect-[4/5] bg-[#EAEAE6] overflow-hidden group">
                      <img src={resolveUrl(url)} alt="" className="w-full h-full object-cover" />
                      <button
                        data-testid={`remove-gallery-${i}`}
                        onClick={() => removeGalleryItem(i)}
                        className="absolute top-2 right-2 bg-white/95 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        type="button"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <span className="absolute left-2 bottom-2 bg-[#161615]/85 text-[#F7F7F5] text-[10px] uppercase tracking-[0.22em] px-2 py-1">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.22em] text-[#5C5C58] mb-1">
                        Caption (optional)
                      </label>
                      <input
                        data-testid={`gallery-caption-input-${i}`}
                        type="text"
                        value={caption}
                        onChange={(e) => updateGalleryCaption(i, e.target.value)}
                        placeholder="Shown below the image. Leave empty to hide."
                        className="w-full border-b border-[#E5E5E0] bg-transparent py-2 text-sm focus:outline-none focus:border-[#161615]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Video & PDF */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">
              Video URL (YouTube / Vimeo) or upload
            </label>
            <input
              data-testid="field-video-url"
              value={p.video_url}
              onChange={(e) => update("video_url", e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full border-b border-[#161615]/40 bg-transparent py-2 focus:outline-none focus:border-[#161615] mb-3"
            />
            <label className="cursor-pointer inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] underline">
              <Upload className="w-3.5 h-3.5" />
              {uploading.video_url ? "Uploading..." : "Or upload video file"}
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => uploadField("video_url", "video/*", e)}
              />
            </label>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">
              Project PDF
            </label>
            {p.pdf_url && (
              <a href={resolveUrl(p.pdf_url)} target="_blank" rel="noreferrer" className="block text-sm underline mb-2">
                View current PDF
              </a>
            )}
            <label className="cursor-pointer inline-flex items-center gap-2 border border-[#161615] px-4 py-2 text-xs uppercase tracking-[0.22em] hover:bg-[#161615] hover:text-[#F7F7F5]">
              <Upload className="w-4 h-4" />
              {uploading.pdf_url ? "Uploading..." : p.pdf_url ? "Replace PDF" : "Upload PDF"}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => uploadField("pdf_url", "application/pdf", e)}
                data-testid="field-pdf-input"
              />
            </label>
            {p.pdf_url && (
              <button
                data-testid="clear-pdf-btn"
                onClick={() => update("pdf_url", "")}
                className="ml-3 inline-flex items-center gap-1 text-xs uppercase tracking-[0.22em] text-[#5C5C58] hover:text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function MediaSlot({ label, url, onUpload, onClear, uploading, accept, testId }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">{label}</label>
      <div className="aspect-[4/3] bg-[#EAEAE6] border border-[#E5E5E0] relative overflow-hidden">
        {url ? (
          <img src={resolveUrl(url)} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[#8A8A85] text-xs uppercase tracking-[0.22em]">
            No image
          </div>
        )}
        {url && (
          <button
            data-testid={`${testId}-clear`}
            onClick={onClear}
            className="absolute top-2 right-2 bg-white p-1.5"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <label
        data-testid={`${testId}-upload-label`}
        className="mt-3 cursor-pointer inline-flex items-center gap-2 border border-[#161615] px-4 py-2 text-xs uppercase tracking-[0.22em] hover:bg-[#161615] hover:text-[#F7F7F5]"
      >
        <Upload className="w-4 h-4" />
        {uploading ? "Uploading..." : url ? "Replace" : "Upload"}
        <input type="file" accept={accept} className="hidden" onChange={onUpload} />
      </label>
    </div>
  );
}
