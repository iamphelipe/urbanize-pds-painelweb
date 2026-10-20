import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de Uso | Urbanize",
  description:
    "Condições para criar uma conta e utilizar os serviços do aplicativo Urbanize.",
};

export default function TermsOfUseLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
