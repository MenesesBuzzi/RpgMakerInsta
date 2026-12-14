import "./globals.css";

export const metadata = { title: "Grimório", description: "A lore do mundo" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=EB+Garamond:ital@0;1&display=swap" />
      </head>
      <body><main className="pergaminho">{children}</main></body>
    </html>
  );
}
