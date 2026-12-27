import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sortie autonome : seul `.next/standalone` part dans l'image Docker.
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Modules natifs laissés hors du bundle serveur.
  serverExternalPackages: ["pg", "sharp"],
};

export default nextConfig;
