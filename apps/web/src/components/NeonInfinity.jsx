import { NEON_TRACK, NEON_VIEWBOX } from "../content/neonTrack";

/**
 * The neon infinity from the Flipur Chrome extension popup (same image, same highlight track).
 *  - inf-base:   the extension's own artwork, unchanged (public/neon/infinity.png)
 *  - inf-smoke:  two soft blurred copies that rise, drift and fade (transform/opacity only, so it stays light)
 *  - inf-spark:  the white highlight that travels along the neon line (copied from the popup)
 * Motion stops for visitors who ask for reduced motion.
 */
export function NeonInfinity() {
  return (
    <div className="inf" role="img" aria-label="Flipur neon infinity logo">
      <div className="inf-halo" aria-hidden="true" />
      <div className="inf-stage" aria-hidden="true">
        <img
          className="inf-base"
          src="/neon/infinity.png"
          alt=""
          width="559"
          height="312"
          decoding="async"
          fetchPriority="high"
          draggable="false"
        />
        <img className="inf-smoke inf-smoke-a" src="/neon/infinity.png" alt="" width="559" height="312" draggable="false" />
        <img className="inf-smoke inf-smoke-b" src="/neon/infinity.png" alt="" width="559" height="312" draggable="false" />
        <svg className="inf-spark" viewBox={NEON_VIEWBOX} focusable="false">
          <defs>
            <path id="inf-trk" fill="none" pathLength="1000" d={NEON_TRACK} />
            <filter id="inf-bl" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="3.4" />
            </filter>
          </defs>
          <use href="#inf-trk" className="isp glow" filter="url(#inf-bl)" />
          <use href="#inf-trk" className="isp t1" />
          <use href="#inf-trk" className="isp t2" />
          <use href="#inf-trk" className="isp core" />
        </svg>
      </div>
    </div>
  );
}
