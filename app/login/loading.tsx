import { Skeleton } from "@/components/ui/skeleton";
import { strings } from "@/lib/strings";

export default function LoginLoading() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col gap-3 px-4 py-4">
      <p className="sr-only">{strings.loading}</p>
      <Skeleton className="h-12 w-48" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
