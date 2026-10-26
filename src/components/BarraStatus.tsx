import { STATUS } from "@/lib/status";
import type { StatusPromessa } from "@/lib/tipos";

export type ContagemStatus = { status: StatusPromessa; total: number };

/** Barra empilhada do placar. Decorativa: a legenda ao lado sempre mostra os números. */
export function BarraStatus({ contagem, altura = 10 }: { contagem: ContagemStatus[]; altura?: number }) {
  return (
    <div className="flex gap-0.5" style={{ height: altura }} aria-hidden>
      {contagem.map(({ status, total }) => (
        <div
          key={status}
          title={`${STATUS[status].rotulo}: ${total}`}
          className="h-full rounded-[3px]"
          style={{
            flexGrow: total,
            background: status === "aguardando-posse" ? "transparent" : STATUS[status].cor,
            border: status === "aguardando-posse" ? `1.5px dashed ${STATUS[status].cor}` : undefined,
          }}
        />
      ))}
    </div>
  );
}
