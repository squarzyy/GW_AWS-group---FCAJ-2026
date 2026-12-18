const SOUND_PATH = "/assets/pass_me_bro/textures/Sound/";
const SOUND_FILES = {
  bounce: `${SOUND_PATH}bounce.ogg`,
  catch: `${SOUND_PATH}catch.ogg`,
  rim: `${SOUND_PATH}rim.ogg`,
  swish: `${SOUND_PATH}swish.ogg`
};

const keyFor = name => `pmb-${name}`;

function getSoundSettings() {
  try {
    return JSON.parse(localStorage.getItem("pmb-options") || "{}") || {};
  } catch {
    return {};
  }
}

export function preloadGameSounds(scene) {
  for (const [name, path] of Object.entries(SOUND_FILES)) {
    const key = keyFor(name);
    if (!scene.cache.audio.exists(key)) scene.load.audio(key, path);
  }
}

export function playGameSound(scene, name, volume = 1) {
  const settings = getSoundSettings();
  const sfx = Math.max(0, Math.min(100, Number(settings.sfx ?? 80))) / 100;

  if (settings.mute || !sfx || !scene?.cache.audio.exists(keyFor(name))) return;

  scene.sound.play(keyFor(name), { volume: Math.min(1, volume * sfx) });
}
