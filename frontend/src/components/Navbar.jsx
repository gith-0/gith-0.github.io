import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isProjectDetail = pathname.startsWith("/project/");
  // On project detail page the hero is a full-bleed dark image — keep white-on-hero.
  // Everywhere else (including new split-screen home) use dark text.
  const lightText = isProjectDetail && !scrolled;

  return (
    <header
      data-testid="site-navbar"
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-[#F7F7F5]/85 backdrop-blur-xl border-b border-[#E5E5E0]"
          : isProjectDetail
          ? "bg-transparent"
          : "bg-[#F7F7F5]/0"
      }`}
    >
      <div className="px-6 md:px-12 lg:px-24 h-20 flex items-center justify-between">
        <Link
          to="/"
          data-testid="nav-logo"
          className={`font-display text-xl tracking-tight transition-colors ${
            lightText ? "text-[#F7F7F5]" : "text-[#161615]"
          }`}
        >
          Moretti<span className={lightText ? "text-white/60" : "text-[#8A8A85]"}>.</span>Studio
        </Link>
        <nav className="hidden md:flex items-center gap-10 text-[11px] uppercase tracking-[0.28em]">
          <Link
            to="/#work"
            data-testid="nav-work"
            className={`${lightText ? "text-[#F7F7F5]" : "text-[#161615]"} hover:opacity-60 transition-opacity`}
          >
            Work
          </Link>
          <Link
            to="/#skills"
            data-testid="nav-skills"
            className={`${lightText ? "text-[#F7F7F5]" : "text-[#161615]"} hover:opacity-60 transition-opacity`}
          >
            Practice
          </Link>
          <Link
            to="/#contact"
            data-testid="nav-contact"
            className={`${lightText ? "text-[#F7F7F5]" : "text-[#161615]"} hover:opacity-60 transition-opacity`}
          >
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}
