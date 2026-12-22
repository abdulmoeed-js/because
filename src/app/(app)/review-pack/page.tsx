import { Suspense } from "react";
import { ReviewPackView } from "@/components/review-pack/review-pack-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReviewPackView />
    </Suspense>
  );
}
