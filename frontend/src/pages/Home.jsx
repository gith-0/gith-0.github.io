import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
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

  // hero image parallax
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-20%"]);

  useEffect(() => {
    http.get("/projects").then(({ data }) => {
      setProjects(data);
      setHero(data.find((p) => p.span === "large") || data[0]);
    });
    http.get("/contact").then(({ data }) => setContact(data));
  }, []);

  const skills = contact?.skills || [];

  return (
    <div className="bg-[#F7F7F5] text-[#161615] overflow-x-hidden">
      <Navbar />

      {/* HERO — split editorial */}
      <section
        ref={heroRef}
        data-testid="hero-section"
        className="relative w-full min-h-[100svh] pt-28 md:pt-32 pb-12 md:pb-16"
      >
        <div className="px-6 md:px-12 lg:px-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
          {/* LEFT — typography column */}
          <motion.div
            style={{ y: textY }}
            className="lg:col-span-7 relative z-10"
          >
            <div className="flex items-center gap-6 mb-10">
              <span className="h-px w-12 bg-[#161615]" />
              <p
                data-testid="hero-overline"
                className="text-[11px] uppercase tracking-[0.32em] text-[#5C5C58]"
              >
                Studio of Architecture &amp; Spatial Research
              </p>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-[clamp(3.4rem,9vw,9rem)] leading-[0.88] tracking-[-0.02em] font-medium text-[#161615]"
            >
              {(contact?.architect_name || "Alessandro Moretti")
                .split(" ")
                .map((word, i) => (
                  <span key={i} className="block">
                    {word}
                    {i === 0 && (
                      <span className="font-display italic text-[#8A8A85]"> —</span>
                    )}
                  </span>
                ))}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-12 gap-6 max-w-3xl"
            >
              <p className="md:col-span-4 text-[11px] uppercase tracking-[0.28em] text-[#5C5C58] pt-1">
                {contact?.title || "Architect & Spatial Designer"}
              </p>
              <p className="md:col-span-8 text-base md:text-lg text-[#3B3B38] font-light leading-relaxed">
                {contact?.intro ||
                  "Crafting spaces of quiet precision — where light, material, and form converge into architecture that endures beyond style."}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-12 lg:mt-16 flex items-center gap-8 flex-wrap"
            >
              <button
                data-testid="hero-view-projects-btn"
                onClick={() =>
                  document.getElementById("work")?.scrollIntoView({ behavior: "smooth" })
                }
                className="group inline-flex items-center gap-3 bg-[#161615] text-[#F7F7F5] px-9 py-4 text-[11px] uppercase tracking-[0.28em] hover:bg-[#2a2a28] transition-colors duration-500"
              >
                View Projects
                <ArrowRight className="w-4 h-4 transition-transform duration-500 group-hover:translate-x-1.5" />
              </button>
              <a
                href="#contact"
                className="text-[11px] uppercase tracking-[0.28em] text-[#161615] underline-offset-[6px] hover:underline"
              >
                Commission a project
              </a>
            </motion.div>
          </motion.div>

          {/* RIGHT — image column */}
          <motion.div
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative"
          >
            <div className="relative aspect-[3/4] lg:aspect-[4/5] overflow-hidden bg-[#EAEAE6]">
              <motion.img
                style={{ y: imgY }}
                src={resolveUrl(hero?.hero_image) || HERO_FALLBACK}
                alt="Featured architecture"
                className="absolute inset-0 w-full h-[112%] object-cover"
              />
              <div className="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none" />
            </div>
            <div className="mt-4 flex items-baseline justify-between text-[10px] uppercase tracking-[0.28em] text-[#5C5C58]">
              <span>{hero?.title ? `↳ ${hero.title}` : "Featured Work"}</span>
              <span>{hero?.location || "Lake Como, IT"}</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* DETAIL STRIP */}
      <section className="border-y border-[#161615]/15">
        <div className="px-6 md:px-12 lg:px-24 grid grid-cols-2 md:grid-cols-4 divide-x divide-[#161615]/10">
          {[
            ["Founded", "MMXI"],
            ["Studio", "Milano · IT"],
            ["Projects Built", `${projects.length || "—"}`],
            ["Awards", "12+"],
          ].map(([k, v], i) => (
            <div key={k} className={`py-8 ${i === 0 ? "" : "pl-6 md:pl-8"}`}>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#8A8A85] mb-2">{k}</p>
              <p className="font-display text-2xl md:text-3xl tracking-tight">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WORK */}
      <section
        id="work"
        data-testid="projects-section"
        className="px-6 md:px-12 lg:px-24 py-24 md:py-40"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-12 items-end mb-20 md:mb-28">
          <div className="col-span-12 md:col-span-7">
            <div className="flex items-center gap-4 mb-6">
              <span className="h-px w-10 bg-[#161615]" />
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#5C5C58]">
                Selected Work — {String(projects.length).padStart(2, "0")} Projects
              </p>
            </div>
            <h2 className="font-display text-[clamp(2.6rem,7vw,6.5rem)] leading-[0.92] tracking-[-0.02em]">
              An archive of<br />
              <span className="italic text-[#8A8A85]">built quiet.</span>
            </h2>
          </div>
          <div className="col-span-12 md:col-span-4 md:col-start-9 text-sm text-[#5C5C58] max-w-sm leading-relaxed">
            Each project is a careful negotiation between site, material, and silence —
            a slow study of how architecture should hold the body.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-12 gap-y-24 md:gap-y-32">
          {projects.map((p, i) => {
            const isLarge = p.span === "large";
            const colSpan = isLarge ? "md:col-span-8" : "md:col-span-6";
            const aspect = isLarge ? "aspect-[16/10]" : "aspect-[4/5]";
            const offset = i % 3 === 1 ? "md:mt-28" : i % 3 === 2 ? "md:mt-12" : "";
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: (i % 3) * 0.05 }}
                className={`${colSpan} ${offset}`}
              >
                <Link
                  to={`/project/${p.id}`}
                  data-testid={`project-card-${p.id}`}
                  className="group block"
                >
                  <div className="flex items-baseline justify-between mb-4">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#5C5C58]">
                      {p.category}
                    </p>
                    <span className="font-display italic text-base text-[#161615]/40">
                      /{String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className={`relative overflow-hidden ${aspect} bg-[#EAEAE6]`}>
                    <img
                      src={resolveUrl(p.thumbnail) || resolveUrl(p.hero_image)}
                      alt={p.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-0 bg-[#161615]/0 group-hover:bg-[#161615]/10 transition-colors duration-700" />
                    <div className="absolute left-5 bottom-5 right-5 flex items-end justify-between text-[#F7F7F5] opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                      <span className="text-[10px] uppercase tracking-[0.3em] bg-[#161615]/85 backdrop-blur px-3 py-1.5">
                        View Project
                      </span>
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="flex items-start justify-between mt-6 gap-6">
                    <div>
                      <h3 className="font-display text-3xl md:text-4xl tracking-[-0.01em] leading-[1.05] transition-colors duration-300 group-hover:text-[#5C5C58]">
                        {p.title}
                      </h3>
                      <p className="text-sm text-[#5C5C58] mt-2">
                        {p.location}{p.location && p.year ? " — " : ""}{p.year}
                      </p>
                    </div>
                    <ArrowUpRight className="w-5 h-5 mt-2 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* PHILOSOPHY pull quote */}
      <section className="relative bg-[#161615] text-[#F7F7F5] px-6 md:px-12 lg:px-24 py-32 md:py-48 overflow-hidden">
        <div className="grid grid-cols-12 gap-8 md:gap-16 items-end">
          <div className="col-span-12 md:col-span-2">
            <p className="text-[10px] uppercase tracking-[0.32em] text-white/50">Manifesto</p>
          </div>
          <div className="col-span-12 md:col-span-10">
            <p className="font-display text-[clamp(1.75rem,4.2vw,3.5rem)] leading-[1.18] tracking-[-0.01em] text-[#F7F7F5] max-w-5xl">
              We design as if every wall must outlive its drawing —
              <span className="italic text-white/60"> slow, considered, almost silent.</span>
              The work is not a style but a temperament: a search for the spaces
              where light, material, and human gesture come quietly to rest.
            </p>
            <p className="mt-12 text-[10px] uppercase tracking-[0.32em] text-white/55">
              — {contact?.architect_name || "Alessandro Moretti"}, Principal
            </p>
          </div>
        </div>
      </section>

      {/* SKILLS */}
      <section
        id="skills"
        data-testid="skills-section"
        className="relative bg-[#EAEAE6] px-6 md:px-12 lg:px-24 py-24 md:py-40 overflow-hidden"
      >
        <div className="grid grid-cols-12 gap-8 md:gap-16">
          <div className="col-span-12 md:col-span-5">
            <div className="flex items-center gap-4 mb-6">
              <span className="h-px w-10 bg-[#161615]" />
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#5C5C58]">Practice</p>
            </div>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5.5rem)] leading-[0.95] tracking-[-0.02em]">
              Tools of<br />
              <span className="italic text-[#161615]/55">the drawing room.</span>
            </h2>
            <p className="mt-8 text-base text-[#3B3B38] max-w-md font-light leading-relaxed">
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
            <div className="flex items-center gap-4 mb-6">
              <span className="h-px w-10 bg-[#161615]" />
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#5C5C58]">Contact</p>
            </div>
            <h2 className="font-display text-[clamp(3rem,9vw,9rem)] leading-[0.88] tracking-[-0.025em]">
              Let&rsquo;s build<br />
              <span className="italic text-[#8A8A85]">something quiet.</span>
            </h2>
          </div>
          <div className="col-span-12 md:col-span-5 grid grid-cols-1 gap-10 text-sm self-end">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#5C5C58] mb-3">Direct</p>
              <a
                data-testid="contact-email"
                href={`mailto:${contact?.email}`}
                className="font-display text-3xl md:text-4xl tracking-tight relative inline-block group"
              >
                {contact?.email}
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-[#161615] transition-all duration-500 group-hover:w-full" />
              </a>
              <p data-testid="contact-phone" className="mt-3 text-[#5C5C58] tracking-wider">
                {contact?.phone}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#5C5C58] mb-3">Social</p>
              <div className="flex flex-wrap gap-x-8 gap-y-2 text-base">
                <a data-testid="contact-instagram" href={contact?.instagram} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1.5">
                  Instagram
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <a data-testid="contact-linkedin" href={contact?.linkedin} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1.5">
                  LinkedIn
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <a data-testid="contact-behance" href={contact?.behance} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1.5">
                  Behance
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer contact={contact} />
    </div>
  );
}
