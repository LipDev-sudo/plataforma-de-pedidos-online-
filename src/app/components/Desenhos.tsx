/**
 * Desenhos à mão da identidade Mesaora: o vapor e a pizza da abertura, reaproveitados
 * nos títulos e nos estados vazios. Decorativos (aria-hidden), na cor do traço atual.
 */
export function Vapor({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" className={`vapor ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M10 26c-4-5 4-8 0-13s4-8 0-11" />
      <path d="M20 26c-4-5 4-8 0-13s4-8 0-11" />
      <path d="M30 26c-4-5 4-8 0-13s4-8 0-11" />
    </svg>
  );
}

export function PizzaDesenho({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="44" fill="#E0A458" />
      <circle cx="60" cy="60" r="37" fill="var(--primary)" />
      {[[46, 48, 6], [70, 44, 5], [72, 70, 6.5], [50, 74, 5.5], [60, 59, 4.5]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#F8E6C2" />
      ))}
      {[[56, 46, 30], [78, 58, -40], [44, 64, 10]].map(([x, y, g]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="5" ry="2.8" fill="var(--manjericao)" transform={`rotate(${g} ${x} ${y})`} />
      ))}
      {[0, 60, 120].map((g) => (
        <line key={g} x1="60" y1="23" x2="60" y2="97" stroke="#FFFBF5" strokeWidth="1.5" transform={`rotate(${g} 60 60)`} />
      ))}
    </svg>
  );
}
