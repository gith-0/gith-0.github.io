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

  const onHome = pathname === "/";

  return (
    <header
      data-testid="site-navbar"
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        scrolled || !onHome ? "bg-[#F7F7F5]/85 backdrop-blur-xl border-b border-[#E5E5E0]" : "bg-transparent"
      }`}
    >
      <div className="px-6 md:px-12 lg:px-24 h-20 flex items-center justify-between">
        <Link
          to="/"
          data-testid="nav-logo"
          className={`font-display text-xl tracking-tight transition-colors ${
            scrolled || !onHome ? "text-[#161615]" : "text-[#F7F7F5]"
          }`}
        >
          Moretti<span className="text-[#8A8A85]">.</span>Studio
        </Link>
        <nav className="hidden md:flex items-center gap-10 text-xs uppercase tracking-[0.22em]">
          <Link
            to="/#work"
            data-testid="nav-work"
            className={`${scrolled || !onHome ? "text-[#161615]" : "text-[#F7F7F5]"} hover:opacity-60 transition-opacity`}
          >
            Work
          </Link>
          <Link
            to="/#skills"
            data-testid="nav-skills"
            className={`${scrolled || !onHome ? "text-[#161615]" : "text-[#F7F7F5]"} hover:opacity-60 transition-opacity`}
          >
            Practice
          </Link>
          <Link
            to="/#contact"
            data-testid="nav-contact"
            className={`${scrolled || !onHome ? "text-[#161615]" : "text-[#F7F7F5]"} hover:opacity-60 transition-opacity`}
          >
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}
