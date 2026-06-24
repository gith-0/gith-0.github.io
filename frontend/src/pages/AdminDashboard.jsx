import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Edit3, Trash2, LogOut, Upload, FileText, Image as ImgIcon, X } from "lucide-react";
import http, { resolveUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import { toast } from "sonner";
import ProjectEditor from "../components/ProjectEditor";

export default function AdminDashboard() {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("projects");
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null); // project or "new"
  const [contact, setContact] = useState(null);
  const [portfolioFile, setPortfolioFile] = useState(null);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (ready && !user) navigate("/admin/login");
  }, [ready, user, navigate]);

  const refresh = async () => {
    const [a, b, c] = await Promise.all([
      http.get("/projects"),
      http.get("/contact"),
      http.get("/portfolio-file"),
    ]);
    setProjects(a.data);
    setContact(b.data);
    setPortfolioFile(c.data);
  };

  useEffect(() => { if (user) refresh(); }, [user]);

  if (!ready || !user) {
    return <div className="min-h-screen bg-[#F7F7F5]" />;
  }

  const onDelete = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    try {
      await http.delete(`/projects/${p.id}`);
      toast.success("Project deleted.");
      refresh();
    } catch {
      toast.error("Delete failed.");
    }
  };

  const onContactSave = async () => {
    try {
      const payload = { ...contact, skills: contact.skills || [] };
      await http.put("/contact", payload);
      toast.success("Contact updated.");
    } catch {
      toast.error("Save failed.");
    }
  };

  const onPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await http.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const updated = { ...contact, photo_url: data.url };
      await http.put("/contact", { ...updated, skills: updated.skills || [] });
      setContact(updated);
      toast.success("Photo updated.");
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const onPhotoRemove = async () => {
    if (!contact) return;
    try {
      const updated = { ...contact, photo_url: "" };
      await http.put("/contact", { ...updated, skills: updated.skills || [] });
      setContact(updated);
      toast.success("Photo removed.");
    } catch {
      toast.error("Remove failed.");
    }
  };

  const onPortfolioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPortfolio(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await http.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newFile = { url: data.url, name: file.name };
      await http.put("/portfolio-file", newFile);
      setPortfolioFile(newFile);
      toast.success("Portfolio replaced.");
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploadingPortfolio(false);
    }
  };

  if (editing) {
    return (
      <ProjectEditor
        initial={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={async () => { await refresh(); setEditing(null); }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#161615]">
      <header className="border-b border-[#E5E5E0] px-6 md:px-12 py-6 flex items-center justify-between">
        <Link to="/" data-testid="admin-logo" className="font-display text-xl">
          Moretti<span className="text-[#8A8A85]">.</span>Studio
          <span className="ml-3 text-xs uppercase tracking-[0.25em] text-[#5C5C58]">CMS</span>
        </Link>
        <div className="flex items-center gap-6 text-xs uppercase tracking-[0.22em]">
          <span className="text-[#5C5C58]">{user.email}</span>
          <button
            data-testid="admin-logout-btn"
            onClick={async () => { await logout(); navigate("/admin/login"); }}
            className="inline-flex items-center gap-2 hover:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      <div className="px-6 md:px-12 py-8 flex gap-8 border-b border-[#E5E5E0] text-xs uppercase tracking-[0.25em]">
        {[
          ["projects", "Projects"],
          ["contact", "Contact & Bio"],
          ["portfolio", "Portfolio File"],
        ].map(([k, l]) => (
          <button
            key={k}
            data-testid={`tab-${k}`}
            onClick={() => setTab(k)}
            className={`pb-1 border-b ${tab === k ? "border-[#161615]" : "border-transparent text-[#5C5C58]"}`}
          >
            {l}
          </button>
        ))}
      </div>

      <main className="px-6 md:px-12 py-12">
        {tab === "projects" && (
          <div>
            <div className="flex items-center justify-between mb-10">
              <h1 className="font-display text-4xl">Projects</h1>
              <button
                data-testid="add-project-btn"
                onClick={() => setEditing("new")}
                className="inline-flex items-center gap-2 bg-[#161615] text-[#F7F7F5] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#333] transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Project
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((p) => (
                <div key={p.id} data-testid={`admin-project-${p.id}`} className="border border-[#E5E5E0] bg-white">
                  <div className="aspect-[4/3] bg-[#EAEAE6] overflow-hidden">
                    {p.thumbnail || p.hero_image ? (
                      <img src={resolveUrl(p.thumbnail || p.hero_image)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8A8A85]">
                        <ImgIcon className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-[#5C5C58]">{p.category}</p>
                    <h3 className="font-display text-2xl mt-1">{p.title}</h3>
                    <p className="text-sm text-[#5C5C58] mt-1">{p.location} — {p.year}</p>
                    <div className="flex gap-3 mt-5">
                      <button
                        data-testid={`edit-project-${p.id}`}
                        onClick={() => setEditing(p)}
                        className="inline-flex items-center gap-2 border border-[#161615] px-4 py-2 text-xs uppercase tracking-[0.2em] hover:bg-[#161615] hover:text-[#F7F7F5] transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        data-testid={`delete-project-${p.id}`}
                        onClick={() => onDelete(p)}
                        className="inline-flex items-center gap-2 border border-[#E5E5E0] px-4 py-2 text-xs uppercase tracking-[0.2em] hover:border-red-600 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "contact" && contact && (
          <div className="max-w-3xl">
            <h1 className="font-display text-4xl mb-10">Contact & Bio</h1>

            {/* Portrait uploader */}
            <div className="mb-12">
              <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-3">
                Architect Portrait
              </label>
              <div className="flex gap-6 items-start">
                <div
                  data-testid="contact-photo-preview"
                  className="relative w-40 h-52 bg-[#EAEAE6] border border-[#E5E5E0] overflow-hidden flex-shrink-0"
                >
                  {contact.photo_url ? (
                    <img
                      src={resolveUrl(contact.photo_url)}
                      alt="Architect portrait"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-[0.22em] text-[#8A8A85] text-center px-4">
                      No photo
                    </div>
                  )}
                </div>
                <div className="pt-1">
                  <p className="text-sm text-[#5C5C58] mb-4 max-w-xs leading-relaxed">
                    A vertical portrait works best (3:4 or 4:5). It appears in the editorial
                    About section on the home page.
                  </p>
                  <div className="flex gap-3">
                    <label
                      data-testid="contact-photo-upload-label"
                      className="cursor-pointer inline-flex items-center gap-2 bg-[#161615] text-[#F7F7F5] px-5 py-2.5 text-xs uppercase tracking-[0.22em] hover:bg-[#333]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingPhoto
                        ? "Uploading..."
                        : contact.photo_url
                        ? "Replace Photo"
                        : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={onPhotoUpload}
                        data-testid="contact-photo-upload-input"
                      />
                    </label>
                    {contact.photo_url && (
                      <button
                        data-testid="contact-photo-remove-btn"
                        onClick={onPhotoRemove}
                        className="inline-flex items-center gap-2 border border-[#E5E5E0] px-5 py-2.5 text-xs uppercase tracking-[0.22em] hover:border-red-600 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {[
                ["architect_name", "Architect Name"],
                ["title", "Professional Title"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["instagram", "Instagram URL"],
                ["linkedin", "LinkedIn URL"],
                ["behance", "Behance URL"],
              ].map(([k, l]) => (
                <div key={k}>
                  <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">{l}</label>
                  <input
                    data-testid={`contact-input-${k}`}
                    value={contact[k] || ""}
                    onChange={(e) => setContact({ ...contact, [k]: e.target.value })}
                    className="w-full border-b border-[#161615]/40 bg-transparent py-2 focus:outline-none focus:border-[#161615]"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Intro</label>
                <textarea
                  data-testid="contact-input-intro"
                  rows={4}
                  value={contact.intro || ""}
                  onChange={(e) => setContact({ ...contact, intro: e.target.value })}
                  className="w-full border border-[#161615]/40 bg-transparent p-3 focus:outline-none focus:border-[#161615]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">
                  Skills (comma-separated)
                </label>
                <textarea
                  data-testid="contact-input-skills"
                  rows={3}
                  value={(contact.skills || []).join(", ")}
                  onChange={(e) =>
                    setContact({
                      ...contact,
                      skills: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full border border-[#161615]/40 bg-transparent p-3 focus:outline-none focus:border-[#161615]"
                />
              </div>
              <button
                data-testid="save-contact-btn"
                onClick={onContactSave}
                className="bg-[#161615] text-[#F7F7F5] px-8 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#333]"
              >
                Save Changes
              </button>
            </div>
          </div>
        )}

        {tab === "portfolio" && (
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl mb-3">Portfolio file</h1>
            <p className="text-[#5C5C58] mb-10">
              Upload or replace the studio portfolio PDF that visitors can download from any project page.
            </p>
            <div className="border border-[#E5E5E0] p-8 bg-white">
              <div className="flex items-center gap-4 mb-6">
                <FileText className="w-6 h-6" />
                <div>
                  <p className="font-display text-xl">
                    {portfolioFile?.name || "No file uploaded"}
                  </p>
                  {portfolioFile?.url && (
                    <a
                      href={resolveUrl(portfolioFile.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs uppercase tracking-[0.22em] underline"
                      data-testid="portfolio-preview-link"
                    >
                      View current file
                    </a>
                  )}
                </div>
              </div>
              <label
                data-testid="portfolio-upload-label"
                className="inline-flex items-center gap-2 cursor-pointer bg-[#161615] text-[#F7F7F5] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#333]"
              >
                <Upload className="w-4 h-4" />
                {uploadingPortfolio ? "Uploading..." : portfolioFile?.url ? "Replace File" : "Upload PDF"}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={onPortfolioUpload}
                  data-testid="portfolio-upload-input"
                />
              </label>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
