import { voarAteCarrinho } from "../efeitos/carrinho";
import { respingarNoClique } from "../efeitos/tinta";
import { Palavras, atraso } from "../efeitos/efeitos";
import {
  Bike,
  CakeSlice,
  ChevronRight,
  Clock3,
  CupSoda,
  MapPin,
  Pizza,
  UtensilsCrossed,
  Plus,
  Search,
  ShoppingBag,
  Wheat,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useCart } from "../context/CartContext";
import type { Category, MenuItem } from "../data/menu-data";
import { ImageWithFallback } from "../components/ImageWithFallback";
import { useCardapio } from "../dados/CardapioContext";
import { categoriasComItens } from "../dados/regras";
import type { ItemCardapio } from "../dados/tipos";
import { Marcado } from "../components/Marcado";

/** Ícone por categoria; categorias novas usam o ícone de talheres. */
const categoryIcons: Record<string, typeof Pizza> = {
  pizzas: Pizza,
  entradas: Wheat,
  sobremesas: CakeSlice,
  bebidas: CupSoda,
};

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function CategoryLink({ category }: { category: Category }) {
  const Icon = categoryIcons[category.id] ?? UtensilsCrossed;

  return (
    <Link
      to={`/menu?category=${category.id}`}
      className="group flex min-w-[76px] flex-col items-center gap-2 border-b-2 border-transparent px-2 py-3 text-xs font-semibold text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground sm:min-w-[112px] sm:flex-row sm:justify-center"
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      {category.name}
    </Link>
  );
}

