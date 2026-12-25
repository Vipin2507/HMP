import { InboxIcon } from "lucide-react";
import { strings } from "@/lib/strings";

type EmptyStateProps = {
  title?: string;
  description: string;
  action?: React.ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[12px] border border-border bg-surface px-4 py-8 text-center">
      <InboxIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <h2 className="font-heading text-lg leading-[1.5]">
        {title ?? strings.empty.title}
      </h2>
      <p className="max-w-sm text-base leading-[1.5] text-muted-foreground">
        {description}
      </p>
      {action}
    </div>
  );
}
