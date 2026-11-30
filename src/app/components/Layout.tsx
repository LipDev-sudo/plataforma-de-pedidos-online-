import { Abertura } from "../efeitos/Abertura";
import { Abertura3D } from "../efeitos/Abertura3D";

// A cena 3D (e o Three.js) só é baixada quando a abertura vai aparecer.
const carregarForno = () => import("../efeitos/cenaForno");
import "../efeitos/efeitos";
import { Eye, EyeOff, MapPin } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { BottomNav } from "./BottomNav";
import { BrandMark } from "./BrandMark";
import { MarcadoresContext } from "../context/marcadores";
import { Marcado } from "./Marcado";
import { SeloAchse } from "./SeloAchse";
import { restaurante } from "../../restaurante";
import { useCardapio } from "../dados/CardapioContext";

const desktopLinks = [
  { to: "/", label: "Início" },
  { to: "/menu", label: "Cardápio" },
  { to: "/cart", label: "Carrinho" },
  { to: "/orders", label: "Pedidos" },
];

export function Layout() {
  const [marcadores, setMarcadores] = useState(restaurante.demonstracao);
  const { agora, dados } = useCardapio();
  return (
    <MarcadoresContext.Provider value={marcadores}>
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <NavLink to="/" className="inline-flex min-h-11 min-w-0 items-center rounded-lg">
            <Marcado rotulo="Sua logo e seu nome aqui" posicao="abaixo">
              <span className="hidden sm:block">
                <BrandMark />
              </span>
              <span className="sm:hidden">
                <BrandMark compact />
              </span>
            </Marcado>
          </NavLink>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
            {desktopLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                data-carrinho={link.to === "/cart" ? "" : undefined}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 text-left sm:flex">
            <MapPin className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <div>
              <p className="text-xs leading-none text-muted-foreground">Entregar em</p>
              <p className="mt-1 text-sm font-medium">Informe no checkout</p>
            </div>
          </div>
        </div>
      </header>

      {!agora.aberto && (
        <div role="status" className="border-b border-border bg-card px-4 py-3 text-center text-sm">
          <span className="font-medium text-foreground">Fechado agora.</span>{" "}
          <span className="text-muted-foreground">{agora.mensagem}. Você pode ver o cardápio, mas os pedidos voltam quando abrirmos.</span>
        </div>
      )}

      <main className="mx-auto min-h-[calc(100vh-72px)] max-w-6xl bg-background">
        <Abertura3D
          carregar={carregarForno}
          opcoes={{ cor: dados.restaurante.cor }}
          titulo={dados.restaurante.nome}
          subtitulo={dados.restaurante.chamada}
          logo={dados.restaurante.logo}
          reserva={<Abertura nome={dados.restaurante.nome} chamada={dados.restaurante.chamada} logo={dados.restaurante.logo} />}
        />
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card pb-24 pt-6 lg:pb-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-center text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <p>{restaurante.rodape.texto}</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            {restaurante.rodape.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center font-medium transition-colors hover:text-foreground"
              >
                {link.rotulo}
              </a>
            ))}
            {restaurante.demonstracao && (
              <Link to="/admin" className="inline-flex min-h-11 items-center font-medium transition-colors hover:text-foreground">
                Ver o painel do restaurante
              </Link>
            )}
            {restaurante.selo && <SeloAchse />}
          </div>
        </div>
      </footer>

      <BottomNav />

      {restaurante.demonstracao && (
        <button
          type="button"
          onClick={() => setMarcadores((v) => !v)}
          aria-pressed={marcadores}
          aria-label={marcadores ? "Ocultar marcações" : "Ver onde entra sua marca"}
          className="fixed bottom-20 left-4 z-40 inline-flex size-11 items-center justify-center gap-2 rounded-full border border-border bg-secondary/85 text-[13px] font-medium text-muted-foreground backdrop-blur-md transition-colors hover:bg-[#262a31] hover:text-foreground lg:bottom-24 lg:left-auto lg:right-6 lg:w-auto lg:px-4"
        >
          {marcadores ? <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> : <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
          <span className="hidden lg:inline">{marcadores ? "Ocultar marcações" : "Ver onde entra sua marca"}</span>
        </button>
      )}
    </div>
    </MarcadoresContext.Provider>
  );
}
