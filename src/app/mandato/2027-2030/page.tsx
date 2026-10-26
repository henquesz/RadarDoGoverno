import type { Metadata } from "next";
import { PaginaMandato } from "@/components/PaginaMandato";

export const metadata: Metadata = {
  title: "Mandato 2027–2030",
  description: "O que o presidente reeleito prometeu na campanha de 2026 e os números de partida do novo mandato.",
};

export default function Page() {
  return <PaginaMandato id="2027-2030" />;
}
