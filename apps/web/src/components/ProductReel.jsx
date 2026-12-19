const VIDEO_ID = "C6fJnj3DTmA";
const EMBED = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}`;
const WATCH = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
const CHANNEL = "https://www.youtube.com/@flipur";

export function YoutubeFollow() {
  return (
    <p className="insta">
      Watch on{" "}
      <a href={WATCH} target="_blank" rel="noopener noreferrer">
        YouTube
      </a>
      {" · "}
      <a href={CHANNEL} target="_blank" rel="noopener noreferrer">
        @flipur
      </a>
    </p>
  );
}

export function ProductReel() {
  return (
    <iframe
      className="reel-frame"
      src={EMBED}
      title="Flipur demo: same click, opposite side"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
