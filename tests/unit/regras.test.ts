import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { novoId, situacao, taxaDeEntrega, validarDados } from "../../src/app/dados/regras.ts";
import type { DadosCardapio } from "../../src/app/dados/tipos.ts";

const base = (): DadosCardapio => ({
  versao: 1,
  restaurante: { nome: "Cantina", chamada: "", descricao: "", capa: "", whatsapp: "5581999999999", cor: "#a3132a", corEscura: "#7f0f21" },
  entrega: { taxa: 8, gratisAcimaDe: 80 },
  pagamentos: ["pix", "cash"],
  categorias: [{ id: "pizzas", nome: "Pizzas" }],
  itens: [{ id: "margherita", name: "Margherita", description: "", price: 49.9, image: "", category: "pizzas", prepTime: "20 min" }],
  funcionamento: {
    controlar: true,
    fechadoAgora: false,
    dias: Array.from({ length: 7 }, () => ({ aberto: true, abre: "18:00", fecha: "23:00" })),
  },
});

// 2026-11-27 é sexta-feira. Horário de Brasília = UTC-3.
const brasilia = (dataHora: string) => new Date(`${dataHora}-03:00`);

describe("taxa de entrega", () => {
  it("cobra a taxa até o valor da entrega grátis e zera acima dele", () => {
    assert.equal(taxaDeEntrega({ taxa: 8, gratisAcimaDe: 80 }, 80), 8);
    assert.equal(taxaDeEntrega({ taxa: 8, gratisAcimaDe: 80 }, 80.01), 0);
    assert.equal(taxaDeEntrega({ taxa: 8, gratisAcimaDe: null }, 500), 8);
  });
});

describe("horário de funcionamento", () => {
  it("sem controle de horário, sempre aceita pedidos", () => {
    const f = { ...base().funcionamento, controlar: false };
    assert.equal(situacao(f, brasilia("2026-11-27T04:00")).aberto, true);
  });

  it("'fechar agora' vale mesmo sem controle de horário", () => {
    const f = { ...base().funcionamento, controlar: false, fechadoAgora: true };
    assert.equal(situacao(f, brasilia("2026-11-27T20:00")).aberto, false);
  });

  it("abre dentro do horário e informa a próxima abertura fora dele", () => {
    const f = base().funcionamento;
    assert.equal(situacao(f, brasilia("2026-11-27T19:30")).aberto, true);
    assert.deepEqual(situacao(f, brasilia("2026-11-27T10:00")), { aberto: false, mensagem: "Abrimos hoje às 18:00" });
    assert.deepEqual(situacao(f, brasilia("2026-11-27T23:30")), { aberto: false, mensagem: "Abrimos amanhã às 18:00" });
  });

  it("horário que passa da meia-noite continua aberto na madrugada", () => {
    const f = base().funcionamento;
    f.dias[5] = { aberto: true, abre: "18:00", fecha: "01:00" }; // sexta
    assert.equal(situacao(f, brasilia("2026-11-28T00:30")).aberto, true); // madrugada de sábado
    assert.equal(situacao(f, brasilia("2026-11-28T01:30")).aberto, false);
  });

  it("pula dias fechados ao anunciar a próxima abertura", () => {
    const f = base().funcionamento;
    f.dias[6] = { ...f.dias[6], aberto: false }; // sábado fechado
    assert.equal(situacao(f, brasilia("2026-11-27T23:30")).mensagem, "Abrimos domingo às 18:00");
  });
});

describe("validação", () => {
  it("aceita dados corretos", () => assert.equal(validarDados(base()).ok, true));

  it("recusa item sem categoria existente e WhatsApp com letras", () => {
    const d = base();
    d.itens[0].category = "nao-existe";
    assert.equal(validarDados(d).ok, false);
    const w = base();
    w.restaurante.whatsapp = "81 9999-abc";
    assert.equal(validarDados(w).ok, false);
  });

  it("só aceita foto data: no navegador da demonstração", () => {
    const d = base();
    d.itens[0].image = "data:image/webp;base64,AAAA";
    assert.equal(validarDados(d).ok, false);
    assert.equal(validarDados(d, { fotosNoNavegador: true }).ok, true);
  });

  it("recusa javascript: como imagem", () => {
    const d = base();
    d.restaurante.capa = "javascript:alert(1)";
    assert.equal(validarDados(d).ok, false);
  });
});

describe("novoId", () => {
  it("gera identificador sem acento e sem repetir", () => {
    assert.equal(novoId("Pão de Alho", []), "pao-de-alho");
    assert.equal(novoId("Pão de Alho", ["pao-de-alho"]), "pao-de-alho-2");
  });
});
