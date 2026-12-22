// Aviso sobre golpes: abre quando a apresentação da página inicial aparece na tela,
// uma vez por visita. Fecha no X, com Esc ou clicando fora da caixa.
(function () {
  const aviso = document.getElementById('aviso-golpe');
  const alvo = document.querySelector('.abertura-pos');
  if (!aviso || !alvo || typeof aviso.showModal !== 'function') return;

  const CHAVE = 'januth-aviso-golpe';
  let jaVisto = false;
  try { jaVisto = sessionStorage.getItem(CHAVE) === '1'; } catch (e) {}
  if (jaVisto) return;

  function abrir() {
    if (aviso.open) return;
    aviso.showModal();
    try { sessionStorage.setItem(CHAVE, '1'); } catch (e) {}
  }
  function fechar() {
    aviso.classList.add('saindo');
    setTimeout(() => { aviso.classList.remove('saindo'); aviso.close(); }, 200);
  }

  aviso.querySelector('.aviso-fechar').addEventListener('click', fechar);
  // Clique fora da caixa (no fundo escurecido) fecha o aviso
  aviso.addEventListener('click', e => { if (e.target === aviso) fechar(); });

  const obs = new IntersectionObserver(entradas => {
    if (entradas.some(e => e.isIntersecting)) { obs.disconnect(); setTimeout(abrir, 350); }
  }, { threshold: 0.45 });
  obs.observe(alvo);
})();
