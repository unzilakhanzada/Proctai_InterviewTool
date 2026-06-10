export default function Layout({ children, title }) {
  return (
    <div className="min-h-screen bg-dark text-white font-sans">
      {title && (
        <header className="border-b border-border px-6 py-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white text-sm font-bold">P</div>
          <span className="font-semibold text-white tracking-wide">ProctorAI</span>
          {title && <span className="ml-auto text-slate-400 text-sm">{title}</span>}
        </header>
      )}
      <main>{children}</main>
    </div>
  )
}
