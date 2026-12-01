export function createMusicFade(audio, volume) {
  const fadeIn = 1.15;
  const fadeOut = 1.6;
  let context;
  let gain;

  function apply(reset = false) {
    const remaining = Number.isFinite(audio.duration) ? audio.duration - audio.currentTime : fadeOut;
    const envelope = reset ? 0 : Math.min(1, audio.currentTime / fadeIn, Math.max(0, remaining) / fadeOut);
    const level = volume() * envelope;
    if (!gain) {
      audio.volume = level;
      return;
    }
    const now = context.currentTime;
    if (reset) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
    } else {
      gain.gain.setTargetAtTime(level, now, .09);
    }
  }

  audio.addEventListener("timeupdate", () => apply());
  audio.addEventListener("playing", () => apply());

  return {
    prepare() {
      const AudioEngine = window.AudioContext || window.webkitAudioContext;
      if (AudioEngine && !context) {
        try {
          context = new AudioEngine();
          gain = context.createGain();
          gain.gain.value = 0;
          const source = context.createMediaElementSource(audio);
          source.connect(gain);
          gain.connect(context.destination);
          audio.volume = 1;
        } catch {
          gain = undefined;
        }
      }
      if (gain && context.state !== "running") void context.resume().catch(() => {});
      apply(audio.currentTime < .05);
    },
    update: apply
  };
}
