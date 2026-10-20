import type { Metadata } from "next";

import { LandingPage } from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Urbanize | Apresentação acadêmica",
  robots: { index: false, follow: false },
};

export default function AcademicPresentationPage() {
  return <LandingPage />;
}
