import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidade | Urbanize",
  description:
    "Informações sobre o tratamento de dados pessoais e os direitos dos usuários do Urbanize.",
};

export default function PrivacyPolicyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
