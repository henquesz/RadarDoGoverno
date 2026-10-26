import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Fotos oficiais dos senadores têm ~240 KB; o otimizador reduz para o tamanho exibido.
    // As da Câmara já são leves e vão direto do site dela (unoptimized).
    remotePatterns: [new URL("https://legis.senado.leg.br/senadores/fotos-oficiais/**")],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
