import { Suspense } from "react";
import { ReviewView } from "@/components/review/review-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReviewView />
    </Suspense>
  );
}
