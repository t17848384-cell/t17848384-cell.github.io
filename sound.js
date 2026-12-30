'use strict';
const byId = id => document.getElementById(id);
const dial = byId('dial');
const pageURL = new URL(location.href);
let angle = 55;
let audio;
function language(zh) {
  document.documentElement.lang = zh ? 'zh' : 'en';
  byId('lang').textContent = zh ? 'EN' : '中文';
  dial.setAttribute('aria-label', zh ? '声源方位角' : 'Source azimuth');
}
language((pageURL.searchParams.get('lang') || navigator.language).startsWith('zh'));
byId('lang').onclick = () => {
  language(document.documentElement.lang !== 'zh');
  const url = new URL(location.href);
  url.searchParams.set('lang', document.documentElement.lang);
  if (url.protocol.startsWith('http')) history.replaceState(null, '', url);
};
byId('print').onclick = () => window.print();
for (let i = 0; i < 360; i += 3) {
  const tick = document.createElementNS('http://www.w3.org/2000/svg','path');
  tick.setAttribute('d', i % 15 ? 'M0 -197v5' : 'M0 -205v13');
  tick.setAttribute('transform','rotate(' + i + ')');
  byId('ticks').appendChild(tick);
}
const pan = () => Math.sin(angle * Math.PI / 180);
function point(value) {
  angle = (Math.round(value) + 360) % 360;
  dial.setAttribute('aria-valuenow',angle);
  dial.setAttribute('aria-valuetext',angle + '°');
  byId('needle').setAttribute('transform','rotate(' + angle + ')');
  byId('angle').value = String(angle).padStart(3,'0') + '°';
  document.querySelectorAll('[data-angle]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.angle) === angle));
  });
  const theta = (pan()+1)*Math.PI/4;
  byId('left').style.width = Math.cos(theta)*100 + '%';
  byId('right').style.width = Math.sin(theta)*100 + '%';
}
point(angle);
function drag(e) {
  const box = dial.getBoundingClientRect();
  const x = e.clientX - box.left - box.width/2;
  const y = box.top + box.height/2 - e.clientY;
  if (Math.hypot(x,y)>6) point(Math.atan2(x,y)*180/Math.PI);
}
dial.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  dial.setPointerCapture(e.pointerId);
  drag(e);
};
dial.onpointermove = e => {if (dial.hasPointerCapture(e.pointerId)) drag(e)};
dial.onkeydown = e => {
  const directions = {ArrowLeft:-1, ArrowDown:-1, ArrowRight:1, ArrowUp:1, Home:-angle, End:359-angle, PageUp:15, PageDown:-15};
  if (!Object.hasOwn(directions,e.key)) return;
  e.preventDefault();
  point(angle+directions[e.key]);
};
async function listen() {
  try {
    audio ||= new AudioContext();
    await audio.resume();
    const start = audio.currentTime;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const stereo = audio.createStereoPanner();
    stereo.pan.value = pan();
    tone.frequency.value = 520;
    volume.gain.setValueAtTime(0,start);
    volume.gain.linearRampToValueAtTime(.065,start+.018);
    volume.gain.exponentialRampToValueAtTime(.0001,start+.44);
    tone.connect(volume).connect(stereo).connect(audio.destination);
    tone.start(start);
    tone.stop(start+.45);
  } catch {
    byId('tip').textContent = document.documentElement.lang === 'zh' ?
      '当前浏览器无法播放试听音。你仍可观察左右声道的增益。' :
      'Audio unavailable. The meters still show the left and right gains.';
    byId('tip').setAttribute('role','alert');
  }
}
byId('play').onclick = listen;
document.querySelectorAll('[data-angle]').forEach(button => {
  button.onclick = () => {
    point(Number(button.dataset.angle));
    listen();
  };
});
