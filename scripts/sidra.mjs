// Leitura da API do Sidra (IBGE), usada para conferir as séries que o Banco Central republica.

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Baixa uma consulta do Sidra e devolve código do período ("202608") → valor (null se inexistente). */
export async function baixarSidra(url) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const [cabecalho, ...linhas] = await res.json();
      // As dimensões vêm na ordem da URL; a do período é a que o cabeçalho chama de mês, trimestre ou ano.
      const dim = Object.keys(cabecalho).find((k) => /^D\dN$/.test(k) && /^(Mês|Trimestre|Trimestre Móvel|Ano)$/.test(cabecalho[k]));
      if (!dim) throw new Error("resposta do Sidra sem dimensão de período");
      const codigo = dim.replace(/N$/, "C");
      // "..." e "-" são dado inexistente.
      return new Map(linhas.map((l) => [l[codigo], /^-?\d/.test(l.V) ? Number(l.V) : null]));
    } catch (erro) {
      ultimoErro = erro;
      await esperar(2000 * tentativa);
    }
  }
  throw ultimoErro;
}
