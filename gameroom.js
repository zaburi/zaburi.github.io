const roomGames = {
  god: {
    title: "God of War III",
    studio: "Santa Monica Studio",
    description: "Kratos takes his war to Olympus. See the PlayStation remaster in action.",
    trailerKind: "Announce trailer",
    video: "WiVk9EKdjq4",
  },
  last: {
    title: "The Last of Us Part II",
    studio: "Naughty Dog",
    description: "Ellie leaves Jackson and heads west in this story of loss and revenge.",
    trailerKind: "Story trailer",
    video: "vhII1qlcZ4E",
  },
  uncharted: {
    title: "Uncharted 4: A Thief’s End",
    studio: "Naughty Dog",
    description: "Nathan Drake and his brother Sam follow a trail to a legendary pirate fortune.",
    trailerKind: "Story trailer",
    video: "hh5HV4iic1Y",
  },
  gta: {
    title: "Grand Theft Auto VI",
    studio: "Rockstar Games",
    description: "An easy score goes wrong for Jason and Lucia in Vice City and the state of Leonida.",
    trailerKind: "Trailer 2",
    video: "VQRLujxTm3c",
    art: "gta.jpg",
  },
  fortnite: {
    title: "Fortnite",
    studio: "Epic Games",
    description: "Drop into Zero Build, the battle royale mode that leaves building out of the fight.",
    trailerKind: "Zero Build trailer",
    video: "BIFM5e4OFfI",
  },
};

const room = document.body;
const gameButtons = [...room.querySelectorAll("[data-title-key]")];
const title = room.querySelector("#room-game-title");
const studio = room.querySelector("[data-studio]");
const description = room.querySelector("[data-game-description]");
const trailerKind = room.querySelector("[data-trailer-kind]");
const position = room.querySelector("[data-position]");
const status = room.querySelector("[data-room-status]");
const media = room.querySelector(".room-media");
const play = room.querySelector("[data-trailer-play]");
const youtube = room.querySelector("[data-youtube]");
const roomExit = room.querySelector("[data-room-exit]");
const sound = room.querySelector("[data-sound]");
const effects = room.querySelector("[data-effects-toggle]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const dialog = room.querySelector(".room-trailer-dialog");
const dialogTitle = room.querySelector("#room-trailer-title");
const dialogYoutube = room.querySelector("[data-dialog-youtube]");
const dialogClose = room.querySelector("[data-trailer-close]");
const player = room.querySelector("[data-video]");

function readPreference(key, fallback) {
  try {
    return localStorage.getItem(`portfolio.gameroom.${key}`) ?? fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(`portfolio.gameroom.${key}`, value);
  } catch {
    // The control also works when browser storage is unavailable.
  }
}

const watchUrl = game => `https://www.youtube.com/watch?v=${game.video}`;
const scenes = new Map([["god", media.querySelector(".room-scene")]]);
let current = "god";
let previewTimer;

for (const key of Object.keys(roomGames).slice(1)) {
  const image = new Image();
  image.alt = "";
  image.className = "room-scene";
  image.decoding = "async";
  image.loading = "eager";
  image.src = `assets/gameroom/${roomGames[key].art ?? `${key}.webp`}`;
  scenes.set(key, image);
  media.append(image);
}

function selectGame(button) {
  const key = button.dataset.titleKey;
  if (key === current) return;

  for (const [sceneKey, scene] of scenes) {
    scene.classList.toggle("is-prior", sceneKey === current);
    scene.classList.toggle("is-current", sceneKey === key);
    scene.classList.toggle("is-switching", sceneKey === key);
  }

  current = key;
  room.dataset.game = key;
  const game = roomGames[key];
  gameButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  title.textContent = game.title;
  studio.textContent = game.studio;
  description.textContent = game.description;
  trailerKind.textContent = game.trailerKind;
  position.textContent = String(gameButtons.indexOf(button) + 1).padStart(2, "0");
  play.href = youtube.href = watchUrl(game);
  status.textContent = `${game.title} selected`;
  playClickSound();
}

for (const button of gameButtons) {
  button.addEventListener("click", () => {
    clearTimeout(previewTimer);
    selectGame(button);
  });
  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => selectGame(button), 125);
  });
  button.addEventListener("pointerleave", () => clearTimeout(previewTimer));
}

// Keep Exit a normal same-origin link, including when this room opens in a fresh tab.
if (document.referrer) {
  const originPage = new URL(document.referrer);
  if (originPage.origin === location.origin && originPage.pathname !== location.pathname) {
    roomExit.href = originPage.href;
  }
}

