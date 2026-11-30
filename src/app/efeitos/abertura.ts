// Regras comuns das aberturas: uma vez por sessão, nunca com "reduzir movimento",
// nunca em navegador automatizado (testes, robôs de busca) e fora do painel /admin.
// A decisão é tomada uma vez por carregamento (o React em modo estrito chama duas vezes).
const CHAVE = 'abertura-vista';
let decisao: boolean | null = null;

export function deveAbrir(): boolean {
  if (decisao !== null) return decisao;
  decisao = calcular();
  return decisao;
}

function calcular(): boolean {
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
