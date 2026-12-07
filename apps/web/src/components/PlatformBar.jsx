import { PLATFORM_DISCLAIMER, platforms } from "../content/marketing";

export function PlatformBar() {
  return (
    <div className="bar">
      <div className="w platforms">
        <p className="platforms-kicker">Works in Chrome on these web trading platforms.</p>
        <ul className="logo-row">
          {platforms.map((item) => (
            <li key={item.name} className="platform-name">
              {item.name}
            </li>
          ))}
        </ul>
        <p className="platforms-note">{PLATFORM_DISCLAIMER}</p>
      </div>
    </div>
  );
}
