import { ArrowDown, ArrowUp, ChevronRight, Copy, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { restaurante as config } from "../../../restaurante";
import { DIAS_SEMANA, FORMAS_PAGAMENTO, novoId, type Situacao } from "../../dados/regras";
import type { DadosCardapio, ItemCardapio } from "../../dados/tipos";

type Mudar = (fn: (d: DadosCardapio) => DadosCardapio) => void;

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const lerReais = (texto: string) => {
  const n = Number(texto.replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
};
const paraTexto = (v: number) => v.toFixed(2).replace(".", ",");

const campo = "mt-1.5 min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-foreground/40";
const botao = "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm hover:bg-secondary";

function Cartao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg">{titulo}</h2>
      {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Chave({ ligado, aoMudar, rotulo }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={() => aoMudar(!ligado)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${ligado ? "bg-primary" : "bg-foreground/25"}`}
    >
      <span className={`absolute left-0 top-1 h-5 w-5 rounded-full bg-white transition-transform ${ligado ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

/** Escolha de foto com prévia; a compressão e o envio ficam em lib/imagem. */
function CampoFoto({ rotulo, valor, aoMudar, imagem }: { rotulo: string; valor: string; aoMudar: (url: string) => void; imagem: (f: File) => Promise<string> }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState("");
  const escolher = async (arquivo?: File) => {
    if (!arquivo) return;
    setEstado("Enviando a foto…");
    try {
      aoMudar(await imagem(arquivo));
      setEstado("");
    } catch (e) {
      setEstado(e instanceof Error ? e.message : "Não foi possível usar essa foto.");
    }
  };
  return (
    <div>
      <p className="text-sm font-medium">{rotulo}</p>
      <div className="mt-1.5 flex items-center gap-3">
        {valor ? (
          <img src={valor} alt="" className="h-20 w-28 rounded-xl border border-border object-cover" />
        ) : (
          <span className="flex h-20 w-28 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">sem foto</span>
        )}
        <div className="flex flex-col gap-2">
          <button type="button" className={botao} onClick={() => entrada.current?.click()}>
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {valor ? "Trocar foto" : "Escolher foto"}
          </button>
          {valor && (
            <button type="button" className={botao} onClick={() => aoMudar("")}>
              <X className="h-4 w-4" aria-hidden="true" />
              Remover
            </button>
          )}
        </div>
      </div>
      <input ref={entrada} type="file" accept="image/*" hidden onChange={(e) => escolher(e.target.files?.[0])} aria-label={rotulo} />
      {estado && <p className="mt-1.5 text-xs text-muted-foreground" role="status">{estado}</p>}
    </div>
  );
}

// ---------------- Hoje ----------------

export function AbaHoje({ dados, agora, aplicarAgora }: { dados: DadosCardapio; agora: Situacao; aplicarAgora: (fn: (d: DadosCardapio) => DadosCardapio) => void }) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const itens = dados.itens.filter((i) => !termo || i.name.toLocaleLowerCase("pt-BR").includes(termo));
  const esgotados = dados.itens.filter((i) => i.esgotado).length;
  const fechado = dados.funcionamento.fechadoAgora;

  const marcar = (id: string, esgotado: boolean) =>
    aplicarAgora((d) => ({ ...d, itens: d.itens.map((i) => (i.id === id ? { ...i, esgotado } : i)) }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <Cartao
        titulo={agora.aberto ? "Recebendo pedidos" : "Fechado agora"}
        descricao={agora.aberto ? "O cardápio aceita pedidos neste momento." : `${agora.mensagem}. Os clientes veem o cardápio, mas não conseguem finalizar o pedido.`}
      >
        <button
          type="button"
          onClick={() => aplicarAgora((d) => ({ ...d, funcionamento: { ...d.funcionamento, fechadoAgora: !fechado } }))}
          className={`min-h-11 rounded-xl px-5 text-sm font-medium ${fechado ? "bg-primary text-white hover:bg-[var(--primary-hover)]" : "border border-border hover:bg-secondary"}`}
        >
          {fechado ? "Reabrir os pedidos" : "Fechar agora"}
        </button>
        <p className="mt-2 text-xs text-muted-foreground">
          Use em imprevistos ou feriados. Os horários de cada dia ficam na aba Horários.
        </p>
      </Cartao>

      <Cartao titulo="Esgotado hoje" descricao="Toque no item que acabou: ele continua no cardápio, mas não pode ser pedido. Vale na hora.">
        <div className="flex flex-wrap items-center gap-3">
          <input type="search" placeholder="Buscar item" value={busca} onChange={(e) => setBusca(e.target.value)} className={`${campo} mt-0 max-w-xs`} aria-label="Buscar item" />
          {esgotados > 0 && (
            <button type="button" className={botao} onClick={() => aplicarAgora((d) => ({ ...d, itens: d.itens.map((i) => ({ ...i, esgotado: false })) }))}>
              Liberar todos ({esgotados})
            </button>
          )}
        </div>
        <ul className="mt-4 divide-y divide-border">
          {itens.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${i.esgotado ? "text-muted-foreground line-through" : ""}`}>{i.name}</p>
                <p className="text-xs text-muted-foreground">{i.esgotado ? "Esgotado hoje" : reais(i.price)}</p>
              </div>
              <Chave ligado={!!i.esgotado} aoMudar={(v) => marcar(i.id, v)} rotulo={`${i.name} esgotado`} />
            </li>
          ))}
        </ul>
      </Cartao>
    </div>
  );
}

// ---------------- Cardápio ----------------

const itemNovo = (d: DadosCardapio, categoria: string): ItemCardapio => ({
  id: novoId("novo item", d.itens.map((i) => i.id)),
  name: "",
  description: "",
  price: 0,
  image: "",
  category: categoria,
  prepTime: "",
});

/**
 * Folha de edição: sobe de baixo no celular e abre no centro no computador, por cima da lista.
 * Esc, o X ou tocar fora fecham sem salvar.
 */
function Folha({ titulo, aoFechar, children, rodape }: { titulo: string; aoFechar: () => void; children: ReactNode; rodape: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => e.target === ref.current && aoFechar()}
      className="folha fixed inset-x-0 bottom-0 top-auto m-0 flex max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-border bg-card p-0 text-foreground backdrop:bg-black/60 sm:inset-0 sm:m-auto sm:max-h-[88vh] sm:max-w-2xl sm:rounded-2xl"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h3 className="truncate text-base">{titulo}</h3>
        <button type="button" onClick={aoFechar} className={botao} aria-label="Fechar sem salvar"><X className="h-4 w-4" aria-hidden="true" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{rodape}</div>
    </dialog>
  );
}

function EditorItem({ item, dados, aoSalvar, aoFechar, aoExcluir, aoDuplicar, imagem }: {
  item: ItemCardapio;
  dados: DadosCardapio;
  aoSalvar: (i: ItemCardapio) => void;
  aoFechar: () => void;
  aoExcluir: () => void;
  aoDuplicar?: () => void;
  imagem: (f: File) => Promise<string>;
}) {
  const [i, setI] = useState(item);
  const [preco, setPreco] = useState(item.price ? paraTexto(item.price) : "");
  const [erro, setErro] = useState("");
  const grupos = i.customizations ?? [];
  const mudarGrupos = (g: typeof grupos) => setI({ ...i, customizations: g });

  const concluir = () => {
    if (!i.name.trim()) return setErro("Dê um nome ao item.");
    if (grupos.some((g) => !g.name.trim() || g.options.some((o) => !o.label.trim()))) return setErro("Preencha o nome de cada opção ou remova as vazias.");
    aoSalvar({ ...i, name: i.name.trim(), price: lerReais(preco), customizations: grupos.length ? grupos : undefined });
  };

  return (
    <Folha
      titulo={item.name ? `Editar ${item.name}` : "Novo item"}
      aoFechar={aoFechar}
      rodape={
        <>
          <div className="flex gap-2">
            {item.name && (
              <button type="button" className={`${botao} text-destructive`} onClick={() => window.confirm(`Excluir “${item.name}” do cardápio?`) && aoExcluir()}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />Excluir
              </button>
            )}
            {aoDuplicar && (
              <button type="button" className={botao} onClick={aoDuplicar}><Copy className="h-4 w-4" aria-hidden="true" />Duplicar</button>
            )}
          </div>
          <button type="button" onClick={concluir} className="min-h-11 rounded-xl bg-primary px-5 text-sm font-medium text-white hover:bg-[var(--primary-hover)]">Salvar item</button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Nome<input className={campo} value={i.name} onChange={(e) => setI({ ...i, name: e.target.value })} maxLength={80} /></label>
        <label className="text-sm font-medium">Preço (R$)<input className={campo} inputMode="decimal" placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} /></label>
        <label className="text-sm font-medium sm:col-span-2">Descrição<textarea className={`${campo} min-h-20 py-2`} value={i.description} onChange={(e) => setI({ ...i, description: e.target.value })} maxLength={300} /></label>
        <label className="text-sm font-medium">Categoria
          <select className={campo} value={i.category} onChange={(e) => setI({ ...i, category: e.target.value })}>
            {dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Tempo de preparo<input className={campo} placeholder="Ex.: 20–25 min" value={i.prepTime} onChange={(e) => setI({ ...i, prepTime: e.target.value })} maxLength={20} /></label>
        <CampoFoto rotulo="Foto" valor={i.image} aoMudar={(image) => setI({ ...i, image })} imagem={imagem} />
        <label className="flex items-center gap-3 self-end text-sm">
          <input type="checkbox" checked={!!i.featured} onChange={(e) => setI({ ...i, featured: e.target.checked || undefined })} className="h-4 w-4 accent-[var(--primary)]" />
          Mostrar nos destaques da página inicial
        </label>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium">Opções do item</p>
        <p className="text-xs text-muted-foreground">Tamanhos, bordas, adicionais. O cliente escolhe uma opção de cada grupo; o valor é somado ao preço.</p>
        {grupos.map((g, gi) => (
          <div key={gi} className="mt-3 rounded-xl border border-border p-3">
            <div className="flex gap-2">
              <input className={`${campo} mt-0`} placeholder="Nome do grupo, ex.: Tamanho" value={g.name} onChange={(e) => mudarGrupos(grupos.map((x, k) => (k === gi ? { ...x, name: e.target.value } : x)))} aria-label="Nome do grupo" />
              <button type="button" className={botao} onClick={() => mudarGrupos(grupos.filter((_, k) => k !== gi))} aria-label="Remover grupo"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            {g.options.map((o, oi) => (
              <div key={oi} className="mt-2 flex gap-2">
                <input className={`${campo} mt-0`} placeholder="Opção, ex.: Grande" value={o.label} aria-label="Nome da opção"
                  onChange={(e) => mudarGrupos(grupos.map((x, k) => (k === gi ? { ...x, options: x.options.map((y, m) => (m === oi ? { ...y, label: e.target.value } : y)) } : x)))} />
                <input className={`${campo} mt-0 w-28`} inputMode="decimal" placeholder="+ R$ 0,00" defaultValue={o.price ? paraTexto(o.price) : ""} aria-label="Valor adicional"
                  onChange={(e) => mudarGrupos(grupos.map((x, k) => (k === gi ? { ...x, options: x.options.map((y, m) => (m === oi ? { ...y, price: lerReais(e.target.value) } : y)) } : x)))} />
                <button type="button" className={botao} aria-label="Remover opção"
                  onClick={() => mudarGrupos(grupos.map((x, k) => (k === gi ? { ...x, options: x.options.filter((_, m) => m !== oi) } : x)))}><X className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            ))}
            <button type="button" className={`${botao} mt-2`} onClick={() => mudarGrupos(grupos.map((x, k) => (k === gi ? { ...x, options: [...x.options, { label: "", price: 0 }] } : x)))}>
              <Plus className="h-4 w-4" aria-hidden="true" />Opção
            </button>
          </div>
        ))}
        <button type="button" className={`${botao} mt-3`} onClick={() => mudarGrupos([...grupos, { name: "", options: [{ label: "", price: 0 }] }])}>
          <Plus className="h-4 w-4" aria-hidden="true" />Grupo de opções
        </button>
      </div>

      {erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
    </Folha>
  );
}

export function AbaCardapio({ rascunho, mudar, imagem }: { rascunho: DadosCardapio; mudar: Mudar; imagem: (f: File) => Promise<string> }) {
  const [editando, setEditando] = useState<ItemCardapio | null>(null);
  const [novaCategoria, setNovaCategoria] = useState("");

  const salvarItem = (item: ItemCardapio) => {
    mudar((d) => {
      const existe = d.itens.some((i) => i.id === item.id);
      const id = existe ? item.id : novoId(item.name, d.itens.map((i) => i.id));
      return { ...d, itens: existe ? d.itens.map((i) => (i.id === item.id ? item : i)) : [...d.itens, { ...item, id }] };
    });
    setEditando(null);
  };
  const excluirItem = (id: string) => {
    mudar((d) => ({ ...d, itens: d.itens.filter((i) => i.id !== id) }));
    setEditando(null);
  };
  const duplicarItem = (i: ItemCardapio) => {
    const copia = { ...i, id: novoId(i.name, rascunho.itens.map((x) => x.id)), name: `${i.name} (cópia)` };
    mudar((d) => ({ ...d, itens: [...d.itens, copia] }));
    setEditando(copia);
  };
  const moverCategoria = (n: number, passo: -1 | 1) =>
    mudar((d) => {
      const c = [...d.categorias];
      [c[n], c[n + passo]] = [c[n + passo], c[n]];
      return { ...d, categorias: c };
    });
  const adicionarCategoria = () => {
    const nome = novaCategoria.trim();
    if (!nome) return;
    mudar((d) => ({ ...d, categorias: [...d.categorias, { id: novoId(nome, d.categorias.map((c) => c.id)), nome }] }));
    setNovaCategoria("");
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      {editando && (
        <EditorItem key={editando.id} item={editando} dados={rascunho} imagem={imagem}
          aoSalvar={salvarItem} aoFechar={() => setEditando(null)} aoExcluir={() => excluirItem(editando.id)}
          aoDuplicar={rascunho.itens.some((x) => x.id === editando.id) ? () => duplicarItem(editando) : undefined} />
      )}
      <p className="text-sm text-muted-foreground">Toque num item para mudar nome, preço, foto ou opções. As mudanças entram no site quando você toca em Publicar.</p>

      {rascunho.categorias.map((cat, n) => {
        const itens = rascunho.itens.filter((i) => i.category === cat.id);
        return (
          <section key={cat.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <input className={`${campo} mt-0 min-w-0 flex-1 font-medium sm:max-w-xs`} value={cat.nome} aria-label="Nome da categoria"
                onChange={(e) => mudar((d) => ({ ...d, categorias: d.categorias.map((c) => (c.id === cat.id ? { ...c, nome: e.target.value } : c)) }))} />
              <button type="button" className={botao} disabled={n === 0} onClick={() => moverCategoria(n, -1)} aria-label={`Subir ${cat.nome}`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
              <button type="button" className={botao} disabled={n === rascunho.categorias.length - 1} onClick={() => moverCategoria(n, 1)} aria-label={`Descer ${cat.nome}`}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
              {itens.length === 0 && (
                <button type="button" className={botao} onClick={() => mudar((d) => ({ ...d, categorias: d.categorias.filter((c) => c.id !== cat.id) }))}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />Remover categoria
                </button>
              )}
            </div>
            <ul className="mt-3 divide-y divide-border">
              {itens.map((i) => (
                <li key={i.id}>
                  {/* A linha inteira abre a edição: alvo grande, fácil no celular. */}
                  <button type="button" onClick={() => setEditando(i)} aria-label={`Editar ${i.name}`}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-secondary">
                    {i.image ? <img src={i.image} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-16 shrink-0 rounded-lg bg-secondary" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{i.name}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        {reais(i.price)}
                        {i.featured && <span className="rounded-full border border-border px-2 py-px">Destaque</span>}
                        {i.esgotado && <span className="rounded-full bg-warning/15 px-2 py-px text-warning">Esgotado hoje</span>}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={`${botao} mt-2`} onClick={() => setEditando(itemNovo(rascunho, cat.id))}>
              <Plus className="h-4 w-4" aria-hidden="true" />Item em {cat.nome}
            </button>
          </section>
        );
      })}

      <section className="flex flex-wrap items-end gap-2 rounded-2xl border border-dashed border-border p-5">
        <label className="min-w-0 flex-1 text-sm font-medium sm:max-w-xs">Nova categoria<input className={campo} placeholder="Ex.: Lanches" value={novaCategoria} onChange={(e) => setNovaCategoria(e.target.value)} /></label>
        <button type="button" className={botao} onClick={adicionarCategoria}><Plus className="h-4 w-4" aria-hidden="true" />Adicionar categoria</button>
      </section>
    </div>
  );
}

// ---------------- Horários ----------------

export function AbaHorarios({ rascunho, mudar }: { rascunho: DadosCardapio; mudar: Mudar }) {
  const f = rascunho.funcionamento;
  const mudarDia = (n: number, campos: Partial<DadosCardapio["funcionamento"]["dias"][number]>) =>
    mudar((d) => ({ ...d, funcionamento: { ...d.funcionamento, dias: d.funcionamento.dias.map((h, k) => (k === n ? { ...h, ...campos } : h)) } }));

  return (
    <Cartao titulo="Horário de funcionamento" descricao="Fora do horário, o cardápio continua visível, mas não aceita pedidos.">
      <div className="flex items-center gap-3">
        <Chave ligado={f.controlar} rotulo="Controlar horário de funcionamento"
          aoMudar={(controlar) => mudar((d) => ({ ...d, funcionamento: { ...d.funcionamento, controlar } }))} />
        <span className="text-sm">{f.controlar ? "Pedidos só dentro do horário" : "Pedidos a qualquer hora"}</span>
      </div>
      {f.controlar && (
        <ul className="mt-4 divide-y divide-border">
          {f.dias.map((h, n) => (
            <li key={n} className="flex flex-wrap items-center gap-3 py-3">
              <label className="flex w-36 items-center gap-2 text-sm capitalize">
                <input type="checkbox" checked={h.aberto} onChange={(e) => mudarDia(n, { aberto: e.target.checked })} className="h-4 w-4 accent-[var(--primary)]" />
                {DIAS_SEMANA[n]}
              </label>
              {h.aberto ? (
                <span className="flex items-center gap-2 text-sm">
                  <input type="time" value={h.abre} onChange={(e) => mudarDia(n, { abre: e.target.value })} className={`${campo} mt-0 w-32`} aria-label={`${DIAS_SEMANA[n]}: abre`} />
                  às
                  <input type="time" value={h.fecha} onChange={(e) => mudarDia(n, { fecha: e.target.value })} className={`${campo} mt-0 w-32`} aria-label={`${DIAS_SEMANA[n]}: fecha`} />
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">Fechado</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {f.controlar && <p className="mt-3 text-xs text-muted-foreground">Se fecha depois da meia-noite, é só colocar o horário normalmente, por exemplo 18:00 às 01:00.</p>}
    </Cartao>
  );
}

// ---------------- Entrega e pagamento ----------------

export function AbaEntrega({ rascunho, mudar }: { rascunho: DadosCardapio; mudar: Mudar }) {
  const e = rascunho.entrega;
  const [taxa, setTaxa] = useState(paraTexto(e.taxa));
  const [gratis, setGratis] = useState(e.gratisAcimaDe === null ? "" : paraTexto(e.gratisAcimaDe));
  const mudarEntrega = (campos: Partial<DadosCardapio["entrega"]>) => mudar((d) => ({ ...d, entrega: { ...d.entrega, ...campos } }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <Cartao titulo="Entrega">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Taxa de entrega (R$)
            <input className={campo} inputMode="decimal" value={taxa} onChange={(ev) => { setTaxa(ev.target.value); mudarEntrega({ taxa: lerReais(ev.target.value) }); }} />
          </label>
          <label className="text-sm font-medium">Entrega grátis acima de (R$)
            <input className={campo} inputMode="decimal" placeholder="Deixe vazio para sempre cobrar" value={gratis}
              onChange={(ev) => { setGratis(ev.target.value); mudarEntrega({ gratisAcimaDe: ev.target.value.trim() ? lerReais(ev.target.value) : null }); }} />
          </label>
        </div>
      </Cartao>
      <Cartao titulo="Formas de pagamento" descricao="As marcadas aparecem no checkout. O pagamento é combinado pelo WhatsApp.">
        <ul className="grid gap-2">
          {FORMAS_PAGAMENTO.map((id) => {
            const forma = config.pagamentos.find((p) => p.id === id);
            const ligado = rascunho.pagamentos.includes(id);
            return (
              <li key={id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
                <span className="text-sm">{forma?.label ?? id}</span>
                <Chave ligado={ligado} rotulo={forma?.label ?? id}
                  aoMudar={(v) => mudar((d) => ({ ...d, pagamentos: v ? FORMAS_PAGAMENTO.filter((x) => x === id || d.pagamentos.includes(x)) : d.pagamentos.filter((x) => x !== id) }))} />
              </li>
            );
          })}
        </ul>
      </Cartao>
    </div>
  );
}

// ---------------- Restaurante ----------------

const escurecer = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * 0.78).toString(16).padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
};

export function AbaRestaurante({ rascunho, mudar, imagem }: { rascunho: DadosCardapio; mudar: Mudar; imagem: (f: File) => Promise<string> }) {
  const r = rascunho.restaurante;
  const mudarR = (campos: Partial<DadosCardapio["restaurante"]>) => mudar((d) => ({ ...d, restaurante: { ...d.restaurante, ...campos } }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <Cartao titulo="Dados do restaurante">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Nome<input className={campo} value={r.nome} maxLength={80} onChange={(e) => mudarR({ nome: e.target.value })} /></label>
          <label className="text-sm font-medium">Chamada<input className={campo} placeholder="Ex.: Pizzaria artesanal" value={r.chamada} maxLength={80} onChange={(e) => mudarR({ chamada: e.target.value })} /></label>
          <label className="text-sm font-medium sm:col-span-2">Descrição na capa<textarea className={`${campo} min-h-20 py-2`} value={r.descricao} maxLength={300} onChange={(e) => mudarR({ descricao: e.target.value })} /></label>
          <label className="text-sm font-medium">WhatsApp que recebe os pedidos
            <input className={campo} inputMode="tel" placeholder="5581999999999" value={r.whatsapp} onChange={(e) => mudarR({ whatsapp: e.target.value.replace(/\D/g, "").slice(0, 15) })} />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Só números, com 55 e DDD.</span>
          </label>
          <label className="text-sm font-medium">Cor da marca
            <span className="mt-1.5 flex items-center gap-3">
              <input type="color" value={r.cor} onChange={(e) => mudarR({ cor: e.target.value, corEscura: escurecer(e.target.value) })} className="h-11 w-16 cursor-pointer rounded-lg border border-border bg-background" />
              <span className="text-sm text-muted-foreground">Usada nos botões e destaques.</span>
            </span>
          </label>
        </div>
      </Cartao>
      <Cartao titulo="Imagens">
        <div className="grid gap-6 sm:grid-cols-2">
          <CampoFoto rotulo="Logo" valor={r.logo ?? ""} aoMudar={(logo) => mudarR({ logo: logo || undefined })} imagem={imagem} />
          <CampoFoto rotulo="Foto de capa" valor={r.capa} aoMudar={(capa) => mudarR({ capa })} imagem={imagem} />
        </div>
      </Cartao>
    </div>
  );
}
