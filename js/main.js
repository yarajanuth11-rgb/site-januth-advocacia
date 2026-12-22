// Menu do celular
const botao = document.querySelector('.abrir-menu');
if (botao) {
  botao.addEventListener('click', () => {
    const aberto = document.body.classList.toggle('menu-aberto');
    botao.setAttribute('aria-expanded', aberto);
  });
  document.querySelectorAll('.menu a').forEach(a =>
    a.addEventListener('click', () => {
      document.body.classList.remove('menu-aberto');
      botao.setAttribute('aria-expanded', 'false');
    })
  );
}

// Revelação suave das seções
const itens = document.querySelectorAll('.revela');
if ('IntersectionObserver' in window) {
  const obs = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  itens.forEach(el => obs.observe(el));
} else {
  itens.forEach(el => el.classList.add('visivel'));
}

// Ano no rodapé
document.querySelectorAll('[data-ano]').forEach(el => (el.textContent = new Date().getFullYear()));

// Quem pediu menos movimento no aparelho vê o vídeo parado
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
}
