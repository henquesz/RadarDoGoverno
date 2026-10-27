"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useId } from "react";
import { type Estado, confirmarInscricao, pedirInscricao } from "@/app/newsletter/acoes";

/** Campo de e-mail e botão. Depois do envio, dá lugar à mensagem de confirmação. */
export function FormularioNewsletter() {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(pedirInscricao, null);
  const id = useId();

  if (estado?.ok) {
    return (
      <p role="status" className="rounded-2xl bg-surface-2 px-5 py-4 text-[15px] leading-relaxed text-ink">
        {estado.mensagem}
      </p>
    );
  }

  return (
    <form action={acao}>
      <label htmlFor={`${id}-email`} className="sr-only">
        Seu e-mail
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="seu@email.com"
          className="h-12 min-w-0 flex-1 rounded-full border border-linha-forte bg-surface px-5 text-[15px] text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={enviando}
          className="h-12 shrink-0 rounded-full bg-ink px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {enviando ? "Enviando…" : "Assinar"}
        </button>
      </div>
      {/* Armadilha para robôs: fora da tela e fora da ordem do Tab. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Site <input type="text" name="site" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {estado && !estado.ok && (
        <p role="alert" className="mt-3 text-sm text-delta-bad">
          {estado.mensagem}
        </p>
      )}
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        Grátis, um e-mail por semana. Você confirma pelo link que chega na caixa de entrada e cancela com um clique em
        qualquer edição.{" "}
        <Link href="/termos#privacidade" className="link-fino text-ink-2">
          Privacidade
        </Link>
      </p>
    </form>
  );
}

/** Faixa do rodapé. Some nas páginas da newsletter, que já têm o formulário. */
export function ChamadaNewsletter() {
  const caminho = usePathname();
  if (caminho.startsWith("/newsletter")) return null;

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="grid gap-6 border-b border-linha py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,440px)] md:items-start md:gap-12">
        <div className="max-w-md">
          <p className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Newsletter do Radar</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            Aos sábados, por e-mail: os fatos da semana no governo, as votações no Congresso, PIB, dívida pública e
            quanto a União arrecadou.{" "}
            <Link href="/newsletter" className="link-fino text-ink">
              Ver uma edição
            </Link>
          </p>
        </div>
        <FormularioNewsletter />
      </div>
    </div>
  );
}

/** Botão do link de confirmação. A confirmação é um clique, não a abertura da página. */
export function ConfirmarInscricao({ email, token }: { email: string; token: string }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(confirmarInscricao, null);

  if (estado) {
    return (
      <div role={estado.ok ? "status" : "alert"} className="space-y-4">
        <p className={`text-[17px] leading-relaxed ${estado.ok ? "text-ink" : "text-delta-bad"}`}>{estado.mensagem}</p>
        <Link href={estado.ok ? "/" : "/newsletter"} className="link-fino inline-block text-[15px] font-medium text-ink">
          {estado.ok ? "Ir para o Radar do Governo" : "Página da newsletter"}
        </Link>
      </div>
    );
  }

  return (
    <form action={acao} className="space-y-6">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="token" value={token} />
      <p className="text-[17px] leading-relaxed text-ink-2">
        Confirme para receber a newsletter semanal em <strong className="font-semibold text-ink">{email}</strong>.
      </p>
      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-85 disabled:opacity-60"
      >
        {enviando ? "Confirmando…" : "Confirmar inscrição"}
      </button>
    </form>
  );
}
