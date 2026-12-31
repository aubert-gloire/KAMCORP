/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api',
  },
  experimental: {
    serverComponentsExternalPackages: ['pdfkit'],
    outputFileTracingIncludes: {
      '/api/reports/sales/export/pdf': ['./node_modules/pdfkit/js/data/**/*'],
      '/api/reports/purchases/export/pdf': ['./node_modules/pdfkit/js/data/**/*'],
      '/api/reports/stock/export/pdf': ['./node_modules/pdfkit/js/data/**/*'],
      '/api/reports/expenses/export/pdf': ['./node_modules/pdfkit/js/data/**/*'],
    },
  },
}

module.exports = nextConfig