function MenuRow({
  item,
  onAdd,
  indice = 0,
}: {
  item: ItemCardapio;
  onAdd: (item: MenuItem) => void;
  indice?: number;
}) {
  return (
    <article data-revelar style={atraso(indice % 6)} className="product-row flex gap-3 border-b border-border py-4 last:border-b-0 sm:gap-5">
      <Link
        to={`/item/${item.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary sm:h-28 sm:w-40"
      >
        <ImageWithFallback
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/item/${item.id}`} className="min-w-0 py-2 -my-2">
            <h3 className="text-sm sm:text-base">{item.name}</h3>
          </Link>
          <p className="shrink-0 text-sm font-medium">{formatCurrency(item.price)}</p>
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {item.description}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            {item.prepTime}
          </span>
          {item.esgotado ? (
            <span className="flex min-h-11 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground">
              Esgotado hoje
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                respingarNoClique(e, "var(--primary)", 95);
                voarAteCarrinho(e.currentTarget.closest("article")?.querySelector("img"));
                onAdd(item);
              }}
              aria-label={`Adicionar ${item.name} ao carrinho`}
              className="apertar flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-foreground/40 px-3 text-xs font-medium text-foreground transition-colors hover:bg-primary hover:text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Adicionar</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function OrderSummary() {
  const { items, getItemCount, getTotal } = useCart();
  const count = getItemCount();
  const total = getTotal();

  return (
    <aside className="sticky top-24 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <ShoppingBag className="h-5 w-5 text-foreground" strokeWidth={1.75} aria-hidden="true" />
        <h2 className="text-lg">Seu pedido</h2>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Adicione itens do cardápio para montar seu pedido.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.slice(0, 3).map((cartItem) => (
            <div key={cartItem.cartId} className="flex justify-between gap-3 text-sm">
              <span className="line-clamp-1 text-muted-foreground">
                {cartItem.quantity}× {cartItem.item.name}
              </span>
              <span className="shrink-0 font-semibold">
                {formatCurrency(cartItem.totalPrice)}
              </span>
            </div>
          ))}
          {items.length > 3 && (
            <p className="text-xs text-muted-foreground">
              Mais {items.length - 3} {items.length - 3 === 1 ? "item" : "itens"}
            </p>
          )}
        </div>
      )}

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {count} {count === 1 ? "item" : "itens"}
          </span>
          <span className="text-lg font-semibold">{formatCurrency(total)}</span>
        </div>
        <Link
          to="/cart"
          className="mt-4 flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          Ver carrinho
        </Link>
      </div>

      <div className="mt-5 space-y-3 border-t border-border pt-4 text-xs text-muted-foreground">
        <p className="flex items-start gap-2">
          <Bike className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Entrega simulada ou retirada no balcão.
        </p>
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Endereço informado apenas no checkout.
        </p>
      </div>
    </aside>
  );
}

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { addItem } = useCart();
  const { dados } = useCardapio();
  const menuItems = dados.itens;
  const categories = categoriasComItens(dados);
  const destacados = menuItems.filter((item) => item.featured);
  const featured = destacados.length ? destacados : menuItems.slice(0, 6);
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase("pt-BR");
  const visibleItems = normalizedQuery
    ? menuItems.filter((item) =>
      [item.name, item.description, item.category]
        .join(" ")
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedQuery),
    )
    : featured;

  const handleAdd = (item: MenuItem) => addItem(item, 1, {}, 0);
  // A capa só anima depois que a foto chega (com um limite, caso o evento de carga se perca).
  const [capaPronta, setCapaPronta] = useState(false);
  useEffect(() => {
    const limite = window.setTimeout(() => setCapaPronta(true), 3000);
    return () => window.clearTimeout(limite);
  }, []);

  return (
    <div className="pb-8 lg:pb-12">
      <section className="p-4 sm:p-6">
        <Marcado rotulo="Sua foto de capa aqui" posicao="dentro" bloco>
        <div data-capa={capaPronta ? "pronta" : "carregando"} className="relative min-h-[224px] overflow-hidden rounded-2xl bg-card sm:min-h-[280px]">
          <ImageWithFallback
            src={dados.restaurante.capa}
            alt=""
            onLoad={() => setCapaPronta(true)}
            onError={() => setCapaPronta(true)}
            className="prato absolute inset-0 h-full w-full object-cover"
          />
          <span className="aro" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/48 to-black/10" />
          <div className="vapor" aria-hidden="true"><span /><span /><span /><span /><span /></div>
          <div className="relative flex min-h-[224px] max-w-xl flex-col justify-end p-5 text-white sm:min-h-[280px] sm:p-8">
            <p className="surgir text-sm font-medium text-white/80">{dados.restaurante.chamada}</p>
            <h1 className="mt-1 text-[2rem] text-white sm:text-[2.75rem]"><Palavras texto={dados.restaurante.nome} /></h1>
            <p style={{ "--atraso": "450ms" } as React.CSSProperties} className="surgir mt-2 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
              {dados.restaurante.descricao}
            </p>
          </div>
        </div>
        </Marcado>
      </section>

      <section className="px-4 sm:px-6" aria-label="Busca e categorias">
        <label className="relative block">
          <span className="sr-only">Buscar no cardápio</span>
          <Search
            className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Buscar no cardápio"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-border bg-card pl-12 pr-4 text-sm shadow-sm outline-none transition focus:border-foreground/40"
          />
        </label>

        <div className="mt-3 flex overflow-x-auto border-b border-border scrollbar-hide">
          {categories.map((category) => (
            <CategoryLink key={category.id} category={category} />
          ))}
        </div>
      </section>

      <div className="grid gap-8 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
            <div>
              <h2>{normalizedQuery ? "Resultados" : "Destaques"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {normalizedQuery
                  ? `${visibleItems.length} ${visibleItems.length === 1 ? "item encontrado" : "itens encontrados"}`
                  : "Escolha um item ou veja o cardápio completo."}
              </p>
            </div>
            {!normalizedQuery && (
              <Link
                to="/menu"
                className="hidden shrink-0 items-center gap-1 text-sm font-medium text-foreground sm:flex"
              >
                Ver cardápio completo
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          {visibleItems.length > 0 ? (
            <Marcado rotulo="Seu cardápio, fotos e preços aqui" posicao="direita" bloco>
              <div>
                {visibleItems.map((item, indice) => (
                  <MenuRow key={item.id} item={item} onAdd={handleAdd} indice={indice} />
                ))}
              </div>
            </Marcado>
          ) : (
            <div className="py-14 text-center">
              <Pizza className="mx-auto h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
              <h3 className="mt-3">Nenhum item encontrado</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Tente buscar pelo nome de um prato ou de uma bebida.
              </p>
            </div>
          )}

          {!normalizedQuery && (
            <Link
              to="/menu"
              className="mt-4 flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-border bg-card text-sm font-medium text-foreground sm:hidden"
            >
              Ver cardápio completo
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </section>

        <div className="hidden lg:block">
          <OrderSummary />
        </div>
      </div>
    </div>
  );
}
