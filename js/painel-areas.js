// Painel de áreas: a faixa ativa se abre; as outras ficam estreitas com o nome na vertical.
// No computador abre ao passar o mouse; no toque, o primeiro toque abre e o segundo entra na página.
(function () {
  document.querySelectorAll('.painel-areas').forEach(painel => {
    const itens = [...painel.querySelectorAll('.pa-item')];
    let atual = Math.max(0, itens.findIndex(i => i.classList.contains('ativo')));
    const ativar = i => {
      atual = (i + itens.length) % itens.length;
      itens.forEach((el, k) => el.classList.toggle('ativo', k === atual));
    };
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    itens.forEach((el, i) => {
      el.addEventListener('mouseenter', () => { if (mouse.matches) ativar(i); });
      el.addEventListener('focus', () => ativar(i));
      el.addEventListener('click', e => { if (i !== atual) { e.preventDefault(); ativar(i); } });
    });
    const ant = painel.querySelector('.pa-ant'), prox = painel.querySelector('.pa-prox');
    ant && ant.addEventListener('click', () => ativar(atual - 1));
    prox && prox.addEventListener('click', () => ativar(atual + 1));
  });
})();
