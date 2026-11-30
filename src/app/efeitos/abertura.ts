// Regras comuns das aberturas: uma vez por sessão, nunca com "reduzir movimento",
// nunca em navegador automatizado (testes, robôs de busca) e fora do painel /admin.
const CHAVE = 'abertura-vista';

export function deveAbrir(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver) return false;
  if (window.location.pathname.startsWith('/admin')) return false;
  try {
    if (sessionStorage.getItem(CHAVE)) return false;
    sessionStorage.setItem(CHAVE, '1');
  } catch {
    /* sem armazenamento: mostra mesmo assim */
  }
  return true;
}
