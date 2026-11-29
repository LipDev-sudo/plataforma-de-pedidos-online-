import { RouterProvider } from "react-router/dom";
import { router } from "./routes";
import { CartProvider } from "./context/CartContext";
import { CardapioProvider, useCardapio } from "./dados/CardapioContext";

/** Na versão do restaurante, espera o cardápio salvo antes de mostrar a página. */
function Conteudo() {
  const { modo } = useCardapio();
  if (modo === "carregando") {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Carregando o cardápio…
      </div>
    );
  }
  return <RouterProvider router={router} />;
}

export default function App() {
  return (
    <CardapioProvider>
      <CartProvider>
        <Conteudo />
      </CartProvider>
    </CardapioProvider>
  );
}
