import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/login-screen";
import { EmptyState } from "@/components/empty-state";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listActiveLoginUsers } from "@/lib/db/users";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const current = await getCurrentUser();
  if (current) {
    redirect(current.role === "owner" ? "/owner" : "/entry");
  }

  let users;
  try {
    users = await listActiveLoginUsers();
  } catch {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[420px] items-center px-4">
        <EmptyState
          title={strings.errors.generic}
          description={strings.login.dbError}
        />
      </main>
    );
  }

  return <LoginScreen users={users} />;
}
