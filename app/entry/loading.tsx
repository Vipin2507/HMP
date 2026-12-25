import { Skeleton } from "@/components/ui/skeleton";
import { strings } from "@/lib/strings";

export default function EntryLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 px-4 py-6">
      <p className="sr-only">{strings.loading}</p>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
