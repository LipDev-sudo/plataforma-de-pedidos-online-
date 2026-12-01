import { Bike, BookOpen, Check, Clock3, ExternalLink, LogOut, Store, Zap } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Indicador } from "../../efeitos/Indicador";
import { Link } from "react-router";
import { useCardapio } from "../../dados/CardapioContext";
import type { DadosCardapio } from "../../dados/tipos";
import { enviarImagem } from "../../lib/imagem";
import { AbaCardapio, AbaEntrega, AbaHoje, AbaHorarios, AbaRestaurante } from "./abas";

const CHAVE_SENHA = "cardapio-painel-senha";

// Rótulos curtos e com ícone: as cinco abas cabem na tela do celular.
const ABAS = [
  { id: "hoje", rotulo: "Hoje", icone: Zap },
  { id: "cardapio", rotulo: "Cardápio", icone: BookOpen },
  { id: "horarios", rotulo: "Horários", icone: Clock3 },
  { id: "entrega", rotulo: "Entrega", icone: Bike },
  { id: "restaurante", rotulo: "Restaurante", icone: Store },
] as const;

type AbaId = (typeof ABAS)[number]["id"];

const lerSenha = () => {
  try {
    return sessionStorage.getItem(CHAVE_SENHA) ?? "";
  } catch {
    return "";
  }
};

