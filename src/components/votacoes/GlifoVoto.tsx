import { COR_GRUPO, type GrupoVoto } from "@/lib/votos";

/** Quadradinho na cor do grupo de voto. Ao lado de um rótulo, nunca sozinho. */
export function GlifoVoto({ grupo, tamanho = 10 }: { grupo: GrupoVoto; tamanho?: number }) {
  // Ausência é espaço vazio: só o contorno, para não sumir no fundo claro.
  const vazio = grupo === "ausente";
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-[3px]"
      style={{
        width: tamanho,
        height: tamanho,
        background: vazio ? "transparent" : COR_GRUPO[grupo],
        boxShadow: vazio ? "inset 0 0 0 1.5px var(--axis)" : undefined,
      }}
    />
  );
}
