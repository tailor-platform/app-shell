// Soft brand-blue glow on both sides of the hero and canvas, drawn in CSS (home.css,
// `.home-aurora`). The canvas itself is opaque, so the glow shows only in the side
// margins. Hidden on phones, where those margins are too thin to show it.
export function ShowcaseAurora() {
  return (
    <div
      aria-hidden
      className="home-aurora pointer-events-none absolute inset-x-0 top-0 bottom-16 -z-10 max-md:hidden"
    >
      <span className="home-aurora-glow home-aurora-left" />
      <span className="home-aurora-glow home-aurora-right" />
    </div>
  );
}
