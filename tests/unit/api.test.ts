import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { onRequestGet, onRequestPut } from "../../functions/api/cardapio.ts";
import { onRequestPost as login } from "../../functions/api/login.ts";
import { onRequestPost as enviarImagem } from "../../functions/api/imagens/index.ts";
import { onRequestGet as lerImagem } from "../../functions/api/imagens/[id].ts";
import type { Env, KV } from "../../functions/api/_comum.ts";

function kvFalso(): KV & { dados: Map<string, { valor: string | ArrayBuffer; metadata?: unknown }> } {
  const dados = new Map<string, { valor: string | ArrayBuffer; metadata?: unknown }>();
  return {
    dados,
    async get(chave) {
      const v = dados.get(chave)?.valor;
      return typeof v === "string" ? v : null;
    },
    async getWithMetadata<M>(chave: string) {
      const v = dados.get(chave);
      return { value: (v?.valor as ArrayBuffer) ?? null, metadata: (v?.metadata as M) ?? null };
    },
    async put(chave, valor, opcoes) {
      dados.set(chave, { valor, metadata: opcoes?.metadata });
    },
  };
}

const ambiente = (): Env => ({ CARDAPIO: kvFalso(), ADMIN_SENHA: "senha-certa-longa" });
const pedido = (metodo: string, senha: string, corpo?: BodyInit, tipo = "application/json") =>
  new Request("https://exemplo/api", { method: metodo, headers: { Authorization: `Bearer ${senha}`, "Content-Type": tipo }, body: corpo });

const cardapio = {
  versao: 1,
  restaurante: { nome: "Cantina", chamada: "", descricao: "", capa: "", whatsapp: "", cor: "#a3132a", corEscura: "#7f0f21" },
  entrega: { taxa: 5, gratisAcimaDe: null },
  pagamentos: ["pix"],
  categorias: [{ id: "massas", nome: "Massas" }],
  itens: [{ id: "lasanha", name: "Lasanha", description: "", price: 39, image: "", category: "massas", prepTime: "" }],
  funcionamento: { controlar: false, fechadoAgora: false, dias: Array.from({ length: 7 }, () => ({ aberto: true, abre: "11:00", fecha: "15:00" })) },
};

describe("API do cardápio", () => {
  it("responde 404 enquanto nada foi salvo", async () => {
    const r = await onRequestGet({ request: new Request("https://exemplo/api/cardapio"), env: ambiente(), params: {} });
    assert.equal(r.status, 404);
  });

  it("só grava com a senha certa e devolve o que gravou", async () => {
    const env = ambiente();
    const errada = await onRequestPut({ request: pedido("PUT", "errada", JSON.stringify(cardapio)), env, params: {} });
    assert.equal(errada.status, 401);
    const certa = await onRequestPut({ request: pedido("PUT", "senha-certa-longa", JSON.stringify(cardapio)), env, params: {} });
    assert.equal(certa.status, 200);
    const lido = await onRequestGet({ request: new Request("https://exemplo/api/cardapio"), env, params: {} });
    assert.equal(((await lido.json()) as typeof cardapio).itens[0].name, "Lasanha");
  });

  it("recusa dados inválidos e foto data: no servidor", async () => {
    const env = ambiente();
    const ruim = structuredClone(cardapio);
    ruim.itens[0].image = "data:image/webp;base64,AAAA";
    const r = await onRequestPut({ request: pedido("PUT", "senha-certa-longa", JSON.stringify(ruim)), env, params: {} });
    assert.equal(r.status, 422);
  });

  it("sem senha configurada, o painel fica fechado", async () => {
    const r = await login({ request: pedido("POST", "qualquer"), env: { CARDAPIO: kvFalso() }, params: {} });
    assert.equal(r.status, 503);
  });
});

describe("API de imagens", () => {
  const webp = new Uint8Array([...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBPVP8 "), 1, 2, 3]);

  it("guarda a foto e serve com cache longo", async () => {
    const env = ambiente();
    const r = await enviarImagem({ request: pedido("POST", "senha-certa-longa", webp, "image/webp"), env, params: {} });
    assert.equal(r.status, 201);
    const { url } = (await r.json()) as { url: string };
    const id = url.split("/").pop() ?? "";
    const lida = await lerImagem({ request: new Request(`https://exemplo${url}`), env, params: { id } });
    assert.equal(lida.status, 200);
    assert.equal(lida.headers.get("Content-Type"), "image/webp");
    assert.match(lida.headers.get("Cache-Control") ?? "", /immutable/);
  });

  it("recusa arquivo que não é imagem e pedido sem senha", async () => {
    const env = ambiente();
    const falsa = await enviarImagem({ request: pedido("POST", "senha-certa-longa", new TextEncoder().encode("<script>"), "image/png"), env, params: {} });
    assert.equal(falsa.status, 415);
    const semSenha = await enviarImagem({ request: pedido("POST", "", webp, "image/webp"), env, params: {} });
    assert.equal(semSenha.status, 401);
  });

  it("não serve caminhos que não sejam o identificador da foto", async () => {
    const r = await lerImagem({ request: new Request("https://exemplo/api/imagens/x"), env: ambiente(), params: { id: "../cardapio" } });
    assert.equal(r.status, 404);
  });
});

describe("proteção da senha", () => {
  const pedidoIp = (senha: string) =>
    new Request("https://exemplo/api", { method: "POST", headers: { Authorization: `Bearer ${senha}`, "CF-Connecting-IP": "203.0.113.9" } });

  it("bloqueia o IP depois de 5 senhas erradas, mesmo que a sexta esteja certa", async () => {
    const env = ambiente();
    for (let n = 0; n < 5; n++) assert.equal((await login({ request: pedidoIp("errada"), env, params: {} })).status, 401);
    const bloqueado = await login({ request: pedidoIp("senha-certa-longa"), env, params: {} });
    assert.equal(bloqueado.status, 429);
    assert.equal(bloqueado.headers.get("Retry-After"), "900");
  });

  it("recusa senha configurada com menos de 12 caracteres", async () => {
    const r = await login({ request: pedidoIp("curta"), env: { CARDAPIO: kvFalso(), ADMIN_SENHA: "curta" }, params: {} });
    assert.equal(r.status, 503);
  });

  it("respostas da API saem com cabeçalhos de segurança", async () => {
    const r = await login({ request: pedidoIp("errada"), env: ambiente(), params: {} });
    assert.equal(r.headers.get("X-Content-Type-Options"), "nosniff");
    assert.match(r.headers.get("Content-Security-Policy") ?? "", /frame-ancestors 'none'/);
  });
});
