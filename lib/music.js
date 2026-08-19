let ctx = null;
let masterGain = null;
let musicAudio = null;
let playing = false;

function getMusicAudio() {
  if (!musicAudio) {
    musicAudio = new Audio(new URL("../assets/background-music.mp3", import.meta.url));
    musicAudio.loop = true;
    musicAudio.preload = "auto";
    musicAudio.volume = 0.18;
  }
  return musicAudio;
}

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.16;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

export function toggleMusic() {
  const audio = getMusicAudio();
  if (playing) {
    audio.pause();
    playing = false;
  } else {
    playing = true;
    audio.play().catch(() => {
      playing = false;
    });
  }
  return playing;
}

export function isMusicPlaying() {
  return playing;
}

// The classic "wah wah wah waaahh" fail sting — a descending muted-trumpet
// gag, synthesized fresh (sawtooth through a low-pass filter for that
// muted-brass buzz, with a slow pitch-bend down on the last note).
const SAD_TROMBONE = [
  { semitone: 0, dur: 0.3 },
  { semitone: -2, dur: 0.3 },
  { semitone: -4, dur: 0.3 },
  { semitone: -6, dur: 0.9, bend: -1.5 },
];

export function playSadTrombone() {
  const c = getCtx();
  if (c.state === "suspended") c.resume();

  const baseFreq = 220; // A3
  let t = c.currentTime + 0.02;

  for (const step of SAD_TROMBONE) {
    const freq = baseFreq * Math.pow(2, step.semitone / 12);
    const endFreq = step.bend ? baseFreq * Math.pow(2, (step.semitone + step.bend) / 12) : freq;

    const o = c.createOscillator();
    const filter = c.createBiquadFilter();
    const g = c.createGain();

    o.type = "sawtooth";
    o.frequency.setValueAtTime(freq, t);
    if (step.bend) o.frequency.linearRampToValueAtTime(endFreq, t + step.dur);

    filter.type = "lowpass";
    filter.frequency.value = 900;
    filter.Q.value = 1.5;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + step.dur);

    o.connect(filter);
    filter.connect(g);
    g.connect(masterGain);

    o.start(t);
    o.stop(t + step.dur + 0.05);

    t += step.dur;
  }
}

// Mounts a floating toggle button (once) so music can be started/stopped
// from any screen — login poster or profile alike.
export function mountMusicToggle() {
  if (document.getElementById("music-toggle")) return;

  const btn = document.createElement("button");
  btn.id = "music-toggle";
  btn.type = "button";
  btn.className = "music-toggle";
  btn.setAttribute("aria-pressed", "false");
  btn.title = "Toggle trail music";
  btn.textContent = "♪ Music";

  btn.addEventListener("click", () => {
    const isOn = toggleMusic();
    btn.classList.toggle("is-on", isOn);
    btn.setAttribute("aria-pressed", String(isOn));
    btn.textContent = isOn ? "♪ Music: On" : "♪ Music";
  });

  document.body.appendChild(btn);
}
