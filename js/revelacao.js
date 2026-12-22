// Revelação com a rolagem: uma "colina" de luz dourada sobe da base da tela
// enquanto a seção fica parada (sticky). Desenhada com WebGL, com granulado
// leve contra faixas de cor. Sem WebGL, faz um esmaecimento simples.
// Adaptado de "Scroll Gradient Reveal" (Cycloto), sem React.
(function () {
  const secoes = document.querySelectorAll('.revelacao');
  if (!secoes.length) return;

  const MAX = 8;
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const suave = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const revelado = bruto => clamp01(bruto / 0.85);

  let ctx2d = null;
  function rgb(cor) {
    let s = String(cor || '#000').trim();
    if (!ctx2d) ctx2d = document.createElement('canvas').getContext('2d');
    if (ctx2d) { ctx2d.fillStyle = '#000'; ctx2d.fillStyle = s; s = String(ctx2d.fillStyle); }
    if (s[0] === '#') { const n = parseInt(s.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
    const m = s.match(/[\d.]+/g);
    return m && m.length >= 3 ? [m[0] / 255, m[1] / 255, m[2] / 255] : [0, 0, 0];
  }

  const VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uP; uniform vec3 uCol[${MAX}]; uniform float uCount;
uniform float uAmp; uniform float uWidth; uniform float uCenter; uniform float uBand; uniform float uGrain;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 ramp(float t){
  float seg = t * (uCount - 1.0); vec3 c = uCol[0];
  for (int i = 1; i < ${MAX}; i++) { if (float(i) < uCount) { c = mix(c, uCol[i], clamp(seg - float(i - 1), 0.0, 1.0)); } }
  return c;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float p = clamp(uP, 0.0, 1.0);
  float g = clamp(p / 0.5, 0.0, 1.0); float grow = 1.0 - (1.0 - g) * (1.0 - g);
  float rise = pow(p * p * (3.0 - 2.0 * p), 1.35);
  float w = uWidth * clamp(1.6 / (uRes.x / uRes.y), 1.0, 1.9);
  float a = (uv.x - uCenter) / max(w, 0.01);
  float edge = rise * (1.0 + uBand + 0.02) + uAmp * grow * exp(-a * a);
  float t = clamp((edge - uv.y) / max(uBand, 0.001), 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 col = ramp(t) + (hash(gl_FragCoord.xy + fract(uP * 97.0)) - 0.5) * (uGrain / 255.0);
  gl_FragColor = vec4(col, 1.0);
}`;

  function compilar(gl, tipo, src) {
    const sh = gl.createShader(tipo);
    if (!sh) return null;
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  }
  function iniciarGL(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) return null;
    const vs = compilar(gl, gl.VERTEX_SHADER, VERT), fs = compilar(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!prog) return null;
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uRes', 'uP', 'uCol', 'uCount', 'uAmp', 'uWidth', 'uCenter', 'uBand', 'uGrain'].forEach(n => (u[n] = gl.getUniformLocation(prog, n)));
    return { gl, u };
  }

  secoes.forEach(secao => {
    const d = secao.dataset;
    const cores = [d.antes, ...(d.gradiente || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, MAX - 2), d.depois];
    const op = {
      altura: +d.altura || 0.6, largura: +d.largura || 0.25, posicao: +(d.posicao || 0.5),
      suavidade: +d.suavidade || 0.38, grao: +(d.grao || 4), leveza: +(d.leveza || 0.12),
    };
    const trilha = secao.querySelector('.rv-trilha');
    const palco = secao.querySelector('.rv-palco');
    const canvas = secao.querySelector('canvas');
    const fade = secao.querySelector('.rv-fade');
    const antes = secao.querySelector('.rv-antes');
    const depois = secao.querySelector('.rv-depois');

    let gl = iniciarGL(canvas);
    if (!gl) secao.classList.add('sem-gl');
    const arr = new Float32Array(MAX * 3);
    cores.forEach((c, i) => arr.set(rgb(c), i * 3));
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    let mostrado = 0, alvo = 0, raf = 0, visivel = true;

    function desenhar() {
      const r = revelado(mostrado);
      if (!gl) { fade.style.opacity = r; return; }
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const { gl: c, u } = gl;
      c.viewport(0, 0, w, h);
      c.uniform2f(u.uRes, w, h); c.uniform1f(u.uP, r); c.uniform3fv(u.uCol, arr);
      c.uniform1f(u.uCount, cores.length); c.uniform1f(u.uAmp, op.altura); c.uniform1f(u.uWidth, op.largura);
      c.uniform1f(u.uCenter, op.posicao); c.uniform1f(u.uBand, Math.max(0.02, op.suavidade)); c.uniform1f(u.uGrain, op.grao);
      c.drawArrays(c.TRIANGLES, 0, 3);
    }
    function colocar(el, opac, desloc, blur) {
      if (!el) return;
      el.style.opacity = opac;
      el.style.transform = `translate(-50%, -50%) translateY(${desloc}px)`;
      el.style.filter = blur > 0.05 ? `blur(${blur}px)` : 'none';
    }
    function textos() {
      const r = revelado(mostrado);
      const sai = suave(0.12, 0.45, r), entra = suave(0.78, 1.0, r);
      colocar(antes, 1 - sai, -sai * 24, sai * 6);
      colocar(depois, entra, (1 - entra) * 24, (1 - entra) * 6);
    }
    function ler() {
      const ret = trilha.getBoundingClientRect();
      const total = ret.height - palco.offsetHeight;
      alvo = total > 0 ? clamp01(-ret.top / total) : 0;
    }
    function passo() {
      raf = 0;
      const k = mq.matches ? 1 : 1 - clamp01(op.leveza) * 0.9;
      const dif = alvo - mostrado;
      mostrado = Math.abs(dif) < 0.0005 ? alvo : mostrado + dif * k;
      desenhar(); textos();
      if (mostrado !== alvo) raf = requestAnimationFrame(passo);
    }
    function acionar() { if (!visivel) return; ler(); if (!raf) raf = requestAnimationFrame(passo); }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acionar(); });
      io.observe(trilha);
    }
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => { desenhar(); acionar(); });
      ro.observe(palco);
    }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; secao.classList.add('sem-gl'); acionar(); });
    addEventListener('scroll', acionar, { passive: true });
    addEventListener('resize', acionar);
    ler(); mostrado = alvo; passo();
  });
})();
