import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ComposeForge — Visual Docker Compose Builder",
  description: "Pick services like PostgreSQL, Redis, MongoDB or Nginx, tweak ports and env vars, and get a validated docker-compose.yml plus .env.example instantly. Free, no sign-up, 100% client-side.",
  keywords: ["docker compose generator", "docker-compose.yml builder", "docker compose visual editor", "compose file generator"],
  openGraph: { title: "ComposeForge — Visual Docker Compose Builder", description: "Build a validated docker-compose.yml visually. Free and instant.", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-slate-950 text-slate-100 antialiased">{children}</body></html>);
}
