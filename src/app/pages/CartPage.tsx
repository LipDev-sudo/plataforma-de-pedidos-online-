import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { recolher } from "../efeitos/recolher";
import { ImageWithFallback } from "../components/ImageWithFallback";
import { useCart } from "../context/CartContext";
import { useCardapio } from "../dados/CardapioContext";
import { taxaDeEntrega } from "../dados/regras";
import { Marcado } from "../components/Marcado";

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function CartPage() {
  const { items, removeItem, updateQuantity, getTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const { dados } = useCardapio();
  const total = getTotal();
  const deliveryFee = taxaDeEntrega(dados.entrega, total);
  // "Limpar" pede confirmação no próprio botão: o primeiro toque arma, o segundo limpa.
  const [confirmarLimpar, setConfirmarLimpar] = useState(false);
  useEffect(() => {
    if (!confirmarLimpar) return;
    const t = window.setTimeout(() => setConfirmarLimpar(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmarLimpar]);
  const remover = async (cartId: string, el: Element | null) => {
    await recolher(el);
    removeItem(cartId);
  };

  if (items.length === 0) {
    return (
      <div className="surgir flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary text-foreground">
          <ShoppingBag className="h-9 w-9" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h1 className="mt-5">Seu carrinho está vazio</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Escolha um item do cardápio para começar seu pedido.
        </p>
        <button
          type="button"
          onClick={() => navigate("/menu")}
          className="mt-6 flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-white"
        >
          Ver cardápio
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="pb-52">
      <div className="flex items-center justify-between px-4 pb-4 pt-6 sm:px-6 sm:pt-8">
        <div>
          <h1>Seu carrinho</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pedido em {dados.restaurante.nome}</p>
        </div>
        <button
          type="button"
          onClick={() => (confirmarLimpar ? clearCart() : setConfirmarLimpar(true))}
          className={`flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/5 ${confirmarLimpar ? "bg-destructive/10" : ""}`}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span aria-live="polite">{confirmarLimpar ? "Toque de novo para limpar" : "Limpar"}</span>
        </button>
      </div>

      <div className="grid gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="lista-troca space-y-3">
          {items.map((cartItem) => (
            <article
              key={cartItem.cartId}
              className="flex gap-4 overflow-hidden rounded-2xl border border-border bg-card p-3 sm:p-4"
            >
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-28 sm:w-32">
                <ImageWithFallback
                  src={cartItem.item.image}
                  alt={cartItem.item.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="line-clamp-1 text-base">{cartItem.item.name}</h2>
                  <button
                    type="button"
                    onClick={(e) => remover(cartItem.cartId, e.currentTarget.closest("article"))}
                    aria-label={`Remover ${cartItem.item.name} do carrinho`}
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/5 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {Object.keys(cartItem.customizations).length > 0 && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {Object.values(cartItem.customizations).join(" · ")}
                  </p>
                )}
                <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                  <span key={cartItem.totalPrice} className="valor-muda text-sm font-semibold">
                    {formatCurrency(cartItem.totalPrice)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(cartItem.cartId, cartItem.quantity - 1)
                      }
                      aria-label={`Diminuir quantidade de ${cartItem.item.name}`}
                      className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-background"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span key={cartItem.quantity} className="pulo w-5 text-center text-sm font-medium">
                      {cartItem.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(cartItem.cartId, cartItem.quantity + 1)
                      }
                      aria-label={`Aumentar quantidade de ${cartItem.item.name}`}
                      className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-primary text-white"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
          <Link
            to="/menu"
            viewTransition
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Adicionar mais itens
          </Link>
        </section>

        <aside className="hidden h-fit rounded-2xl border border-border bg-card p-5 lg:block">
          <h2 className="text-lg">Resumo</h2>
          <Summary total={total} deliveryFee={deliveryFee} />
          <CheckoutButton onClick={() => navigate("/checkout")} />
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 p-4 backdrop-blur-md lg:hidden">
        <div className="mx-auto max-w-6xl">
          <Summary total={total} deliveryFee={deliveryFee} compact />
          <CheckoutButton onClick={() => navigate("/checkout")} />
        </div>
      </div>
    </div>
  );
}

function Summary({
  total,
  deliveryFee,
  compact = false,
}: {
  total: number;
  deliveryFee: number;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "mb-3 space-y-1.5" : "my-5 space-y-3"}>
      <EntregaGratis total={total} />
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Subtotal</span>
        <span key={total} className="valor-muda">{formatCurrency(total)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <Marcado rotulo="Sua taxa de entrega" posicao="direita">
          <span className="text-muted-foreground">Entrega</span>
        </Marcado>
        <span className={deliveryFee === 0 ? "font-medium text-success" : ""}>
          {deliveryFee === 0 ? "Grátis" : formatCurrency(deliveryFee)}
        </span>
      </div>
      <div className="flex justify-between border-t border-border pt-2 font-semibold">
        <span>Total</span>
        <span key={total + deliveryFee} className="valor-muda text-foreground">{formatCurrency(total + deliveryFee)}</span>
      </div>
    </div>
  );
}

/** Quanto falta para a entrega grátis, com uma barra que enche conforme o pedido cresce. */
function EntregaGratis({ total }: { total: number }) {
  const { dados } = useCardapio();
  const limite = dados.entrega.gratisAcimaDe;
  if (!limite || dados.entrega.taxa === 0) return null;
  const falta = Math.max(0, limite - total);
  return (
    <div className="pb-1">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {falta > 0 ? (
          <>Faltam <b className="font-semibold text-foreground">{formatCurrency(falta)}</b> para a entrega grátis</>
        ) : (
          <b className="font-semibold text-success">Entrega grátis garantida</b>
        )}
      </p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-500 ease-out ${falta > 0 ? "bg-primary" : "bg-success"}`}
          style={{ transform: `scaleX(${Math.min(1, total / limite)})` }}
        />
      </div>
    </div>
  );
}

function CheckoutButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
    >
      Continuar para o checkout
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
