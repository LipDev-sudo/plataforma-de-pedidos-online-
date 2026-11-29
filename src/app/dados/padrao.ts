// Cardápio inicial de cada implantação, montado a partir de src/restaurante.ts e
// src/app/data/menu-data.ts. Depois que o restaurante salva pelo painel, o site
// passa a usar o que está gravado no servidor.
import { restaurante } from "../../restaurante";
import { categoryNames, menuItems } from "../data/menu-data";
import type { DadosCardapio } from "./tipos";

export const dadosIniciais: DadosCardapio = {
  versao: 1,
  restaurante: {
    nome: restaurante.nome,
    chamada: restaurante.chamada,
    descricao: restaurante.descricao,
    capa: restaurante.capa,
    ...(restaurante.logo ? { logo: restaurante.logo } : {}),
    whatsapp: restaurante.whatsapp,
    cor: restaurante.cor,
    corEscura: restaurante.corEscura,
  },
  entrega: { ...restaurante.entrega },
  pagamentos: restaurante.pagamentos.map((p) => p.id),
  categorias: Object.entries(categoryNames).map(([id, nome]) => ({ id, nome })),
  itens: menuItems.map((item) => ({ ...item })),
  funcionamento: {
    controlar: false,
    fechadoAgora: false,
    dias: Array.from({ length: 7 }, () => ({ aberto: true, abre: "18:00", fecha: "23:00" })),
  },
};
