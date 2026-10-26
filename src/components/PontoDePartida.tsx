import { CartaoIndicador } from "./CartaoIndicador";
import { GradeNumeros } from "./Secao";
import { CONFIG, serie, ultimo } from "@/lib/dados";

const IDS = ["ipca_12m", "desemprego", "divida_bruta", "resultado_primario", "selic", "dolar", "salario_minimo"];

/** Últimos números oficiais antes do 4º mandato: a régua para avaliar o que vier. */
export function PontoDePartida() {
  const pib = serie("pib_crescimento");
  return (
    <GradeNumeros>
      <CartaoIndicador cfg={CONFIG.pib_crescimento} atual={ultimo(pib)} periodo={`em ${ultimo(pib)?.data.slice(0, 4)}`} />
      {IDS.map((id) => (
        <CartaoIndicador key={id} cfg={CONFIG[id]} atual={ultimo(serie(id))} />
      ))}
    </GradeNumeros>
  );
}
