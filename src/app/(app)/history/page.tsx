import { FileText } from "lucide-react";
import { ComingSoon } from "@/components/ui/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="History"
      icon={<FileText className="size-7" strokeWidth={1.75} aria-hidden />}
      blurb="Every win you've logged, ready for your review."
      points={["Filter by date, proof and project", "Search what you did", "Export just what you filtered"]}
    />
  );
}
