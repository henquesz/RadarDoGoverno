"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { aceitarTermos, assinarTermos, lerAceite, revogarTermos } from "@/lib/termos";
import { dataCurta } from "@/lib/formato";

// O aceite é um objeto novo a cada leitura; comparamos pela data para o React não re-renderizar à toa.
const dataDoAceite = () => lerAceite()?.aceito_em ?? "";
const noServidor = () => null;

/** No fim dos termos: diz se este navegador já aceitou e permite aceitar ou revogar. */
export function ControleAceite() {
  const router = useRouter();
  const aceitoEm = useSyncExternalStore(assinarTermos, dataDoAceite, noServidor);
  if (aceitoEm === null) return <div className="h-12" />;

  return aceitoEm ? (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <p className="text-[15px] text-ink">
        Você aceitou estes termos neste navegador em{" "}
        <span className="tabular font-mono">{dataCurta(aceitoEm)}</span>.
      </p>
      <button
        type="button"
        onClick={revogarTermos}
        className="text-[15px] text-ink-2 underline decoration-[var(--border-strong)] underline-offset-[3px] hover:text-ink"
      >
        Revogar o aceite
      </button>
    </div>
  ) : (
    <BotoesAceite aoAceitar={() => router.push("/")} />
  );
}

/** Na página de recusa: aceitar leva de volta ao site. */
export function AceitarEEntrar() {
  const router = useRouter();
  return <BotoesAceite aoAceitar={() => router.push("/")} textoAceitar="Aceitar e entrar no site" />;
}

function BotoesAceite({ aoAceitar, textoAceitar = "Aceitar os termos" }: { aoAceitar: () => void; textoAceitar?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        aceitarTermos();
        aoAceitar();
      }}
      className="rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-85"
    >
      {textoAceitar}
    </button>
  );
}
