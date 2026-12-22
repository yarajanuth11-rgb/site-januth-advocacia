// Galeria em arco e em looping: as fotos correm na horizontal sem fim, e as das
// pontas se curvam, como na parte de dentro de um cilindro. Passa sozinha a cada
// poucos segundos, pausa quando o visitante interage, e aceita setas, teclado e arrastar.
// O looping é feito com duas cópias das fotos (antes e depois das originais):
// quando a galeria entra numa cópia, ela volta em silêncio para a foto igual do meio.
(function () {
  const reduzir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.galeria-area').forEach(sec => {
    const trilha = sec.querySelector('.g-trilha');
    const originais = [...trilha.querySelectorAll('.g-item')];
    const n = originais.length;
    const num = sec.querySelector('.g-num');
    const titulo = sec.querySelector('.g-titulo');
    const ant = sec.querySelector('.g-ant');
    const prox = sec.querySelector('.g-prox');
    if (!n) return;

    // Cópias para o looping
    const copiar = el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.classList.add('g-copia'); c.querySelectorAll('img').forEach(i => (i.alt = '')); return c; };
    const antes = originais.map(copiar), depois = originais.map(copiar);
    antes.forEach(c => trilha.insertBefore(c, originais[0]));
    depois.forEach(c => trilha.appendChild(c));
    const itens = [...antes, ...originais, ...depois];

    let atual = -1, raf = 0, timer = 0, pausado = false, parado = 0;
    const dois = x => String(x).padStart(2, '0');
    const centro = el => el.offsetLeft - (trilha.clientWidth - el.offsetWidth) / 2;
    const larguraConjunto = () => itens[n].offsetLeft - itens[0].offsetLeft;
    // Posição exata durante a animação. A rolagem do navegador anda em pixels inteiros;
    // a sobra é compensada em cada foto, para o movimento não tremer.
    let exata = null;

    function curvar() {
      raf = 0;
      const rolagem = trilha.scrollLeft;
      const pos = exata === null ? rolagem : exata;
      const sobra = rolagem - pos;
      const metade = trilha.clientWidth / 2;
      let perto = 0, menor = Infinity;
      // Usa a posição original de cada foto, e não a já curvada: medir a foto curvada
      // fazia uma curva interferir na seguinte e a galeria tremer.
      const medidas = itens.map(el => [el.offsetLeft, el.offsetWidth]);
      itens.forEach((el, i) => {
        const [x, larg] = medidas[i];
        const c = x + larg / 2 - pos, meio = metade;
        if (c + larg / 2 < -400 || c - larg / 2 > metade * 2 + 400) return; // fora da tela
        const d = Math.max(-1.4, Math.min(1.4, (c - meio) / metade));
        el.style.transform = `translateX(${sobra}px) perspective(1200px) translateZ(${Math.abs(d) * 70}px) rotateY(${-d * 32}deg)`;
        el.style.opacity = String(1 - Math.min(0.45, Math.abs(d) * 0.3));
        if (Math.abs(c - meio) < menor) { menor = Math.abs(c - meio); perto = i; }
      });
      if (perto !== atual) {
        atual = perto;
        const real = atual % n;
        itens.forEach((el, i) => el.classList.toggle('ativo', i === atual));
        if (num) num.textContent = `${dois(real + 1)} / ${dois(n)}`;
        if (titulo) titulo.textContent = originais[real].dataset.titulo || '';
      }
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(curvar); };

    // Quando a rolagem para numa cópia, salta para a foto igual do conjunto do meio
    function recentrar() {
      curvar();
      const w = larguraConjunto();
      if (atual >= n && atual < 2 * n) return;
      trilha.classList.add('g-salto'); // sem transições, para o salto não piscar
      trilha.scrollLeft += atual < n ? w : -w;
      curvar();
      void trilha.offsetWidth;
      trilha.classList.remove('g-salto');
    }

    // Animação própria (a rolagem "smooth" do navegador falha em alguns celulares)
    let anim = 0;
    function ir(i) {
      i = Math.max(0, Math.min(itens.length - 1, i));
      const de = exata === null ? trilha.scrollLeft : exata, para = Math.round(centro(itens[i]));
      cancelAnimationFrame(anim);
      anim = 0;
      if (reduzir) { trilha.scrollLeft = para; return; }
      trilha.style.scrollSnapType = 'none';
      const t0 = performance.now(), dur = 650;
      const passo = agora => {
        const p = Math.max(0, Math.min(1, (agora - t0) / dur));
        const e = 1 - Math.pow(1 - p, 3);
        exata = de + (para - de) * e;
        trilha.scrollLeft = exata;
        curvar();
        if (p < 1) { anim = requestAnimationFrame(passo); return; }
        anim = 0;
        exata = null;
        recentrar();
      };
      anim = requestAnimationFrame(passo);
    }
    // Quando o visitante rola ou arrasta, a animação para e o encaixe do navegador volta
    function soltar() {
      cancelAnimationFrame(anim);
      anim = 0;
      exata = null;
      trilha.style.scrollSnapType = '';
      pedir();
    }
    for (const ev of ['wheel', 'touchstart']) trilha.addEventListener(ev, soltar, { passive: true });

    function agendar() {
      clearInterval(timer);
      if (reduzir) return;
      timer = setInterval(() => { if (!pausado && !document.hidden) ir(atual + 1); }, 4200);
    }

    trilha.addEventListener('scroll', () => { if (anim) return; pedir(); clearTimeout(parado); parado = setTimeout(recentrar, 140); }, { passive: true });
    addEventListener('resize', () => { trilha.scrollLeft = centro(itens[n + Math.max(0, atual % n)]); pedir(); });
    ant && ant.addEventListener('click', () => { ir(atual - 1); agendar(); });
    prox && prox.addEventListener('click', () => { ir(atual + 1); agendar(); });
    trilha.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(atual + 1); agendar(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(atual - 1); agendar(); }
    });
    itens.forEach((el, i) => el.addEventListener('click', () => { if (i !== atual) { ir(i); agendar(); } }));
    for (const ev of ['pointerenter', 'focusin', 'touchstart']) sec.addEventListener(ev, () => (pausado = true), { passive: true });
    for (const ev of ['pointerleave', 'focusout']) sec.addEventListener(ev, () => (pausado = false));
    sec.addEventListener('touchend', () => setTimeout(() => (pausado = false), 5000), { passive: true });

    // Começa na primeira foto do conjunto do meio, com fotos dos dois lados
    trilha.scrollLeft = centro(itens[n]);
    curvar();
    agendar();
  });
})();
