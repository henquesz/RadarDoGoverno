import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmBreve } from "@/components/EmBreve";
import { ConfirmarInscricao } from "@/components/newsletter/Inscricao";
import { EM_BREVE } from "@/lib/em-breve";

export const metadata: Metadata = {
  title: "Confirmar inscrição",
  robots: { index: false },
};

export default function Confirmar({ searchParams }: PageProps<"/newsletter/confirmar">) {
  if (EM_BREVE.newsletter) {
    return <EmBreve titulo="Newsletter" texto="As inscrições na newsletter abrem em breve." />;
  }
  return (
    <div className="mx-auto max-w-xl px-5 pt-14 md:pt-24">
      <h1 className="text-[40px] leading-none font-medium tracking-[-0.04em] text-ink md:text-[56px]">
        Confirmar inscrição
      </h1>
      <div className="mt-8">
        <Suspense fallback={<p className="text-[17px] text-ink-2">Carregando…</p>}>
          <Pedido searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Pedido({ searchParams }: Pick<PageProps<"/newsletter/confirmar">, "searchParams">) {
  const { email, token } = await searchParams;
  if (typeof email !== "string" || typeof token !== "string") {
    return (
      <p className="text-[17px] leading-relaxed text-ink-2">
        O link está incompleto. Copie o endereço inteiro do e-mail de confirmação ou peça um novo na{" "}
        <Link href="/newsletter" className="link-fino text-ink">
          página da newsletter
        </Link>
        .
      </p>
    );
  }
  return <ConfirmarInscricao email={email} token={token} />;
}
