// The live fire (operator, 25 Dec 2026: docs/design/fire-2026-12-25): one small WebGL shader on a low-resolution canvas, and the
// sparks a saved Respect or Solidarity throws. Loaded only by a screen that shows it, never on help or crisis. It draws nothing
// while the page is hidden or the fire is out of view, and gives way to the still flame when the phone has no WebGL, loses it,
// or can't keep up. Decoration only: everything it says is also in words.
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}';
const FRAG = `precision mediump float;varying vec2 v;uniform float t,l;
float h(vec2 p){p=fract(p*vec2(.3183,.3678)+.1);p+=dot(p,p+19.19);return fract(p.x*p.y*95.43);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.1;a*=.5;}return s;}
void main(){float y=v.y/l,x=(v.x-.5)*2.,w=b(vec2(x*2.4+7.,y*2.3-t*1.55)),s=b(vec2(x*4.+2.,y*4.-t*2.5));
x+=(w-.5)*(.18+y*.75);float body=.70*pow(max(0.,1.-y),.62)*smoothstep(-.05,.16,y)*mix(.72,1.,min(l,1.));
float d=body-abs(x)*1.02+(s-.5)*.34*smoothstep(0.,.45,y),c=smoothstep(0.,.34,d),hot=smoothstep(.12,.52,d-y*.16);
vec3 k=mix(mix(vec3(.80,.20,.05),vec3(1.,.50,.12),c),vec3(1.,.86,.50),hot);float a=c*(1.-smoothstep(.8,1.05,y));gl_FragColor=vec4(k*a,a*.96);}`;
const FRAME = 33; // about 30 a second
const SLOW = 75; // a frame that took this long is one the phone struggled with
const LEVEL = 0.8, LOWEST = 0.7;

/** @param {HTMLCanvasElement} canvas */
function flame(canvas) {
  const g = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!g) return null;
  const p = g.createProgram();
  for (const [type, src] of /** @type {[number, string][]} */ ([[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]])) {
    const s = /** @type {WebGLShader} */ (g.createShader(type));
    g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s);
  }
  g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) return null;
  g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const t = g.getUniformLocation(p, 't'), l = g.getUniformLocation(p, 'l');
  return {
    draw(/** @type {number} */ secs, /** @type {number} */ level) {
      g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      g.uniform1f(t, secs); g.uniform1f(l, level); g.drawArrays(g.TRIANGLES, 0, 3);
    },
    end() { g.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}

/**
 * Light it. `onState(true)` once the first frame is drawn, `onState(false)` when the still flame must take over again.
 * @param {HTMLCanvasElement} canvas @param {HTMLCanvasElement | null} sky where sparks are drawn; null for none
 * @param {(live: boolean) => void} onState
 */
export function light(canvas, sky, onState) {
  const fire = flame(canvas);
  if (!fire) { onState(false); return { spark() {}, level() {}, out() {} }; }
  const pen = sky?.getContext('2d') ?? null;
  const glow = getComputedStyle(canvas), hot = glow.getPropertyValue('--z-paper'), warm = glow.getPropertyValue('--z-glow');
  /** @type {{ x: number, y: number, vx: number, vy: number, left: number, r: number }[]} */
  let bits = [];
  let level = LEVEL, frame = 0, last = 0, kick = 0, inView = true, over = false, slow = 0, shown = false;
  const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };
  const go = () => { if (!frame && !over && inView && !document.hidden) frame = requestAnimationFrame(tick); };
  function out() {
    if (over) return;
    over = true; stop(); watch.disconnect(); document.removeEventListener('visibilitychange', seen); canvas.removeEventListener('webglcontextlost', lost);
    pen?.clearRect(0, 0, sky?.width ?? 0, sky?.height ?? 0); fire?.end();
  }
  const lost = () => { out(); onState(false); };
  function tick(/** @type {number} */ now) {
    frame = requestAnimationFrame(tick);
    const took = now - last;
    if (last && took < FRAME) return;
    // step down by itself: a coarser fire first, then the still one
    if (last) slow = took > SLOW ? slow + 1 : Math.max(0, slow - 0.25);
    last = now;
    if (slow > 12) { if (canvas.width <= 64) { lost(); return; } canvas.width >>= 1; canvas.height >>= 1; slow = 0; }
    kick *= 0.93;
    fire?.draw(now / 1000, level + kick);
    if (!shown) { shown = true; onState(true); }
    if (pen && sky && bits.length) {
      if (sky.width !== sky.clientWidth || sky.height !== sky.clientHeight) { sky.width = sky.clientWidth; sky.height = sky.clientHeight; }
      pen.clearRect(0, 0, sky.width, sky.height);
      for (const b of bits) {
        b.x += b.vx * 2; b.y += b.vy * 2; b.vy *= 0.95; b.left -= 0.032;
        pen.globalAlpha = Math.max(0, b.left); pen.fillStyle = b.left > 0.6 ? hot : warm;
        pen.beginPath(); pen.arc(b.x, b.y, b.r, 0, 7); pen.fill();
      }
      bits = bits.filter((b) => b.left > 0);
      if (!bits.length) pen.clearRect(0, 0, sky.width, sky.height);
    }
  }
  const seen = () => (document.hidden ? stop() : go());
  const watch = new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) go(); else stop(); });
  watch.observe(canvas); document.addEventListener('visibilitychange', seen); canvas.addEventListener('webglcontextlost', lost);
  go();
  return {
    spark() {
      if (over || !frame) return;
      kick = 0.32;
      if (!sky) return;
      const f = canvas.getBoundingClientRect(), s = sky.getBoundingClientRect(), x = f.left - s.left + f.width / 2, y = f.top - s.top + f.height * 0.86;
      for (let i = 0; i < 46; i++) bits.push({ x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 2.4, vy: -2 - Math.random() * 4.4, left: 1, r: 1.1 + Math.random() * 2.2 });
    },
    /** How high it burns. Never so low that it looks like going out: no man's pick may do that. @param {number} to */
    level(to) { level = Math.max(LOWEST, to); },
    out
  };
}
