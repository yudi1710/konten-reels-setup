// SFX dan musik latar disintesis dengan ffmpeg: tidak perlu unduh, bebas lisensi.
const path = require('path');
const fs = require('fs');

const SFX = {
  whoosh: ['(random(0)*2-1)*sin(PI*min(1,t/0.7))^3', 0.7, 'bandpass=f=900:w=1400,volume=1.6'],
  boom: ['0.9*sin(2*PI*(58-30*t)*t)*exp(-2.6*t)+0.35*(random(0)*2-1)*exp(-6*t)', 1.8, 'lowpass=f=900,volume=1.4'],
  thud: ['sin(2*PI*(90-50*t)*t)*exp(-9*t)+0.2*(random(0)*2-1)*exp(-25*t)', 0.6, 'lowpass=f=1200,volume=1.3'],
  tick: ['sin(2*PI*1500*t)*exp(-55*t)', 0.15, 'volume=0.35'],
  pop: ['sin(2*PI*(380+900*t)*t)*exp(-22*t)', 0.3, 'volume=0.7'],
  ding: ['(0.6*sin(2*PI*1320*t)+0.3*sin(2*PI*1980*t))*exp(-5*t)', 1.0, 'volume=0.35'],
  zip: ['(random(0)*2-1)*pow(0.5+0.5*sin(2*PI*(38+30*t)*t),6)*min(1,t*12)*max(0,1-t/0.55)', 0.6, 'highpass=f=1800,lowpass=f=7000,volume=2.2'],
  riser: ['(random(0)*2-1)*pow(t/1.5,2)*0.6+0.25*sin(2*PI*(200+500*t*t)*t)*pow(t/1.5,2)', 1.5, 'bandpass=f=2000:w=3000,volume=1.2'],
  scan: ['0.25*sin(2*PI*(400+600*t)*t)*sin(PI*min(1,t/1.1))', 1.1, 'lowpass=f=2500,volume=0.5'],
  shutter: ['(random(0)*2-1)*(exp(-60*t)+0.7*exp(-60*max(0,t-0.08))*gt(t,0.08))', 0.25, 'highpass=f=1500,volume=1.0'],
};

const MUSIC = {
  'dark-drone': '0.16*sin(2*PI*55*t)*(0.7+0.3*sin(2*PI*0.11*t))+0.12*sin(2*PI*82.41*t)*(0.6+0.4*sin(2*PI*0.07*t+1))+0.09*sin(2*PI*110*t)+0.05*sin(2*PI*164.81*t)*(0.5+0.5*sin(2*PI*0.2*t))+0.025*sin(2*PI*659.25*t)*(0.5+0.5*sin(2*PI*0.5*t))+0.05*sin(2*PI*55*t)*exp(-8*mod(t,0.9375))',
  'tension': '0.14*sin(2*PI*49*t)*(0.7+0.3*sin(2*PI*0.13*t))+0.1*sin(2*PI*73.42*t)+0.06*sin(2*PI*103.83*t)*(0.5+0.5*sin(2*PI*0.3*t))+0.08*sin(2*PI*49*t)*exp(-10*mod(t,0.75))+0.02*(random(0)*2-1)*exp(-30*mod(t,0.375))',
  'warm': '0.12*sin(2*PI*65.41*t)+0.09*sin(2*PI*98*t)*(0.6+0.4*sin(2*PI*0.09*t))+0.07*sin(2*PI*130.81*t)+0.05*sin(2*PI*164.81*t)*(0.5+0.5*sin(2*PI*0.15*t+2))+0.03*sin(2*PI*523.25*t)*(0.5+0.5*sin(2*PI*0.4*t))',
};

function synth(dir, ff, name, expr, dur, af) {
  const out = path.join(dir, `sfx_${name}.wav`);
  if (!fs.existsSync(out)) ff(['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${dur}`, '-af', af, '-ac', '2', out]);
  return out;
}
function synthSfx(dir, ff) {
  const o = {};
  for (const [n, [e, d, af]] of Object.entries(SFX)) o[n] = synth(dir, ff, n, e, d, af);
  return o;
}
function synthMusic(dir, ff, preset, total) {
  const expr = MUSIC[preset] || MUSIC['dark-drone'];
  const out = path.join(dir, `music_${preset}.wav`);
  ff(['-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${total + 0.5}`, '-af', `lowpass=f=1600,afade=t=in:d=1.2,afade=t=out:st=${(total - 1.6).toFixed(2)}:d=1.6,volume=0.55`, '-ac', '2', out]);
  return out;
}

module.exports = { synthSfx, synthMusic, SFX_NAMES: Object.keys(SFX), MUSIC_NAMES: Object.keys(MUSIC) };
