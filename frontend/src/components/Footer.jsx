export default function Footer({ contact }) {
  const year = new Date().getFullYear();
  return (
    <footer
      data-testid="site-footer"
      className="bg-[#161615] text-[#F7F7F5] px-6 md:px-12 lg:px-24 pt-24 pb-10"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 pb-16">
        <div className="md:col-span-7">
          <p className="text-xs uppercase tracking-[0.25em] text-[#8A8A85] mb-6">
            Established practice
          </p>
          <h2 className="font-display text-4xl md:text-6xl leading-[0.95] tracking-tight">
            Designing spaces<br/>that outlast the moment.
          </h2>
        </div>
        <div className="md:col-span-5 grid grid-cols-2 gap-8 text-sm">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A8A85] mb-3">Studio</p>
            <p>{contact?.email}</p>
            <p>{contact?.phone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A8A85] mb-3">Elsewhere</p>
            <p><a href={contact?.instagram} className="hover:text-white" target="_blank" rel="noreferrer">Instagram</a></p>
            <p><a href={contact?.linkedin} className="hover:text-white" target="_blank" rel="noreferrer">LinkedIn</a></p>
            <p><a href={contact?.behance} className="hover:text-white" target="_blank" rel="noreferrer">Behance</a></p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/15 pt-6 flex flex-col sm:flex-row justify-between text-xs uppercase tracking-[0.22em] text-[#8A8A85]">
        <span>© {year} {contact?.architect_name || "Moretti Studio"}</span>
        <a href="/admin/login" data-testid="footer-admin-link" className="hover:text-white">Admin</a>
      </div>
    </footer>
  );
}
