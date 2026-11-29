// Regras do cardápio sem dependência de navegador: usadas pelo site, pelo painel
// e pelas funções do Cloudflare (functions/api). Testes em tests/unit.
import type { DadosCardapio, FormaPagamento, HorarioDia } from "./tipos.ts";

export const FORMAS_PAGAMENTO: FormaPagamento[] = ["pix", "credit", "debit", "cash"];
export const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const FUSO = "America/Sao_Paulo";

export const taxaDeEntrega = (entrega: DadosCardapio["entrega"], subtotal: number) =>
  entrega.gratisAcimaDe !== null && subtotal > entrega.gratisAcimaDe ? 0 : entrega.taxa;

export const categoriasComItens = (dados: DadosCardapio) =>
  dados.categorias
    .map((c) => ({ id: c.id, name: c.nome, itemCount: dados.itens.filter((i) => i.category === c.id).length }))
    .filter((c) => c.itemCount > 0);

const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

/** Dia da semana (0 = domingo) e minutos desde a meia-noite no horário de Brasília. */
export function agoraNoRestaurante(data: Date = new Date()) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  return { dia, minutos: Number(valor("hour")) * 60 + Number(valor("minute")) };
}

const abertoNoDia = (h: HorarioDia, agora: number) => {
  if (!h.aberto) return false;
  const abre = minutos(h.abre);
  const fecha = minutos(h.fecha);
  return fecha > abre ? agora >= abre && agora < fecha : agora >= abre;
};

/** Parte da madrugada de um horário que passa da meia-noite (ex.: 18:00 às 01:00). */
const madrugadaDoDiaAnterior = (h: HorarioDia, agora: number) =>
  h.aberto && minutos(h.fecha) <= minutos(h.abre) && agora < minutos(h.fecha);

export interface Situacao {
  aberto: boolean;
  /** Frase para o cliente quando está fechado, por exemplo "Abrimos hoje às 18:00". */
  mensagem: string;
}

export function situacao(func: DadosCardapio["funcionamento"], data: Date = new Date()): Situacao {
  // "Fechar agora" vale sempre; os horários só valem quando o controle está ligado.
  if (!func.controlar) return func.fechadoAgora ? { aberto: false, mensagem: "Voltamos em breve" } : { aberto: true, mensagem: "" };
  const { dia, minutos: agora } = agoraNoRestaurante(data);
  if (!func.fechadoAgora) {
    const ontem = func.dias[(dia + 6) % 7];
    if (abertoNoDia(func.dias[dia], agora) || madrugadaDoDiaAnterior(ontem, agora)) {
      return { aberto: true, mensagem: "" };
    }
  }
  for (let n = 0; n < 7; n++) {
    const d = (dia + n) % 7;
    const h = func.dias[d];
    if (!h.aberto) continue;
    if (n === 0 && (func.fechadoAgora || minutos(h.abre) <= agora)) continue;
    const quando = n === 0 ? "hoje" : n === 1 ? "amanhã" : DIAS_SEMANA[d];
    return { aberto: false, mensagem: `Abrimos ${quando} às ${h.abre}` };
  }
  return { aberto: false, mensagem: func.fechadoAgora ? "Fechado no momento" : "Sem horário de funcionamento definido" };
}

export function novoId(texto: string, existentes: string[]) {
  const base =
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "item";
  let id = base;
  for (let n = 2; existentes.includes(id); n++) id = `${base}-${n}`;
  return id;
}

// ---------- validação (o servidor confere tudo antes de gravar) ----------

type Resultado = { ok: true; dados: DadosCardapio } | { ok: false; erro: string };

class Invalido extends Error {}

const objeto = (v: unknown, onde: string): Record<string, unknown> => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Invalido(`${onde}: formato inválido`);
  return v as Record<string, unknown>;
};

const texto = (v: unknown, onde: string, max: number, obrigatorio = false) => {
  if (typeof v !== "string") throw new Invalido(`${onde}: precisa ser texto`);
  const t = v.trim();
  if (obrigatorio && !t) throw new Invalido(`${onde}: não pode ficar vazio`);
  if (t.length > max) throw new Invalido(`${onde}: até ${max} caracteres`);
  return t;
};

const numero = (v: unknown, onde: string, max = 100000) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max) throw new Invalido(`${onde}: valor inválido`);
  return Math.round(v * 100) / 100;
};

const lista = (v: unknown, onde: string, max: number) => {
  if (!Array.isArray(v)) throw new Invalido(`${onde}: precisa ser uma lista`);
  if (v.length > max) throw new Invalido(`${onde}: no máximo ${max}`);
  return v;
};

let aceitarDataUrl = false;

const imagem = (v: unknown, onde: string) => {
  // Na demonstração a foto fica no navegador (data:); o servidor só aceita links.
  if (aceitarDataUrl && typeof v === "string" && v.startsWith("data:image/")) {
    if (v.length > 400_000) throw new Invalido(`${onde}: foto grande demais`);
    return v;
  }
  const t = texto(v, onde, 2000);
  // Link externo, arquivo do próprio site ou imagem enviada pelo painel.
  if (t && !/^(https:\/\/|\/)/.test(t)) throw new Invalido(`${onde}: imagem inválida`);
  return t;
};

const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const COR = /^#[0-9a-fA-F]{6}$/;

