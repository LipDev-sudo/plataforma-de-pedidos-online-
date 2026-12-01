import { BookOpen, ClipboardList, Home, ShoppingCart } from "lucide-react";
import { NavLink } from "react-router";
import { useCart } from "../context/CartContext";
import { Indicador } from "../efeitos/Indicador";

const navItems = [
  { to: "/", icon: Home, label: "Início" },
  { to: "/menu", icon: BookOpen, label: "Cardápio" },
  { to: "/cart", icon: ShoppingCart, label: "Carrinho" },
  { to: "/orders", icon: ClipboardList, label: "Pedidos" },
];

export function BottomNav() {
  const { getItemCount } = useCart();
  const itemCount = getItemCount();

  return (
    <nav
      className="barra-inferior fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      aria-label="Navegação principal"
    >
      <div className="relative mx-auto grid h-16 max-w-md grid-cols-4">
        {/* Traço na cor da marca em cima do item ativo, deslizando entre eles. */}
        <Indicador alvo='[aria-current="page"]' className="after:absolute after:left-1/2 after:top-0 after:h-[3px] after:w-8 after:-translate-x-1/2 after:rounded-b-full after:bg-primary" />
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            viewTransition
            className={({ isActive }) =>
              `nav-item relative flex min-h-11 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`
            }
          >
            <div className="relative" data-carrinho={item.to === "/cart" ? "" : undefined}>
              <item.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              {item.to === "/cart" && itemCount > 0 && (
                <span key={itemCount} className="pulo absolute -right-3 -top-2 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium text-white">
                  {itemCount}
                </span>
              )}
            </div>
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
