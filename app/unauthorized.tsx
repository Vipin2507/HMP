import Link from "next/link";
import { strings } from "@/lib/strings";

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading text-[28px] leading-[1.5]">
        {strings.errors.unauthorized}
      </h1>
      <Link href="/login" className="text-base leading-[1.5] text-brand underline">
        {strings.login.title}
      </Link>
    </main>
  );
}
