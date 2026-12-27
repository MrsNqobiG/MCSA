// The light behind the name on the first page. The shader is a port of "Godrays" from Shaders
// (https://github.com/shader-effects-inc/shaders), MIT License, Copyright (c) 2026 Shader Effects Inc.
// The licence text ships with the app: static/licences/shaders-LICENSE.txt.
// Loaded after the page is up, and only where motion is on. Decoration: the CSS light is there without it.
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}';
const FRAG = `precision highp float;varying vec2 v;uniform float T;uniform vec3 C;const float TAU=6.28318530718;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 s){vec2 i=floor(s),f=fract(s),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float s(float a,float w,float b,float r,float f,float k){return mix(pow(n(vec2(w*f,r)),k),pow(n(vec2(a*f,r)),k),b);}
void main(){vec2 d=v-.5;float a=atan(d.y,d.x),w=a-TAU*floor(a/TAU),b=smoothstep(-.15,.15,d.x),r=length(d),t=T*.2,q=2.275,k=2.2,f=9.6;
float x=s(a,w,b,r-t*3.,f,k)*s(a,w,b,r*.5*(1.+q)-t*2.,f*4.,k);f=8.64;float y=s(a,w,b,r*1.4-t*2.5,f,k)*s(a,w,b,r*.7*(1.+q)-t*1.8,f*3.5,k);
float c=clamp(x+y*.7,0.,1.)*smoothstep(.5,.04,r);gl_FragColor=vec4(C*c,c);}`;
const FRAME = 33; // about 30 a second
const SLOW = 75; // a frame that took this long is one the phone struggled with
const END = 45_000; // it slows down from the ninth second and stops here, to spare the battery

/**
 * Start the light. `onState(true)` at the first frame; `onState(false)` if it is lost or the phone can't keep up.
 * @param {HTMLCanvasElement} canvas @param {(live: boolean) => void} onState @returns {() => void} stop it for good
 */
export function rays(canvas, onState) {
  // without a graphics chip the processor would draw it: too dear on a cheap phone, so those keep the CSS light
  const g = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!g) return () => {};
  const chip = g.getExtension('WEBGL_debug_renderer_info'); // some browsers don't say so when asked above; read here, never kept or sent
  if (chip && /swiftshader|llvmpipe|software/i.test(String(g.getParameter(chip.UNMASKED_RENDERER_WEBGL)))) return () => {};
  const p = g.createProgram();
  for (const [type, src] of /** @type {[number, string][]} */ ([[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]])) {
    const s = /** @type {WebGLShader} */ (g.createShader(type));
    g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s);
  }
  g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p);
  /** @type {WebGLUniformLocation | null} */ let time = null;
  let ready = false, wait = 0, frame = 0, last = 0, age = 0, slow = 0, shown = false, over = false, inView = true;
  const pause = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };
  const go = () => { if (ready && !frame && !over && inView && !document.hidden) frame = requestAnimationFrame(tick); };
  const seen = () => (document.hidden ? pause() : go());
  const end = () => { over = true; pause(); clearTimeout(wait); watch.disconnect(); document.removeEventListener('visibilitychange', seen); };
  const lost = () => { end(); onState(false); };
  function tick(/** @type {number} */ now) {
    frame = requestAnimationFrame(tick);
    const took = last ? now - last : FRAME;
    if (took < FRAME) return;
    last = now; age += Math.min(took, 100); slow = took > SLOW ? slow + 1 : Math.max(0, slow - 0.25);
    if (slow > 12) return lost();
    const s = age / 1000;
    g?.uniform1f(time, s < 9 ? s : 9 + 6 * (1 - Math.exp((9 - s) / 6)));
    g?.clear(g.COLOR_BUFFER_BIT); g?.drawArrays(g.TRIANGLES, 0, 3);
    if (!shown) { shown = true; onState(true); }
    if (age > END) end(); // the last frame stays
  }
  const watch = new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) go(); else pause(); });
  watch.observe(canvas); document.addEventListener('visibilitychange', seen); canvas.addEventListener('webglcontextlost', lost);
  // compiled beside the page where the phone can (asking too early would make the page wait for it)
  const later = g.getExtension('KHR_parallel_shader_compile');
  const start = () => {
    if (over) return;
    if (later && !g.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) { wait = setTimeout(start, 50); return; }
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return end();
    g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(0, 0, 0, 0);
    time = g.getUniformLocation(p, 'T');
    const dark = document.documentElement.dataset.theme === 'dark';
    g.uniform3fv(g.getUniformLocation(p, 'C'), dark ? [1, 0.79, 0.55] : [0.86, 0.56, 0.27]);
    ready = true; go();
  };
  start();
  return () => { end(); canvas.removeEventListener('webglcontextlost', lost); g.getExtension('WEBGL_lose_context')?.loseContext(); };
}
