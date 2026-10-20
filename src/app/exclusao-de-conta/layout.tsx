import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Exclusão de Conta | Urbanize",
  description:
    "Instruções para solicitar a exclusão ou reativação de uma conta Urbanize.",
};

export default function AccountDeletionLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