document.addEventListener("keydown", event => {
  if (dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "Escape") {
    roomExit.click();
    return;
  }
  const backwards = event.key === "ArrowUp" || event.key === "ArrowLeft";
  const forwards = event.key === "ArrowDown" || event.key === "ArrowRight";
  if (!backwards && !forwards && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();
  clearTimeout(previewTimer);
  const active = gameButtons.findIndex(button => button.dataset.titleKey === current);
  const last = gameButtons.length - 1;
  const next = event.key === "Home" ? 0 : event.key === "End" ? last
    : (active + (backwards ? last : 1)) % gameButtons.length;
  const button = gameButtons[next];
  selectGame(button);
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
});

const Audio = window.AudioContext || window.webkitAudioContext;
let audio;
let roomVolume;
let soundEnabled = Boolean(Audio) && readPreference("sound", "off") === "on";
let effectsEnabled = readPreference("effects", "on") === "on";

function showToggle(button, enabled) {
  button.setAttribute("aria-pressed", String(enabled));
  button.querySelector(".room-control-state").textContent = enabled ? "On" : "Off";
}

function showSound() {
  showToggle(sound, soundEnabled);
  sound.querySelector("use").setAttribute("href", soundEnabled ? "#room-volume" : "#room-muted");
  sound.disabled = !Audio;
}

function showEffects() {
  const enabled = effectsEnabled && !reducedMotion.matches;
  room.dataset.effects = enabled ? "on" : "off";
  showToggle(effects, enabled);
  effects.disabled = reducedMotion.matches;
  effects.title = reducedMotion.matches ? "Disabled by your reduced-motion setting" : "";
}

function syncRoomVolume() {
  if (!roomVolume || audio.state === "closed") return;
  const target = soundEnabled && !dialog.open && !document.hidden ? .075 : 0;
  roomVolume.gain.setTargetAtTime(target, audio.currentTime, .16);
}

function activateSound() {
  if (!soundEnabled || !Audio) return;
  if (!audio) {
    try {
      audio = new Audio();
    } catch {
      soundEnabled = false;
      showSound();
      return;
    }
    roomVolume = audio.createGain();
    roomVolume.gain.value = 0;
    roomVolume.connect(audio.destination);

    const pad = audio.createGain();
    pad.gain.value = .2;
    pad.connect(roomVolume);
    for (const [frequency, volume] of [[110, .65], [164.81, .38], [220.6, .17], [277.18, .10]]) {
      const tone = audio.createOscillator();
      const level = audio.createGain();
      tone.frequency.value = frequency;
      level.gain.value = volume;
      tone.connect(level).connect(pad);
      tone.start();
    }

    const drift = audio.createOscillator();
    const depth = audio.createGain();
    drift.frequency.value = .087;
    depth.gain.value = .055;
    drift.connect(depth).connect(pad.gain);
    drift.start();
  }
  if (audio.state === "suspended") audio.resume().then(syncRoomVolume).catch(() => {});
  syncRoomVolume();
}

function playClickSound() {
  if (!soundEnabled || !audio || audio.state !== "running" || dialog.open || document.hidden) return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(590, now);
  oscillator.frequency.exponentialRampToValueAtTime(440, now + .075);
  volume.gain.setValueAtTime(.001, now);
  volume.gain.linearRampToValueAtTime(.29, now + .011);
  volume.gain.exponentialRampToValueAtTime(.001, now + .13);
  oscillator.connect(volume).connect(roomVolume);
  oscillator.start(now);
  oscillator.stop(now + .14);
}

showSound();
showEffects();
room.addEventListener("pointerdown", activateSound);
room.addEventListener("keydown", activateSound);
sound.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  savePreference("sound", soundEnabled ? "on" : "off");
  if (soundEnabled) activateSound();
  syncRoomVolume();
  showSound();
});
effects.addEventListener("click", () => {
  effectsEnabled = !effectsEnabled;
  savePreference("effects", effectsEnabled ? "on" : "off");
  showEffects();
});
reducedMotion.addEventListener("change", showEffects);
document.addEventListener("visibilitychange", syncRoomVolume);

play.addEventListener("click", event => {
  if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey || typeof dialog.showModal !== "function") return;
  event.preventDefault();
  clearTimeout(previewTimer);
  const game = roomGames[current];
  const iframe = document.createElement("iframe");
  const mute = soundEnabled ? "0" : "1";
  iframe.src = `https://www.youtube-nocookie.com/embed/${game.video}?autoplay=1&mute=${mute}&playsinline=1&rel=0`;
  iframe.title = `${game.title} trailer on YouTube`;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.allowFullscreen = true;
  dialogTitle.textContent = `${game.title} trailer`;
  dialogYoutube.href = watchUrl(game);
  player.replaceChildren(iframe);
  dialog.showModal();
  syncRoomVolume();
});

dialogClose.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  player.replaceChildren();
  play.focus({ preventScroll: true });
  syncRoomVolume();
});
