"use client";

import { useTransition } from "react";
import { acaoSair } from "@/app/admin/acoes";

export function BotaoSair() {
  const [saindo, iniciar] = useTransition();
  return (
    <button
      type="button"
      onClick={() => iniciar(() => acaoSair())}
      disabled={saindo}
      className="text-sm text-ink-2 underline decoration-[var(--border-strong)] underline-offset-[3px] hover:text-ink disabled:opacity-50"
    >
      Sair
    </button>
  );
}
