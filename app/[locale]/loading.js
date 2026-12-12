// Shown the instant a link is tapped, while the next page is prepared: no blank screen, no blink.
export default function Loading() {
  return (
    <div className="wrap rt-skel" aria-busy="true" aria-live="polite">
      <div className="sk sk-h" />
      <div className="sk sk-p" />
      <div className="sk-grid"><div className="sk sk-c" /><div className="sk sk-c" /><div className="sk sk-c" /></div>
    </div>
  );
}
