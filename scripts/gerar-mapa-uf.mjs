// Gera data/mapa-uf.json: o contorno de cada estado como caminho SVG, a partir da malha
// oficial do IBGE. As fronteiras não mudam, então isto roda só quando for preciso refazer.
//
// Uso: node scripts/gerar-mapa-uf.mjs
//
// Projeção equirretangular com a longitude encolhida pelo cosseno da latitude média do
// país: simples e sem dependências, e a distorção é pequena na escala de um mapa de estados.

import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ARQUIVO = fileURLToPath(new URL("../data/mapa-uf.json", import.meta.url));
const MALHA =
  "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF";
const LARGURA = 1000;
// Estados pequenos demais para caber a sigla dentro: o rótulo fica no painel e na tabela.
const AREA_MINIMA_ROTULO = 1800;

const UFS = {
  11: ["RO", "Rondônia"], 12: ["AC", "Acre"], 13: ["AM", "Amazonas"], 14: ["RR", "Roraima"],
  15: ["PA", "Pará"], 16: ["AP", "Amapá"], 17: ["TO", "Tocantins"], 21: ["MA", "Maranhão"],
  22: ["PI", "Piauí"], 23: ["CE", "Ceará"], 24: ["RN", "Rio Grande do Norte"], 25: ["PB", "Paraíba"],
  26: ["PE", "Pernambuco"], 27: ["AL", "Alagoas"], 28: ["SE", "Sergipe"], 29: ["BA", "Bahia"],
  31: ["MG", "Minas Gerais"], 32: ["ES", "Espírito Santo"], 33: ["RJ", "Rio de Janeiro"], 35: ["SP", "São Paulo"],
  41: ["PR", "Paraná"], 42: ["SC", "Santa Catarina"], 43: ["RS", "Rio Grande do Sul"],
  50: ["MS", "Mato Grosso do Sul"], 51: ["MT", "Mato Grosso"], 52: ["GO", "Goiás"], 53: ["DF", "Distrito Federal"],
};

const res = await fetch(MALHA, { headers: { "User-Agent": "radar-do-governo/1.0" } });
if (!res.ok) throw new Error(`IBGE respondeu HTTP ${res.status}`);
const malha = await res.json();

const poligonos = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const todos = malha.features.flatMap((f) => poligonos(f.geometry).flat(2));
const lats = todos.map((p) => p[1]);
const lons = todos.map((p) => p[0]);
const k = Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180));
const x0 = Math.min(...lons) * k;
const y0 = Math.max(...lats);
const escala = LARGURA / (Math.max(...lons) * k - x0);
const altura = Math.ceil((y0 - Math.min(...lats)) * escala);
const projetar = ([lon, lat]) => [(lon * k - x0) * escala, (y0 - lat) * escala];

/** Área (com sinal) e centroide de um anel já projetado. */
function geometria(anel) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < anel.length - 1; i++) {
    const [x1, y1] = anel[i];
    const [x2, y2] = anel[i + 1];
    const c = x1 * y2 - x2 * y1;
    a += c;
    cx += (x1 + x2) * c;
    cy += (y1 + y2) * c;
  }
  return { area: Math.abs(a / 2), x: cx / (3 * a), y: cy / (3 * a) };
}

const ufs = malha.features
  .map((f) => {
    const [uf, nome] = UFS[Number(f.properties.codarea)];
    const aneis = poligonos(f.geometry).map((p) => p.map((anel) => anel.map(projetar)));
    const d = aneis
      .flat()
      .map((anel) => "M" + anel.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") + "Z")
      .join("");
    // O rótulo vai no centroide do maior pedaço (ilhas e arquipélagos não puxam a sigla para o mar).
    const maior = aneis.map((p) => geometria(p[0])).sort((a, b) => b.area - a.area)[0];
    return {
      uf,
      nome,
      d,
      rotulo: maior.area >= AREA_MINIMA_ROTULO ? { x: Math.round(maior.x), y: Math.round(maior.y) } : null,
    };
  })
  .sort((a, b) => a.uf.localeCompare(b.uf));

await writeFile(
  ARQUIVO,
  JSON.stringify({ fonte: "IBGE, malha de unidades da federação (API de malhas v3)", largura: LARGURA, altura, ufs }) + "\n",
  "utf8",
);
console.log(`Gravado em ${ARQUIVO}: ${ufs.length} estados, ${LARGURA}×${altura}.`);
