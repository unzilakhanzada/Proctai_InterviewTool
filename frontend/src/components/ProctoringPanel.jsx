// ProctoringPanel.jsx — Camera + stats sidebar
export default function ProctoringPanel({ videoRef, stats }) {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"/>
        <span className="text-xs text-slate-400">Camera Active</span>
      </div>
      <video ref={videoRef} autoPlay muted playsInline className="w-full aspect-video object-cover"/>
      <div className="px-3 py-2.5 space-y-1.5">
        <p className="text-xs text-slate-600 mb-1">Proctoring</p>
        {[['Tab switches', stats.tab_switches],['Multiple faces', stats.multi_face],
          ['Phone', stats.phone_detected],['Face missing', stats.no_face]].map(([l,v]) => (
          <div key={l} className="flex justify-between text-xs">
            <span className="text-slate-500">{l}</span>
            <span className={v>0?'text-red-400 font-bold':'text-green-400'}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
