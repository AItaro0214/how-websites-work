// Background music: a pre-rendered night-city piece (score: _vendor_src/bgm-score.mjs), looped without a gap.
// Browsers allow sound only after the visitor clicks or presses a key, so the music starts with the first gesture.
// The file holds one loop plus its first 2 s again; looping from 0.5 s to 0.5 s + LOOP inside it hides the encoder padding.
const LOOP = (32 * 4 * 60) / 76, START = 0.5, VOLUME = 0.55;

export function initBGM(button) {
  let ctx = null, gain = null, src = null, loading = null;
  let on = localStorage.getItem('bgm') !== 'off';
  const show = () => { button.classList.toggle('on', on); button.setAttribute('aria-pressed', String(on)); button.querySelector('span').textContent = on ? 'BGM ON' : 'BGM OFF'; };
  const file = () => (loading ??= fetch('assets/audio/bgm.m4a').then((r) => r.arrayBuffer()));
  async function start() {
    if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); }
    if (ctx.state !== 'running') await ctx.resume();
    if (!src) {
      const buf = await ctx.decodeAudioData((await file()).slice(0));
      if (src) return;
      src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = START; src.loopEnd = START + LOOP;
      src.connect(gain); src.start(0, START);
    }
    if (!on) return;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.8);
  }
  function stop() {
    if (!ctx) return;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  }
  button.addEventListener('click', () => {
    on = !on; localStorage.setItem('bgm', on ? 'on' : 'off'); show();
    on ? start() : stop();
  });
  // the first gesture anywhere starts the music (a click on the button itself is just the switch).
  // Some phones unlock sound only on a tap's end or click, so keep trying until the audio is running.
  const kinds = ['pointerdown', 'touchend', 'click', 'keydown'];
  const first = (e) => {
    if (ctx?.state === 'running') { kinds.forEach((k) => removeEventListener(k, first, true)); return; }
    if (on && !button.contains(e.target)) start();
  };
  kinds.forEach((k) => addEventListener(k, first, true));
  // quiet while the tab is hidden
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  setTimeout(file, 3000); // fetch ahead, so the music can start right away
  show();
}
