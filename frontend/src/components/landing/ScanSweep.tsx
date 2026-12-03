/** Garis pindai yang menyapu foto; geraknya dari kelas .hero-scan di globals.css. */
export function ScanSweep() {
  return (
    <div aria-hidden="true" className="hero-scan pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 bottom-0 h-1/5 bg-gradient-to-b from-transparent to-brand-300/40" />
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/90" />
    </div>
  );
}
