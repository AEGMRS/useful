import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data: https://icons.duckduckgo.com https://www.google.com https://*.gstatic.com",
  "connect-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = {
  "Content-Security-Policy": csp,
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "html-csp",
      transformIndexHtml(html, ctx) {
        if (ctx.server) return html;
        const meta = `    <meta http-equiv="Content-Security-Policy" content="${csp.replace(
          /frame-ancestors 'none'; /,
          "",
        )}" />\n`;
        return html.replace('<meta charset="utf-8" />\n', `<meta charset="utf-8" />\n${meta}`);
      },
    },
  ],
  build: {
    sourcemap: false,
  },
  esbuild: {
    drop: ["console", "debugger"],
  },
  preview: {
    headers: securityHeaders,
  },
});
