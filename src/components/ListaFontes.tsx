import type { Fonte } from "@/lib/tipos";

export function ListaFontes({ fontes, rotulo = "Fontes" }: { fontes: Fonte[]; rotulo?: string }) {
  if (fontes.length === 0) return null;
  return (
    <p className="text-[13px] leading-relaxed text-muted">
      <span>{rotulo}: </span>
      {fontes.map((f, i) => (
        <span key={f.url}>
          {i > 0 && <span aria-hidden> · </span>}
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="link-fino text-ink-2">
            {f.titulo}
          </a>
        </span>
      ))}
    </p>
  );
}
