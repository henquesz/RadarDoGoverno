import Link from "next/link";

/** Página de uma seção que ainda não está no ar (ver src/lib/em-breve.ts). */
export function EmBreve({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 md:pt-16">
      <p className="text-sm font-medium text-ink-2">Em breve</p>
      <h1 className="mt-4 text-[48px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[76px]">{titulo}</h1>
      <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-2">{texto}</p>
      <Link href="/" className="link-fino mt-8 inline-block text-[15px] font-medium text-ink">
        Voltar para a visão geral
      </Link>
    </div>
  );
}
