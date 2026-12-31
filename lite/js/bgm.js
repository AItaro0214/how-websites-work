// Background music, off at first: the file (about 0.7 MB) is fetched only when the visitor turns it on.
// The file holds one loop plus its first 2 s again; looping from 0.5 s to 0.5 s + LOOP hides the encoder padding.
const LOOP = (32 * 4 * 60) / 76, START = 0.5, VOLUME = 0.5;

export function initBGM(button) {
  let ctx = null, gain = null, src = null, on = false;
  const show = () => { button.classList.toggle('on', on); button.setAttribute('aria-pressed', String(on)); button.querySelector('span').textContent = on ? 'BGM ON' : 'BGM OFF'; };
  async function start() {
    if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); }
    if (ctx.state !== 'running') await ctx.resume();
    if (!src) {
      button.classList.add('loading');
      const buf = await ctx.decodeAudioData(await (await fetch('audio/bgm.m4a')).arrayBuffer());
      button.classList.remove('loading');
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
  button.addEventListener('click', () => { on = !on; show(); on ? start().catch(() => { on = false; show(); }) : stop(); });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  show();
}