/** `fotosNoNavegador`: aceita fotos data: (só na demonstração, nunca no servidor). */
export function validarDados(entrada: unknown, { fotosNoNavegador = false } = {}): Resultado {
  aceitarDataUrl = fotosNoNavegador;
  try {
    const d = objeto(entrada, "Cardápio");
    if (d.versao !== 1) throw new Invalido("Versão dos dados desconhecida");

    const r = objeto(d.restaurante, "Restaurante");
    const cor = texto(r.cor, "Cor", 7);
    const corEscura = texto(r.corEscura, "Cor escura", 7);
    if (!COR.test(cor) || !COR.test(corEscura)) throw new Invalido("Cor: use o formato #RRGGBB");
    const whatsapp = texto(r.whatsapp, "WhatsApp", 15);
    if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) throw new Invalido("WhatsApp: só números, com 55 e DDD");
    const logo = r.logo === undefined || r.logo === "" ? undefined : imagem(r.logo, "Logo");
    const restaurante = {
      nome: texto(r.nome, "Nome do restaurante", 80, true),
      chamada: texto(r.chamada, "Chamada", 80),
      descricao: texto(r.descricao, "Descrição", 300),
      capa: imagem(r.capa, "Capa"),
      ...(logo ? { logo } : {}),
      whatsapp,
      cor,
      corEscura,
    };

    const e = objeto(d.entrega, "Entrega");
    const entrega = {
      taxa: numero(e.taxa, "Taxa de entrega", 1000),
      gratisAcimaDe: e.gratisAcimaDe === null ? null : numero(e.gratisAcimaDe, "Entrega grátis acima de"),
    };

    const pagamentos = lista(d.pagamentos, "Formas de pagamento", 4).map((p) => {
      if (!FORMAS_PAGAMENTO.includes(p as FormaPagamento)) throw new Invalido("Forma de pagamento desconhecida");
      return p as FormaPagamento;
    });
    if (!pagamentos.length) throw new Invalido("Deixe pelo menos uma forma de pagamento");

    const categorias = lista(d.categorias, "Categorias", 30).map((c, n) => {
      const o = objeto(c, `Categoria ${n + 1}`);
      const id = texto(o.id, "Categoria", 60);
      if (!ID.test(id)) throw new Invalido(`Categoria ${n + 1}: identificador inválido`);
      return { id, nome: texto(o.nome, `Categoria ${n + 1}`, 40, true) };
    });
    const idsCategorias = new Set(categorias.map((c) => c.id));
    if (idsCategorias.size !== categorias.length) throw new Invalido("Categorias repetidas");

    const ids = new Set<string>();
    const itens = lista(d.itens, "Itens", 300).map((i, n) => {
      const o = objeto(i, `Item ${n + 1}`);
      const nome = texto(o.name, `Item ${n + 1}`, 80, true);
      const id = texto(o.id, nome, 60);
      if (!ID.test(id) || ids.has(id)) throw new Invalido(`${nome}: identificador inválido ou repetido`);
      ids.add(id);
      const category = texto(o.category, `${nome}: categoria`, 60);
      if (!idsCategorias.has(category)) throw new Invalido(`${nome}: escolha uma categoria`);
      const customizations =
        o.customizations === undefined
          ? undefined
          : lista(o.customizations, `${nome}: opções`, 10).map((g, k) => {
              const go = objeto(g, `${nome}: grupo ${k + 1}`);
              return {
                name: texto(go.name, `${nome}: nome do grupo`, 40, true),
                options: lista(go.options, `${nome}: opções`, 20).map((op) => {
                  const oo = objeto(op, `${nome}: opção`);
                  return { label: texto(oo.label, `${nome}: opção`, 40, true), price: numero(oo.price, `${nome}: preço da opção`, 10000) };
                }),
              };
            });
      return {
        id,
        name: nome,
        description: texto(o.description, `${nome}: descrição`, 300),
        price: numero(o.price, `${nome}: preço`),
        image: imagem(o.image, `${nome}: foto`),
        category,
        prepTime: texto(o.prepTime ?? "", `${nome}: tempo de preparo`, 20),
        ...(o.featured === true ? { featured: true } : {}),
        ...(o.esgotado === true ? { esgotado: true } : {}),
        ...(customizations?.length ? { customizations } : {}),
      };
    });

    const f = objeto(d.funcionamento, "Horário de funcionamento");
    const dias = lista(f.dias, "Dias", 7).map((h, n) => {
      const o = objeto(h, DIAS_SEMANA[n]);
      const abre = texto(o.abre, `${DIAS_SEMANA[n]}: abre`, 5);
      const fecha = texto(o.fecha, `${DIAS_SEMANA[n]}: fecha`, 5);
      if (!HORA.test(abre) || !HORA.test(fecha)) throw new Invalido(`${DIAS_SEMANA[n]}: horário inválido`);
      return { aberto: o.aberto === true, abre, fecha };
    });
    if (dias.length !== 7) throw new Invalido("Informe os 7 dias da semana");

    return {
      ok: true,
      dados: {
        versao: 1,
        restaurante,
        entrega,
        pagamentos,
        categorias,
        itens,
        funcionamento: { controlar: f.controlar === true, fechadoAgora: f.fechadoAgora === true, dias },
      },
    };
  } catch (e) {
    if (e instanceof Invalido) return { ok: false, erro: e.message };
    throw e;
  }
}
