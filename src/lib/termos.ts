// Aceite dos termos de uso. Fica só no navegador (localStorage): o site não tem cadastro
// nem guarda dados pessoais. Ao mudar os termos, troque VERSAO para pedir um novo aceite.

export const VERSAO_TERMOS = "2026-10-26";
const CHAVE = "radar:termos";
const EVENTO = "radar:termos";

/**
 * Rotas que precisam abrir sem o aceite: os termos, para quem quer ler antes de decidir, e a
 * confirmação da newsletter, que chega por e-mail e muitas vezes abre em outro aparelho.
 */
export const ROTAS_LIVRES = ["/termos", "/termos/recusados", "/newsletter/confirmar"];

export type Aceite = { versao: string; aceito_em: string };

// Sem localStorage (navegação privada restrita), o aceite vale só para esta visita.
let aceiteDaVisita = false;

export function lerAceite(): Aceite | null {
  try {
    const a = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Aceite | null;
    return a?.versao === VERSAO_TERMOS ? a : null;
  } catch {
    return null;
  }
}

function avisar(aceito: boolean) {
  document.documentElement.dataset.termos = aceito ? "aceitos" : "pendentes";
  window.dispatchEvent(new Event(EVENTO));
}

export function aceitarTermos() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ versao: VERSAO_TERMOS, aceito_em: new Date().toISOString() }));
  } catch {
    aceiteDaVisita = true;
  }
  avisar(true);
}

export function revogarTermos() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {}
  aceiteDaVisita = false;
  avisar(false);
}

export const aceitoAgora = () => aceiteDaVisita || lerAceite() !== null;

/** Para useSyncExternalStore: avisa quando o aceite muda nesta aba ou em outra. */
export function assinarTermos(aoMudar: () => void) {
  window.addEventListener(EVENTO, aoMudar);
  window.addEventListener("storage", aoMudar);
  return () => {
    window.removeEventListener(EVENTO, aoMudar);
    window.removeEventListener("storage", aoMudar);
  };
}

/**
 * Roda no <head>, antes da primeira pintura: marca o <html> para quem já aceitou, e o CSS
 * esconde o aviso sem piscar. Precisa ficar em sincronia com CHAVE e VERSAO_TERMOS.
 */
export const SCRIPT_TERMOS = `(function(){try{var a=JSON.parse(localStorage.getItem(${JSON.stringify(
  CHAVE,
)})||"null");if(a&&a.versao===${JSON.stringify(VERSAO_TERMOS)})document.documentElement.dataset.termos="aceitos"}catch(e){}})()`;
