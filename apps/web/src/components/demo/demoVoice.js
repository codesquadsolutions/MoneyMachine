/**
 * Demo voice-overs: ElevenLabs clips in /demo-voice/.
 * Unlock AudioContext on a user gesture, then play decoded buffers on fill/stop/target.
 */

const CLIPS = {
  orderFilled: "/demo-voice/order-filled.mp3",
  stopThenTryFlipur: "/demo-voice/stop-loss-hit.mp3",
  targetHit: "/demo-voice/target-hit.mp3",
};

const FALLBACK_TEXT = {
  orderFilled: "Order filled.",
  stopThenTryFlipur: "Stop loss hit. Now try with Flipur on.",
  targetHit: "Target hit.",
};

/** @type {AudioContext | null} */
let ctx = null;
/** @type {Record<string, AudioBuffer>} */
const buffers = {};
/** @type {AudioBufferSourceNode | null} */
let currentSource = null;
/** @type {GainNode | null} */
let masterGain = null;
/** @type {HTMLAudioElement | null} */
let htmlFallback = null;
let speaking = false;
/** @type {Promise<void> | null} */
let loadPromise = null;

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function pickVoice() {
  if (!canSpeak()) return null;
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (!voices.length) return null;
  const prefer = [/aria/i, /jenny/i, /google us english/i, /en-us/i, /english/i];
  for (const re of prefer) {
    const hit = voices.find((v) => re.test(`${v.name} ${v.lang}`));
    if (hit) return hit;
  }
  return voices.find((v) => v.lang?.startsWith("en")) || voices[0];
}

function speakFallback(text) {
  if (!canSpeak() || !text) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if (voice) utter.voice = voice;
  utter.rate = 0.95;
  utter.pitch = 1;
  utter.volume = 1;
  utter.onend = () => {
    speaking = false;
  };
  utter.onerror = () => {
    speaking = false;
  };
  speaking = true;
  window.speechSynthesis.speak(utter);
}

function getCtx() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

async function loadBuffers() {
  const audioCtx = getCtx();
  if (!audioCtx) return;
  await Promise.all(
    Object.entries(CLIPS).map(async ([key, src]) => {
      if (buffers[key]) return;
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const raw = await res.arrayBuffer();
        buffers[key] = await audioCtx.decodeAudioData(raw.slice(0));
      } catch {
        /* HTMLAudio / speech fallback */
      }
    }),
  );
}

export function preloadDemoVoice() {
  if (typeof window === "undefined") return;
  getCtx();
  if (!loadPromise) loadPromise = loadBuffers();
}

/** Must run inside a click / key / pointer gesture. */
export function unlockDemoVoice() {
  if (typeof window === "undefined") return;
  const audioCtx = getCtx();
  if (!audioCtx) return;
  if (!loadPromise) loadPromise = loadBuffers();

  void (async () => {
    try {
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const silence = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
      const src = audioCtx.createBufferSource();
      src.buffer = silence;
      src.connect(masterGain || audioCtx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
  })();
}

export function stopDemoVoice() {
  if (currentSource) {
    try {
      currentSource.stop(0);
    } catch {
      /* already stopped */
    }
    try {
      currentSource.disconnect();
    } catch {
      /* ignore */
    }
    currentSource = null;
  }
  if (htmlFallback) {
    try {
      htmlFallback.pause();
      htmlFallback.currentTime = 0;
    } catch {
      /* ignore */
    }
    htmlFallback = null;
  }
  if (canSpeak()) window.speechSynthesis.cancel();
  speaking = false;
}

function playHtml(key, fallback) {
  const src = CLIPS[key];
  if (!src) {
    speakFallback(fallback);
    return;
  }
  const audio = new Audio(src);
  htmlFallback = audio;
  speaking = true;
  audio.onended = () => {
    if (htmlFallback === audio) htmlFallback = null;
    speaking = false;
  };
  audio.onerror = () => {
    if (htmlFallback === audio) htmlFallback = null;
    speaking = false;
    speakFallback(fallback);
  };
  const play = audio.play();
  if (play && typeof play.catch === "function") {
    play.catch(() => {
      if (htmlFallback === audio) htmlFallback = null;
      speaking = false;
      speakFallback(fallback);
    });
  }
}

async function playBuffer(key, fallback) {
  const audioCtx = getCtx();
  if (!loadPromise) loadPromise = loadBuffers();
  await loadPromise;

  if (!audioCtx || !buffers[key]) {
    playHtml(key, fallback);
    return;
  }

  try {
    if (audioCtx.state === "suspended") await audioCtx.resume();
  } catch {
    /* continue and try start anyway */
  }

  try {
    const source = audioCtx.createBufferSource();
    source.buffer = buffers[key];
    source.connect(masterGain || audioCtx.destination);
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      speaking = false;
    };
    currentSource = source;
    speaking = true;
    source.start(0);
  } catch {
    playHtml(key, fallback);
  }
}

/**
 * @param {"orderFilled"|"stopThenTryFlipur"|"targetHit"} key
 * @param {{ muted?: boolean }} [opts]
 */
export function speakDemoLine(key, opts = {}) {
  if (opts.muted || typeof window === "undefined") return;
  const fallback = FALLBACK_TEXT[key];
  if (!CLIPS[key] && !fallback) return;

  stopDemoVoice();
  void playBuffer(key, fallback);
}

export function isDemoVoiceSpeaking() {
  return speaking;
}
