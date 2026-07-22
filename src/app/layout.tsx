import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'STRIDE — Velocidade Pura | Tênis de Corrida 2026',
  description:
    'Descubra o novo tênis de corrida STRIDE Pro X. Carbono integrado, design aerodinâmico e retorno de energia incomparável para corredores que buscam o máximo desempenho.',
  openGraph: {
    title: 'STRIDE — Velocidade Pura',
    description:
      'O novo tênis de corrida com carbono integrado e retorno de energia incomparável.',
    images: ['/video/poster.jpg'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-brand-dark text-white">
        {children}
      </body>
    </html>
  );
}
