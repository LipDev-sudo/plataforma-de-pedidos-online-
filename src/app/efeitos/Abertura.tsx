import { useEffect, useState } from "react";
import { deveAbrir } from "./abertura";
import "./abertura.css";

/** Abertura do cardápio: um prato se desenha, o vapor sobe, o nome aparece e o prato cresce até mostrar a página. */
// Queijo e manjericão espalhados sobre o molho (x, y, raio / x, y, giro).
const QUEIJO = [[86, 112, 7], [112, 108, 6], [118, 132, 7.5], [96, 140, 6.5], [80, 130, 5.5], [104, 124, 5], [124, 117, 4.5]];
const MANJERICAO = [[94, 118, 30], [110, 138, -40], [122, 124, 70], [84, 140, 10]];

export function Abertura({ nome, chamada, logo }: { nome: string; chamada: string; logo?: string }) {
  const [fase, setFase] = useState<"off" | "on" | "saindo">(() => (deveAbrir() ? "on" : "off"));

  useEffect(() => {
    if (fase !== "on") return;
    const sair = window.setTimeout(() => setFase("saindo"), 4200);
    const pular = () => setFase("saindo");
    window.addEventListener("keydown", pular, { once: true });
    return () => { window.clearTimeout(sair); window.removeEventListener("keydown", pular); };
  }, [fase]);
  useEffect(() => {
    if (fase !== "saindo") return;
    const fim = window.setTimeout(() => setFase("off"), 800);
    return () => window.clearTimeout(fim);
  }, [fase]);

  if (fase === "off") return null;
  return (
    <div className={`abertura abertura-prato ${fase === "saindo" ? "saindo" : ""}`} aria-hidden="true" onClick={() => setFase("saindo")}>
      <div className="abertura-centro">
        <svg viewBox="0 0 200 200" className="prato-desenho">
          <path className="fumaca f1" d="M80 52 C 70 38, 90 30, 80 16 S 88 -4, 82 -14" />
          <path className="fumaca f2" d="M100 48 C 90 34, 110 26, 100 12 S 108 -8, 102 -18" />
          <path className="fumaca f3" d="M120 52 C 110 38, 130 30, 120 16 S 128 -4, 122 -14" />
          <circle className="borda b1" cx="100" cy="125" r="66" />
          <circle className="borda b2" cx="100" cy="125" r="56" />
          <g className="pizza">
            <circle className="massa" cx="100" cy="125" r="47" />
            <circle className="molho" cx="100" cy="125" r="40" />
            {QUEIJO.map(([x, y, r], i) => (
              <circle key={`q${i}`} className="queijo" style={{ animationDelay: `${1.55 + i * 0.08}s` }} cx={x} cy={y} r={r} />
            ))}
            {MANJERICAO.map(([x, y, giro], i) => (
              <ellipse key={`m${i}`} className="manjericao" style={{ animationDelay: `${2.05 + i * 0.1}s` }} cx={x} cy={y} rx="5.5" ry="3" transform={`rotate(${giro} ${x} ${y})`} />
            ))}
            {[0, 60, 120].map((g, i) => (
              <line key={`c${i}`} className="corte" style={{ animationDelay: `${2.4 + i * 0.15}s` }} x1="100" y1="78" x2="100" y2="172" transform={`rotate(${g} 100 125)`} />
            ))}
          </g>
        </svg>
        {logo ? <img src={logo} alt="" className="abertura-logo" /> : null}
        <p className="abertura-chamada">{chamada}</p>
        <p className="abertura-nome">
          {nome.split("").map((l, i) => <span key={i} style={{ animationDelay: `${2.1 + i * 0.045}s` }}>{l === " " ? " " : l}</span>)}
        </p>
      </div>
    </div>
  );
}
