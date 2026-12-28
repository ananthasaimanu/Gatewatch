/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export for GitHub Pages hosting (project site: /Gatewatch/).
  output: "export",
  basePath: "/Gatewatch",
  assetPrefix: "/Gatewatch/",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
