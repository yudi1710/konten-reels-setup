// Render adegan MG ke canvas, dengan motion blur (rata-rata sub-frame).
const { createCanvas } = require('@napi-rs/canvas');
const { W, H, FPS, mergeTheme } = require('./core');
const scenes = require('./scenes');

function makeRenderer(sceneName, env, opts = {}) {
  const sc = scenes[sceneName];
  if (!sc) throw new Error(`Adegan "${sceneName}" tidak ada. Pilihan: ${Object.keys(scenes).join(', ')}`);
  env.th = env.th || mergeTheme();
  const K = Math.max(1, opts.motionBlur ?? 3), shutter = opts.shutter ?? 0.5;
  const work = createCanvas(W, H), wctx = work.getContext('2d');
  const acc = createCanvas(W, H), actx = acc.getContext('2d');
  return (t) => {
    if (K === 1) { wctx.setTransform(1, 0, 0, 1, 0, 0); sc.draw(wctx, t, env); return work; }
    for (let k = 0; k < K; k++) {
      const tt = Math.max(0, t + ((k + 0.5) / K - 0.5) * (shutter / FPS));
      wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.globalAlpha = 1; wctx.globalCompositeOperation = 'source-over';
      sc.draw(wctx, tt, env);
      actx.globalAlpha = 1 / (k + 1); actx.drawImage(work, 0, 0);
    }
    actx.globalAlpha = 1;
    return acc;
  };
}

module.exports = { makeRenderer, scenes };
