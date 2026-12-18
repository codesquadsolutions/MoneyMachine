import { stats, testimonials } from "../content/socialProof";

export function StatsRow() {
  return (
    <div className="trust-stats" aria-label="Quick facts">
      {stats.map((item) => (
        <div className="trust-stat" key={item.label}>
          <b>{item.value}</b>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Renders only when real, permitted customer quotes exist in content/socialProof.js. */
export function TestimonialsSection({ title = "Traders using Flipur" }) {
  if (!testimonials.length) return null;

  return (
    <section className="trust-section">
      <div className="w">
        <h2 className="trust-title">{title}</h2>
        <div className="trust-grid">
          {testimonials.map((t) => (
            <blockquote className="card trust-quote" key={t.name}>
              <p>&ldquo;{t.quote}&rdquo;</p>
              <div className="trust-quote-byline">
                <cite>{t.name}</cite>
                <span className="muted sm">{t.role}</span>
              </div>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
