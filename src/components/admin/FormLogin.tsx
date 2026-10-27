"use client";

import { useActionState } from "react";
import { acaoEntrar } from "@/app/admin/acoes";

export function FormLogin() {
  const [estado, enviar, enviando] = useActionState(acaoEntrar, {});
  return (
    <form action={enviar} className="max-w-sm space-y-4">
      <h1 className="text-[44px] leading-none font-medium tracking-[-0.05em] text-ink">Painel de admin</h1>
      <label className="block">
        <span className="text-[13px] font-medium text-ink-2">Senha</span>
        <input
          type="password"
          name="senha"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1.5 h-11 w-full rounded-xl border border-linha-forte bg-surface px-4 text-[15px] text-ink"
        />
      </label>
      {estado.erro && (
        <p role="alert" className="text-sm text-delta-bad">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
