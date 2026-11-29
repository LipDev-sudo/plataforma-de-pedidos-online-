import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
});

test("painel na demonstração: esgotado, fechar agora e preço aparecem no site", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText(/Demonstração: o painel funciona de verdade/)).toBeVisible();

  // Hoje: esgotado vale na hora
  await page.getByRole("switch", { name: "Margherita da Vila esgotado" }).click();
  await page.goto("/item/margherita-da-vila");
  await expect(page.getByRole("button", { name: /Esgotado hoje/ })).toBeDisabled();

  // Fechar agora bloqueia pedidos no site
  await page.goto("/admin");
  await page.getByRole("button", { name: "Fechar agora" }).click();
  await page.goto("/menu");
  await expect(page.getByText("Fechado agora.")).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Reabrir os pedidos" }).click();

  // Cardápio: muda o preço e salva
  await page.getByRole("button", { name: "Cardápio" }).click();
  await page.getByRole("button", { name: "Editar Focaccia de Alecrim" }).click();
  await page.getByLabel("Preço (R$)").fill("27,50");
  await page.getByRole("button", { name: "Concluir" }).click();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas")).toBeVisible();
  await page.goto("/menu");
  await expect(page.getByText("R$ 27,50").first()).toBeVisible();
});

test("painel sem violações de acessibilidade", async ({ page }) => {
  await page.goto("/admin");
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
