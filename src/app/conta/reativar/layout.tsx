import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Reativar conta | Urbanize",
  description:
    "Confirmação segura para cancelar a exclusão e reativar uma conta Urbanize.",
  referrer: "no-referrer",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function AccountReactivationLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
