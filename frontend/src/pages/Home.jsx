import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import http, { resolveUrl } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import useLenis from "../lib/useLenis";

const HERO_FALLBACK =
  "https://images.unsplash.com/photo-1614595737476-42487331b8a1?crop=entropy&cs=srgb&fm=jpg&q=85&w=2000";

export default function Home() {
  useLenis();
  const [projects, setProjects] = useState([]);
  const [contact, setContact] = useState(null);
  const [hero, setHero] = useState(null);

  useEffect(() => {
    http.get("/projects").then(({ data }) => {
      setProjects(data);
      const heroPick = data.find((p) => p.span === "large") || data[0];
      setHero(heroPick);
    });
    http.get("/contact").then(({ data }) => setContact(data));
  }, []);

  const skills = contact?.skills || [];

  return (
    <div className="bg-[#F7F7F5] text-[#161615]">
      <Navbar />

      {/* HERO */}
      <section
        data-testid="hero-section"
        className="relative h-[100svh] w-full overflow-hidden"
      >
        <img
          src={resolveUrl(hero?.hero_image) || HERO_FALLBACK}
          alt="Featured architecture"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/55" />
        <div className="relative z-10 h-full flex flex-col justify-between px-6 md:px-12 lg:px-24 pt-32 pb-12 text-[#F7F7F5]">
          <div className="max-w-3xl">
            <p
              data-testid="hero-overline"
              className="text-xs uppercase tracking-[0.3em] text-white/80 mb-6"
            >
              Architecture · Interior · Research — Since 2011
            </p>
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-5xl md:text-7xl lg:text-[7.5rem] leading-[0.92] tracking-tight font-medium"
            >
              {contact?.architect_name || "Alessandro Moretti"}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 text-base md:text-lg max-w-xl text-white/85 font-light"
            >
              {contact?.title || "Architect & Spatial Designer"} — {contact?.intro || ""}
            </motion.p>
          </div>

          <div className="flex items-end justify-between gap-6 flex-wrap">
            <button
              data-testid="hero-view-projects-btn"
              onClick={() =>
                document.getElementById("work")?.scrollIntoView({ behavior: "smooth" })
              }
              className="group inline-flex items-center gap-3 bg-[#F7F7F5] text-[#161615] px-8 py-4 text-xs uppercase tracking-[0.2em] hover:bg-[#161615] hover:text-[#F7F7F5] transition-colors duration-500"
            >
              View Projects
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <div className="text-xs uppercase tracking-[0.22em] text-white/70">
              <p>Featured Work — {hero?.title || ""}</p>
              <p className="mt-1">{hero?.location || ""}</p>
            </div>
          </div>
        </div>
      </section>

      {/* WORK */}
      <section
        id="work"
        data-testid="projects-section"
        className="px-6 md:px-12 lg:px-24 py-24 md:py-40"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-12 items-end mb-16 md:mb-24">
          <div className="col-span-12 md:col-span-7">
            <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-4">
              Selected Work
            </p>
            <h2 className="font-display text-4xl md:text-6xl lg:text-7xl leading-[0.95] tracking-tight">
              An archive of<br/>built quiet.
            </h2>
          </div>
          <div className="col-span-12 md:col-span-4 md:col-start-9 text-sm text-[#5C5C58] max-w-sm">
            Each project is a careful negotiation between site, material, and silence —
            a slow study of how architecture should hold the body.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
          {projects.map((p, i) => {
            const isLarge = p.span === "large";
            const colSpan = isLarge ? "md:col-span-8" : "md:col-span-6";
            const aspect = isLarge ? "aspect-[16/10]" : "aspect-[4/5]";
            const offset = i % 3 === 1 ? "md:mt-24" : "";
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: (i % 3) * 0.08 }}
                className={`${colSpan} ${offset}`}
              >
                <Link
                  to={`/project/${p.id}`}
                  data-testid={`project-card-${p.id}`}
                  className="group block"
                >
                  <div className={`relative overflow-hidden ${aspect} bg-[#EAEAE6]`}>
                    {(p.thumbnail || p.hero_image) && (
                      <img
                        src={resolveUrl(p.thumbnail) || resolveUrl(p.hero_image)}
                        alt={p.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                      />
                    )}
                  </div>
                  <div className="flex items-start justify-between mt-6 gap-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">
                        {String(i + 1).padStart(2, "0")} · {p.category}
                      </p>
                      <h3 className="font-display text-2xl md:text-3xl tracking-tight">
                        {p.title}
                      </h3>
                      <p className="text-sm text-[#5C5C58] mt-1">
                        {p.location} — {p.year}
                      </p>
                    </div>
                    <ArrowUpRight className="w-5 h-5 mt-1 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ABOUT — the architect */}
      <section
        id="about"
        data-testid="about-section"
        className="px-6 md:px-12 lg:px-24 py-24 md:py-40 border-t border-[#E5E5E0]"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-16 items-center">
          {/* portrait */}
          <div className="col-span-12 md:col-span-5">
            <div
              data-testid="about-photo"
              className="relative aspect-[4/5] overflow-hidden bg-[#EAEAE6]"
            >
              {contact?.photo_url ? (
                <img
                  src={resolveUrl(contact.photo_url)}
                  alt={contact?.architect_name || "Architect portrait"}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03]"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display italic text-[11rem] leading-none text-[#161615]/12 select-none">
                    {(contact?.architect_name || "AM")
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none" />
            </div>
            <div className="mt-4 flex items-baseline justify-between text-[10px] uppercase tracking-[0.28em] text-[#5C5C58]">
              <span>↳ Portrait</span>
              <span>{contact?.architect_name?.split(" ").pop()}, MMXXVI</span>
            </div>
          </div>

          {/* text */}
          <div className="col-span-12 md:col-span-6 md:col-start-7">
            <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-6">
              About — Studio Principal
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl leading-[1] tracking-tight">
              <span className="block">{contact?.architect_name?.split(" ")[0] || "Alessandro"}</span>
              <span className="block italic text-[#8A8A85]">
                {contact?.architect_name?.split(" ").slice(1).join(" ") || "Moretti"}
              </span>
            </h2>
            <p className="mt-4 text-xs uppercase tracking-[0.25em] text-[#5C5C58]">
              {contact?.title || "Architect & Spatial Designer"}
            </p>

            <div className="mt-10 space-y-5 text-base md:text-lg text-[#3B3B38] font-light leading-relaxed max-w-xl">
              <p>
                {contact?.intro ||
                  "Crafting spaces of quiet precision — where light, material, and form converge into architecture that endures beyond style."}
              </p>
              <p>
                The studio works internationally on residential, cultural and civic commissions,
                always returning to the same question: how should a space hold the body that
                inhabits it?
              </p>
            </div>

            <div className="mt-10 flex items-center gap-8 text-xs uppercase tracking-[0.25em]">
              <a
                href="#contact"
                data-testid="about-contact-link"
                className="inline-flex items-center gap-2 hover:opacity-60 transition-opacity"
              >
                Get in touch
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <span className="text-[#8A8A85]">Milano · IT</span>
            </div>
          </div>
        </div>
      </section>

      {/* SKILLS */}
      <section
        id="skills"
        data-testid="skills-section"
        className="relative bg-[#EAEAE6] px-6 md:px-12 lg:px-24 py-24 md:py-40 overflow-hidden grain"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-16">
          <div className="col-span-12 md:col-span-5">
            <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-4">
              Practice
            </p>
            <h2 className="font-display text-4xl md:text-6xl leading-[0.95] tracking-tight">
              Tools of<br/>the drawing room.
            </h2>
            <p className="mt-8 text-base text-[#5C5C58] max-w-md font-light leading-relaxed">
              A discipline grounded in slow draughtsmanship and supported by a precise digital
              workshop. From parametric massing to construction documentation, every line
              passes through the studio twice.
            </p>
          </div>
          <div className="col-span-12 md:col-span-7">
            <ul
              className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-12"
              style={{
                gridAutoFlow: skills.length > 1 ? "column" : "row",
                gridTemplateRows: `repeat(${Math.ceil(skills.length / 2)}, minmax(0, 1fr))`,
              }}
            >
              {skills.map((s, i) => (
                <motion.li
                  key={s}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.04 }}
                  data-testid={`skill-${i}`}
                  className="group border-t border-[#161615]/20 py-5 flex items-baseline justify-between gap-4"
                >
                  <span className="font-display text-2xl md:text-3xl tracking-tight text-[#161615] transition-colors duration-300 group-hover:text-[#5C5C58]">
                    {s}
                  </span>
                  <span className="font-display italic text-lg text-[#161615]/45">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section
        id="contact"
        data-testid="contact-section"
        className="px-6 md:px-12 lg:px-24 py-24 md:py-40"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-16">
          <div className="col-span-12 md:col-span-7">
            <p className="text-xs uppercase tracking-[0.25em] text-[#5C5C58] mb-6">Contact</p>
            <h2 className="font-display text-5xl md:text-7xl lg:text-[8rem] leading-[0.9] tracking-tighter">
              Let’s build<br/>something quiet.
            </h2>
          </div>
          <div className="col-span-12 md:col-span-5 grid grid-cols-1 gap-8 text-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-2">Direct</p>
              <a
                data-testid="contact-email"
                href={`mailto:${contact?.email}`}
                className="font-display text-2xl md:text-3xl hover:opacity-60 transition-opacity"
              >
                {contact?.email}
              </a>
              <p data-testid="contact-phone" className="mt-2 text-[#5C5C58]">{contact?.phone}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#5C5C58] mb-3">Social</p>
              <div className="flex gap-6">
                <a data-testid="contact-instagram" href={contact?.instagram} target="_blank" rel="noreferrer" className="hover:opacity-60">Instagram</a>
                <a data-testid="contact-linkedin" href={contact?.linkedin} target="_blank" rel="noreferrer" className="hover:opacity-60">LinkedIn</a>
                <a data-testid="contact-behance" href={contact?.behance} target="_blank" rel="noreferrer" className="hover:opacity-60">Behance</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer contact={contact} />
    </div>
  );
}
