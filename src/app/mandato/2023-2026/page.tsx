import type { Metadata } from "next";
import { PaginaMandato } from "@/components/PaginaMandato";

export const metadata: Metadata = {
  title: "Mandato 2023–2026",
  description: "Promessas de 2022 e o que foi entregue, feitos do governo e a evolução da economia desde a posse.",
};

export default function Page() {
  return <PaginaMandato id="2023-2026" />;
}
