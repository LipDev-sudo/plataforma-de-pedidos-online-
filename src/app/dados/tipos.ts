// Tudo o que o restaurante altera pelo painel (/admin). O que não aparece aqui
// (selo, textos de demonstração, SEO) continua em src/restaurante.ts.

export type FormaPagamento = "pix" | "credit" | "debit" | "cash";

export interface Opcao {
  label: string;
  price: number;
}

export interface Personalizacao {
  name: string;
  options: Opcao[];
}

export interface ItemCardapio {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  /** id de uma das categorias. */
  category: string;
  prepTime: string;
  featured?: boolean;
  /** Esgotado hoje: aparece no cardápio, mas não pode ser pedido. */
  esgotado?: boolean;
  customizations?: Personalizacao[];
}

export interface Categoria {
  id: string;
  nome: string;
}

export interface HorarioDia {
  aberto: boolean;
  /** "HH:MM" */
  abre: string;
  /** "HH:MM"; antes de "abre" significa que fecha depois da meia-noite. */
  fecha: string;
}

export interface DadosCardapio {
  versao: 1;
  restaurante: {
    nome: string;
    chamada: string;
    descricao: string;
    capa: string;
    logo?: string;
    /** Só dígitos, com 55 e DDD. */
    whatsapp: string;
    cor: string;
    corEscura: string;
  };
  entrega: { taxa: number; gratisAcimaDe: number | null };
  /** Formas de pagamento aceitas, na ordem em que aparecem no checkout. */
  pagamentos: FormaPagamento[];
  categorias: Categoria[];
  itens: ItemCardapio[];
  funcionamento: {
    /** Desligado: o cardápio aceita pedidos a qualquer hora. */
    controlar: boolean;
    /** Liga "fechado agora" sem mexer nos horários (feriado, imprevisto). */
    fechadoAgora: boolean;
    /** Um por dia da semana, de domingo (0) a sábado (6). */
    dias: HorarioDia[];
  };
}
