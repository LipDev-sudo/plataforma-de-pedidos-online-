import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { restaurante } from "../../restaurante";
import { dadosIniciais } from "./padrao";
import { situacao, validarDados, type Situacao } from "./regras";
import type { DadosCardapio } from "./tipos";

/**
 * "servidor": o cardápio vem de /api/cardapio (Cloudflare Pages + KV) e o painel grava lá.
 * "demonstracao": sem servidor (demo pública ou desenvolvimento); o painel funciona,
 * mas as alterações valem só neste navegador.
 */
export type Modo = "carregando" | "servidor" | "demonstracao";

const CHAVE_DEMO = "cardapio-demonstracao";

interface CardapioContextType {
  dados: DadosCardapio;
  modo: Modo;
  agora: Situacao;
  /** Grava os dados. No servidor exige a senha do painel. Devolve o erro, se houver. */
  salvar: (novos: DadosCardapio, senha?: string) => Promise<string | null>;
}

const CardapioContext = createContext<CardapioContextType | null>(null);

function lerDemonstracao(): DadosCardapio {
  try {
    const salvo = sessionStorage.getItem(CHAVE_DEMO);
    if (salvo) {
      const r = validarDados(JSON.parse(salvo), { fotosNoNavegador: true });
      if (r.ok) return r.dados;
    }
  } catch {
    /* sessão indisponível: segue com o cardápio inicial */
  }
  return dadosIniciais;
}

export function CardapioProvider({ children }: { children: ReactNode }) {
  const [modo, setModo] = useState<Modo>(restaurante.demonstracao ? "demonstracao" : "carregando");
  const [dados, setDados] = useState<DadosCardapio>(() => (restaurante.demonstracao ? lerDemonstracao() : dadosIniciais));
  const [relogio, setRelogio] = useState(() => Date.now());

  useEffect(() => {
    if (restaurante.demonstracao) return;
    let ativo = true;
    fetch("/api/cardapio", { cache: "no-store" })
      .then(async (resp) => {
        const json = (resp.headers.get("content-type") ?? "").includes("application/json");
        if (!json) return { modo: "demonstracao" as const, dados: lerDemonstracao() }; // sem API (ex.: vite dev)
        if (resp.status === 404) return { modo: "servidor" as const, dados: dadosIniciais }; // nada salvo ainda
        const r = validarDados(await resp.json());
        return { modo: "servidor" as const, dados: r.ok ? r.dados : dadosIniciais };
      })
      .catch(() => ({ modo: "demonstracao" as const, dados: lerDemonstracao() }))
      .then((r) => {
        if (!ativo) return;
        setDados(r.dados);
        setModo(r.modo);
      });
    return () => {
      ativo = false;
    };
  }, []);

  // Recalcula aberto/fechado a cada minuto.
  useEffect(() => {
    const id = setInterval(() => setRelogio(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Cor do restaurante, que pode mudar pelo painel.
  useEffect(() => {
    const raiz = document.documentElement.style;
    raiz.setProperty("--primary", dados.restaurante.cor);
    raiz.setProperty("--primary-hover", dados.restaurante.corEscura);
  }, [dados.restaurante.cor, dados.restaurante.corEscura]);

  const salvar = useCallback(
    async (novos: DadosCardapio, senha?: string) => {
      const r = validarDados(novos, { fotosNoNavegador: modo !== "servidor" });
      if (!r.ok) return r.erro;
      if (modo !== "servidor") {
        try {
          sessionStorage.setItem(CHAVE_DEMO, JSON.stringify(r.dados));
        } catch {
          return "Não foi possível guardar neste navegador. Tente uma foto menor.";
        }
        setDados(r.dados);
        return null;
      }
      try {
        const resp = await fetch("/api/cardapio", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${senha ?? ""}` },
          body: JSON.stringify(r.dados),
        });
        if (resp.status === 401) return "Senha incorreta. Entre de novo no painel.";
        if (!resp.ok) return ((await resp.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não foi possível salvar.";
      } catch {
        return "Sem conexão. Confira a internet e tente de novo.";
      }
      setDados(r.dados);
      return null;
    },
    [modo],
  );

  const valor = useMemo(
    () => ({ dados, modo, agora: situacao(dados.funcionamento, new Date(relogio)), salvar }),
    [dados, modo, relogio, salvar],
  );

  return <CardapioContext.Provider value={valor}>{children}</CardapioContext.Provider>;
}

export function useCardapio() {
  const contexto = useContext(CardapioContext);
  if (!contexto) throw new Error("useCardapio precisa estar dentro de CardapioProvider");
  return contexto;
}
