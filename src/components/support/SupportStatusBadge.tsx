import {
  supportStatusLabels,
  supportStatusStyles,
} from "@/lib/support";
import type { SupportTicketStatus } from "@/types/support";

export function SupportStatusBadge({
  status,
}: {
  status: SupportTicketStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${supportStatusStyles[status]}`}
    >
      {supportStatusLabels[status]}
    </span>
  );
}
