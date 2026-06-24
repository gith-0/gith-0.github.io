import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Download, Play } from "lucide-react";
import http, { resolveUrl } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import useLenis from "../lib/useLenis";

const youtubeEmbed = (url) => {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return `https://www.youtube.com/embed${u.pathname}`;
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (u.hostname.includes("vimeo.com")) {
      return `https://player.vimeo.com/video${u.pathname}`;
    }
  } catch {}
  return url;
};

const isFileVideo = (url) =>
  /\.(mp4|webm|mov|m4v)$/i.test(url || "");

export default function ProjectDetail() {
  useLenis();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [contact, setContact] = useState(null);
  const [portfolioFile, setPortfolioFile] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    http
      .get(`/projects/${id}`)
      .then(({ data }) => setProject(data))
      .catch(() => setNotFound(true));
    http.get("/contact").then(({ data }) => setContact(data));
    http.get("/portfolio-file").then(({ data }) => setPortfolioFile(data));
  }, [id]);

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] text-[#161615] flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-4">404</p>
          <h1 className="font-display text-5xl mb-6">Project not found.</h1>
          <Link
            to="/"
            data-testid="back-home-link"
            className="inline-flex items-center gap-2 underline underline-offset-4"
          >
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      </div>
    );
  }

  if (!project) return <div className="min-h-screen bg-[#F7F7F5]" />;

  const videoEmbed = youtubeEmbed(project.video_url);
  const isVideoFile = isFileVideo(project.video_url);

  return (
    <div className="bg-[#F7F7F5] text-[#161615]">
      <Navbar />

      {/* HERO */}
      <section
        data-testid="project-hero"
        className="relative h-[100svh] w-full overflow-hidden"
      >
        {(project.hero_image || project.thumbnail) && (
          <img
            src={resolveUrl(project.hero_image) || resolveUrl(project.thumbnail)}
            alt={project.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />
        <div className="relative z-10 h-full px-6 md:px-12 lg:px-24 pt-32 pb-14 flex flex-col justify-between text-[#F7F7F5]">
          <Link
            to="/"
            data-testid="project-back-link"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-white/85 hover:text-white w-fit"
          >
            <ArrowLeft className="w-4 h-4" /> All Projects
          </Link>
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-white/80 mb-5">
              {project.category}
            </p>
            <h1
              data-testid="project-title"
              className="font-display text-5xl md:text-7xl lg:text-[7rem] leading-[0.92] tracking-tight max-w-5xl"
            >
              {project.title}
            </h1>
          </div>
        </div>
      </section>

      {/* META */}
      <section className="px-6 md:px-12 lg:px-24 py-20 md:py-28 border-b border-[#E5E5E0]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          {[
            ["Location", project.location],
            ["Area", project.area],
            ["Year", project.year],
            ["Status", project.status],
          ].map(([k, v]) => (
            <div key={k} data-testid={`meta-${k.toLowerCase()}`}>
              <p className="text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-3">{k}</p>
              <p className="font-display text-2xl md:text-3xl">{v || "—"}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CONCEPT */}
      {project.concept && (
        <section className="px-6 md:px-12 lg:px-24 py-24 md:py-32">
          <div className="grid grid-cols-12 gap-8 md:gap-16">
            <div className="col-span-12 md:col-span-3">
              <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58]">Concept</p>
            </div>
            <div className="col-span-12 md:col-span-8 md:col-start-5">
              <p
                data-testid="project-concept"
                className="font-display text-2xl md:text-4xl leading-[1.25] tracking-tight text-[#161615] font-normal"
              >
                {project.concept}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* GALLERY */}
      {project.gallery?.length > 0 && (
        <section data-testid="gallery" className="px-6 md:px-12 lg:px-24 pb-24 md:pb-32">
          <div className="grid grid-cols-12 gap-8 md:gap-12">
            {project.gallery.map((g, i) => {
              const url = typeof g === "string" ? g : g.url;
              const caption = typeof g === "string" ? "" : (g.caption || "");
              const colClass =
                i % 4 === 0
                  ? "col-span-12"
                  : i % 4 === 1
                  ? "col-span-12 md:col-span-7 md:mt-16"
                  : i % 4 === 2
                  ? "col-span-12 md:col-span-5"
                  : "col-span-12 md:col-span-8 md:col-start-3";
              const aspectClass =
                i % 4 === 0
                  ? "aspect-[16/9]"
                  : i % 4 === 1
                  ? "aspect-[4/3]"
                  : i % 4 === 2
                  ? "aspect-[4/5]"
                  : "aspect-[16/10]";
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className={colClass}
                >
                  <div className={`${aspectClass} overflow-hidden bg-[#EAEAE6]`}>
                    <img
                      src={resolveUrl(url)}
                      alt={caption || `${project.title} ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {caption && (
                    <p
                      data-testid={`gallery-caption-${i}`}
                      className="mt-4 text-[11px] uppercase tracking-[0.28em] text-[#5C5C58] max-w-xl leading-relaxed flex gap-3"
                    >
                      <span className="text-[#161615]/40 shrink-0">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[#161615]/40 shrink-0">—</span>
                      <span>{caption}</span>
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIDEO */}
      {project.video_url && (
        <section data-testid="video-section" className="px-6 md:px-12 lg:px-24 pb-24 md:pb-32">
          <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-6">Film</p>
          <div className="aspect-video w-full bg-[#161615] overflow-hidden">
            {isVideoFile ? (
              <video controls className="w-full h-full" src={resolveUrl(project.video_url)} />
            ) : (
              <iframe
                src={videoEmbed}
                title="Project film"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full"
              />
            )}
          </div>
        </section>
      )}

      {/* DOWNLOADS */}
      <section
        data-testid="downloads-section"
        className="bg-[#161615] text-[#F7F7F5] px-6 md:px-12 lg:px-24 py-24 md:py-32"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-16">
          <div className="col-span-12 md:col-span-5">
            <p className="text-xs uppercase tracking-[0.25em] text-white/60 mb-6">Documents</p>
            <h2 className="font-display text-4xl md:text-6xl leading-[0.95] tracking-tight">
              Take it with you.
            </h2>
            <p className="mt-6 text-white/70 max-w-md leading-relaxed">
              The project monograph and the studio portfolio are available as printable
              documents.
            </p>
          </div>
          <div className="col-span-12 md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <a
              data-testid="download-project-pdf"
              href={project.pdf_url ? resolveUrl(project.pdf_url) : undefined}
              onClick={(e) => { if (!project.pdf_url) e.preventDefault(); }}
              target="_blank"
              rel="noreferrer"
              className={`group border border-white/20 px-6 py-8 flex flex-col justify-between min-h-[180px] ${
                project.pdf_url ? "hover:bg-white hover:text-[#161615]" : "opacity-50 cursor-not-allowed"
              } transition-colors duration-500`}
            >
              <p className="text-xs uppercase tracking-[0.25em] opacity-70">Project Monograph</p>
              <div className="flex items-end justify-between">
                <span className="font-display text-2xl">Download PDF</span>
                <Download className="w-5 h-5" />
              </div>
            </a>
            <a
              data-testid="download-portfolio-file"
              href={portfolioFile?.url ? resolveUrl(portfolioFile.url) : undefined}
              onClick={(e) => { if (!portfolioFile?.url) e.preventDefault(); }}
              target="_blank"
              rel="noreferrer"
              className={`group border border-white/20 px-6 py-8 flex flex-col justify-between min-h-[180px] ${
                portfolioFile?.url ? "hover:bg-white hover:text-[#161615]" : "opacity-50 cursor-not-allowed"
              } transition-colors duration-500`}
            >
              <p className="text-xs uppercase tracking-[0.25em] opacity-70">Studio Portfolio</p>
              <div className="flex items-end justify-between">
                <span className="font-display text-2xl">
                  {portfolioFile?.name || "Full Portfolio"}
                </span>
                <Download className="w-5 h-5" />
              </div>
            </a>
          </div>
        </div>
      </section>

      <Footer contact={contact} />
    </div>
  );
}
