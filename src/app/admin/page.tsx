import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { FilaNoticias } from "@/components/admin/FilaNoticias";
import { FormLogin } from "@/components/admin/FormLogin";
import { PainelTarefas } from "@/components/admin/PainelTarefas";
import { BotaoSair } from "@/components/admin/BotaoSair";
import { armazem } from "@/lib/admin/armazem";
import { AREAS_FEITO, TIPOS_FEITO } from "@/lib/admin/comum";
import { parecidas } from "@/lib/admin/noticias";
import { adminConfigurado, ehAdmin } from "@/lib/admin/sessao";
import { TAREFAS } from "@/lib/admin/tarefas";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// Server Actions desta página herdam o limite: a tarefa mais longa (votações) leva alguns minutos.
export const maxDuration = 300;

export default function Admin() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 pb-24 md:pt-16">
      <Suspense fallback={<p className="text-ink-2">Carregando o painel…</p>}>
        <Painel />
      </Suspense>
    </div>
  );
}

async function Painel() {
  // Sessão, variáveis de ambiente e fila mudam a cada visita: nada daqui entra no build.
  await connection();
  if (!adminConfigurado()) {
    return (
      <Aviso titulo="Painel desligado">
        Defina a variável <code>ADMIN_SENHA</code> (no <code>.env.local</code> ou nas variáveis da Vercel) para liberar o
        painel.
      </Aviso>
    );
  }
  if (!(await ehAdmin())) return <FormLogin />;

  let a;
  try {
    a = armazem();
  } catch (erro) {
    return <Aviso titulo="Falta configurar o armazenamento">{(erro as Error).message}</Aviso>;
  }
  const [fila, execucoes] = await Promise.all([a.noticias("pendente"), a.execucoes(30)]);
  const grupos = Object.fromEntries(fila.map((n) => [n.id, parecidas(n, fila).map((p) => p.id)]));
  const ultimas = Object.fromEntries(TAREFAS.map((t) => [t.id, execucoes.find((e) => e.tarefa === t.id)]));

  return (
    <div className="space-y-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[44px] leading-none font-medium tracking-[-0.05em] text-ink md:text-[60px]">Painel de admin</h1>
          <p className="mt-4 text-[15px] text-ink-2">
            {a.modo === "local"
              ? "Modo local: grava nos arquivos de data/ e a fila fica em .admin/."
              : "Supabase: grava no banco e publica com um novo deploy na Vercel."}{" "}
            Roda sozinho toda quinta-feira às 8h; a coleta de notícias, todo dia às 7h.
          </p>
        </div>
        <BotaoSair />
      </header>

      <section aria-labelledby="dados" className="space-y-5">
        <h2 id="dados" className="text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">
          Atualizar dados
        </h2>
        <PainelTarefas tarefas={TAREFAS} ultimas={ultimas} modo={a.modo} />
      </section>

      <section aria-labelledby="fila" className="space-y-5">
        <h2 id="fila" className="text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">
          Para analisar <span className="tabular font-mono text-ink-2">{fila.length}</span>
        </h2>
        <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
          Atos oficiais e notícias sobre o governo, dos últimos 14 dias. Publicar transforma o item num feito, que passa
          pelo motor de verificação: precisa do argumento a favor, da crítica e de ao menos uma fonte que não seja do
          governo.
        </p>
        <FilaNoticias fila={fila} parecidas={grupos} areas={AREAS_FEITO} tipos={TIPOS_FEITO} />
      </section>

      <section aria-labelledby="historico" className="space-y-5">
        <h2 id="historico" className="text-[28px] leading-tight font-medium tracking-[-0.03em] text-ink">
          Histórico
        </h2>
        {execucoes.length === 0 ? (
          <p className="text-ink-2">Nenhuma execução ainda.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-linha bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Quando</th>
                  <th scope="col" className="px-3 py-2 font-medium">Tarefa</th>
                  <th scope="col" className="px-3 py-2 font-medium">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {execucoes.map((e) => (
                  <tr key={`${e.tarefa}-${e.inicio}`} className="border-t border-linha align-top">
                    <td className="tabular px-3 py-2 font-mono text-[13px] whitespace-nowrap text-ink-2">{quando(e.inicio)}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-ink">{TAREFAS.find((t) => t.id === e.tarefa)?.nome ?? e.tarefa}</td>
                    <td className={`px-3 py-2 ${e.ok ? "text-ink-2" : "text-delta-bad"}`}>{e.resumo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

function Aviso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="max-w-xl rounded-2xl border border-linha bg-surface p-6">
      <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">{titulo}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{children}</p>
    </div>
  );
}
