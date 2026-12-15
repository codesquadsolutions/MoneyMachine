import { isHolidayLive } from "../content/holiday";

const FLAKES = [
  { left: "4%", delay: "0s", duration: "14s", size: 11, drift: "18px", opacity: 0.72, char: "❄" },
  { left: "11%", delay: "3s", duration: "17s", size: 7, drift: "-14px", opacity: 0.48, char: "✦" },
  { left: "18%", delay: "7s", duration: "15s", size: 13, drift: "22px", opacity: 0.68, char: "❄" },
  { left: "27%", delay: "1s", duration: "19s", size: 6, drift: "-10px", opacity: 0.42, char: "·" },
  { left: "35%", delay: "5s", duration: "13s", size: 12, drift: "16px", opacity: 0.62, char: "❄" },
  { left: "44%", delay: "9s", duration: "18s", size: 9, drift: "-20px", opacity: 0.52, char: "❅" },
  { left: "52%", delay: "2s", duration: "16s", size: 10, drift: "12px", opacity: 0.58, char: "❄" },
  { left: "61%", delay: "6s", duration: "20s", size: 7, drift: "-8px", opacity: 0.44, char: "✦" },
  { left: "69%", delay: "11s", duration: "14s", size: 13, drift: "24px", opacity: 0.7, char: "❄" },
  { left: "76%", delay: "4s", duration: "17s", size: 6, drift: "-16px", opacity: 0.4, char: "·" },
  { left: "84%", delay: "8s", duration: "15s", size: 11, drift: "14px", opacity: 0.6, char: "❅" },
  { left: "91%", delay: "0.5s", duration: "19s", size: 8, drift: "-12px", opacity: 0.5, char: "❄" },
  { left: "96%", delay: "10s", duration: "16s", size: 7, drift: "10px", opacity: 0.46, char: "✦" },
  { left: "22%", delay: "13s", duration: "21s", size: 5, drift: "8px", opacity: 0.38, char: "·" },
  { left: "58%", delay: "15s", duration: "22s", size: 10, drift: "-18px", opacity: 0.55, char: "❄" },
  { left: "48%", delay: "12s", duration: "18s", size: 6, drift: "20px", opacity: 0.42, char: "·" },
  { left: "8%", delay: "16s", duration: "20s", size: 8, drift: "14px", opacity: 0.5, char: "❅" },
  { left: "72%", delay: "14s", duration: "19s", size: 9, drift: "-22px", opacity: 0.48, char: "❄" },
];

const LIGHTS = 22;

/** ~25% seasonal layer; removed automatically when the holiday window ends. */
export function ChristmasAccent() {
  if (!isHolidayLive()) return null;

  return (
    <div className="xmas" aria-hidden="true">
      <div className="xmas-corner xmas-corner-tl" />
      <div className="xmas-corner xmas-corner-tr" />
      <div className="xmas-corner xmas-corner-bl" />
      <div className="xmas-corner xmas-corner-br" />
      <div className="xmas-lights">
        {Array.from({ length: LIGHTS }, (_, i) => (
          <span
            key={i}
            className={`xmas-bulb xmas-bulb-${i % 3}`}
            style={{ animationDelay: `${(i % 6) * 0.35}s` }}
          />
        ))}
      </div>
      <div className="xmas-snow">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="xmas-flake"
            style={{
              left: f.left,
              fontSize: f.size,
              opacity: f.opacity,
              animationDelay: f.delay,
              animationDuration: f.duration,
              "--xmas-drift": f.drift,
            }}
          >
            {f.char}
          </span>
        ))}
      </div>
    </div>
  );
}
