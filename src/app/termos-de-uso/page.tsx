import { LegalDocumentScreen } from "@/components/LegalDocumentScreen";
import { termsOfUseDocument } from "@/legal/documents";

export default function TermsOfUseScreen() {
  return (
    <LegalDocumentScreen
      icon="gavel"
      intro={termsOfUseDocument.intro}
      sections={termsOfUseDocument.sections}
      title={termsOfUseDocument.title}
      updatedAt={termsOfUseDocument.updatedAt}
      version={termsOfUseDocument.version}
    />
  );
}