function Entrada({ aoEntrar }: { aoEntrar: (senha: string) => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      const resp = await fetch("/api/login", { method: "POST", headers: { Authorization: `Bearer ${senha}` } });
      if (resp.ok) return aoEntrar(senha);
      setErro(resp.status === 401 ? "Senha incorreta." : "O painel ainda não está configurado. Fale com quem instalou o site.");
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <form onSubmit={entrar} className="w-full max-w-sm rounded-2xl border border-border bg-card p-6">
        <h1 className="text-2xl">Painel do restaurante</h1>
        <p className="mt-1 text-sm text-muted-foreground">Entre para atualizar o cardápio.</p>
        <label className="mt-5 block text-sm font-medium">
          Senha
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoFocus
            required
            className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-background px-3 outline-none focus:border-foreground/40"
          />
        </label>
        {erro && <p role="alert" className="mt-3 text-sm text-[#f08a8d]">{erro}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="mt-5 min-h-11 w-full rounded-xl bg-primary text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-60"
        >
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}

function Editor({ senha, aoSair }: { senha: string; aoSair: () => void }) {
  const { dados, modo, agora, salvar } = useCardapio();
  const [aba, setAba] = useState<AbaId>("hoje");
  const [rascunho, setRascunho] = useState<DadosCardapio>(dados);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const sujo = JSON.stringify(rascunho) !== JSON.stringify(dados);

  const avisar = (tipo: "ok" | "erro", texto: string) => setMensagem({ tipo, texto });

  const gravar = async () => {
    setSalvando(true);
    const erro = await salvar(rascunho, senha);
    setSalvando(false);
    avisar(erro ? "erro" : "ok", erro ?? "Publicado. O cardápio já está atualizado.");
  };

  // O aviso de sucesso some sozinho; o de erro fica até a próxima ação.
  useEffect(() => {
    if (mensagem?.tipo !== "ok") return;
    const t = window.setTimeout(() => setMensagem(null), 3500);
    return () => window.clearTimeout(t);
  }, [mensagem]);

  // Fechar ou recarregar a página com alterações não publicadas pede confirmação.
  useEffect(() => {
    if (!sujo) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [sujo]);

  const trocarAba = (id: AbaId) => {
    setAba(id);
    window.scrollTo({ top: 0 });
  };

  /** Ações da aba Hoje (esgotado, fechar agora): valem na hora, sem esperar o "Salvar". */
  const aplicarAgora = async (mudar: (d: DadosCardapio) => DadosCardapio) => {
    const erro = await salvar(mudar(dados), senha);
    if (erro) return avisar("erro", erro);
    setRascunho((r) => mudar(r));
    setMensagem(null);
  };

  const imagem = (arquivo: File) => enviarImagem(arquivo, modo, senha);

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Painel do restaurante</p>
            <h1 className="truncate text-xl">{dados.restaurante.nome}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${agora.aberto ? "bg-[#4cc38a]/15 text-[#4cc38a]" : "bg-secondary text-muted-foreground"}`}>
              {agora.aberto ? "Recebendo pedidos" : "Fechado"}
            </span>
            <Link to="/" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm hover:bg-secondary">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Ver cardápio
            </Link>
            {modo === "servidor" && (
              <button type="button" onClick={aoSair} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm hover:bg-secondary">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sair
              </button>
            )}
          </div>
        </div>
        {modo !== "servidor" && (
          <p className="border-t border-border px-4 py-2 text-center text-xs text-[#e0a458]">
            Demonstração: as alterações valem só neste navegador.
          </p>
        )}
      </header>
      <nav className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md" aria-label="Seções do painel">
        <div className="relative mx-auto grid max-w-5xl grid-cols-5 sm:flex sm:gap-1 sm:px-4">
          {/* Traço na cor da marca sob a aba aberta, deslizando entre elas. */}
          <Indicador alvo='[aria-current="page"]' className="after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary" />
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => trocarAba(a.id)}
              aria-current={aba === a.id ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors sm:min-h-12 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm ${aba === a.id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <a.icone className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              {a.rotulo}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {mensagem?.tipo === "erro" && (
          <p role="alert" className="mb-4 rounded-xl border border-[#e5484d]/40 bg-[#e5484d]/10 px-4 py-3 text-sm text-[#f08a8d]">
            {mensagem.texto}
          </p>
        )}
        <div key={aba} className="aba-entra">
        {aba === "hoje" && <AbaHoje dados={dados} agora={agora} aplicarAgora={aplicarAgora} />}
        {aba === "cardapio" && <AbaCardapio rascunho={rascunho} mudar={setRascunho} imagem={imagem} />}
        {aba === "horarios" && <AbaHorarios rascunho={rascunho} mudar={setRascunho} />}
        {aba === "entrega" && <AbaEntrega rascunho={rascunho} mudar={setRascunho} />}
        {aba === "restaurante" && <AbaRestaurante rascunho={rascunho} mudar={setRascunho} imagem={imagem} />}
        </div>
      </main>

      {mensagem?.tipo === "ok" && (
        <p role="status" className={`aviso-flutua fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#4cc38a]/40 bg-card px-4 py-2.5 text-sm text-[#4cc38a] shadow-lg ${sujo ? "bottom-24" : "bottom-6"}`}>
          <Check className="h-4 w-4" aria-hidden="true" />
          {mensagem.texto}
        </p>
      )}

      {sujo && (
        <div className="aviso-sobe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="text-sm text-muted-foreground"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#e0a458]" aria-hidden="true" />Ainda não publicado</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRascunho(dados)} className="min-h-11 rounded-xl border border-border px-4 text-sm hover:bg-secondary">
                Descartar
              </button>
              <button type="button" onClick={gravar} disabled={salvando} className="min-h-11 rounded-xl bg-primary px-5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-60">
                {salvando ? "Publicando…" : "Publicar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminPage() {
  const { modo } = useCardapio();
  const [senha, setSenha] = useState(lerSenha);

  const entrar = (s: string) => {
    try {
      sessionStorage.setItem(CHAVE_SENHA, s);
    } catch {
      /* segue só na memória */
    }
    setSenha(s);
  };
  const sair = () => {
    try {
      sessionStorage.removeItem(CHAVE_SENHA);
    } catch {
      /* nada a limpar */
    }
    setSenha("");
  };

  if (modo === "servidor" && !senha) return <Entrada aoEntrar={entrar} />;
  return <Editor senha={senha} aoSair={sair} />;
}
