// Abertura: carregado logo depois do #abertura no index.html, antes do app.
// Fica num arquivo (não inline) por causa da CSP script-src 'self'. Sem este script, a
// abertura nem aparece (nasce com display: none).
// Uma vez por sessão; nunca no painel /admin nem em navegador automatizado (testes, robôs).
// A página avisa quando está pronta (window.aberturaPronta); a abertura fica no mínimo o
// tempo de montar a pizza e no máximo 4,5 s.
(function () {
  var el = document.getElementById('abertura');
  var vista = false;
  try { vista = !!sessionStorage.getItem('abertura-vista'); sessionStorage.setItem('abertura-vista', '1'); } catch { /* sem armazenamento: mostra mesmo assim */ }
  if (vista || navigator.webdriver || location.pathname.indexOf('/admin') === 0) { el.remove(); return; }
  var rede = navigator.connection || {};
  var parada = matchMedia('(prefers-reduced-motion: reduce)').matches || rede.saveData || /2g/.test(rede.effectiveType || '')
    || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2;
  var html = document.documentElement;
  el.classList.add('ativa');
  html.classList.add('abrindo');
  if (parada) el.classList.add('parada');
  var nome = el.querySelector('.ab-nome');
  var nomeOriginal = nome.textContent;
  if (!parada) nome.innerHTML = nome.textContent.split('').map(function (l, i) {
    return '<span style="animation-delay:' + (0.95 + i * 0.03).toFixed(2) + 's">' + (l === ' ' ? '&nbsp;' : l.replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</span>';
  }).join('');
  var minimo = parada ? 400 : 1700, inicio = performance.now(), saiu = false;
  function sair() {
    if (saiu) return;
    saiu = true;
    el.classList.add('saindo');
    html.classList.remove('abrindo');
    setTimeout(function () { el.remove(); }, parada ? 300 : 800);
  }
  // Se a loja trocou o nome pelo painel, a abertura mostra o nome salvo.
  window.aberturaPronta = function (n) { if (n && n !== nomeOriginal) nome.textContent = n; setTimeout(sair, Math.max(0, minimo - (performance.now() - inicio))); };
  setTimeout(sair, 4500);
  el.addEventListener('click', sair);
  addEventListener('keydown', sair, { once: true });
})();
