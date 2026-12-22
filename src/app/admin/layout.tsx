import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";

function AdminLoading() {
  return (
    <div className="flex h-[calc(100svh-4rem)] w-full items-center justify-center bg-slate-50 p-6">
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm"
      >
        Verifying administrator session…
      </div>
    </div>
  );
}

async function AdminAccess({ children }: { children: ReactNode }) {
  await ensureMediFlowMongoConnection();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/signin");
  }

  if (session.user.role !== "admin") {
    redirect("/");
  }

  return (
    <AdminShell
      admin={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminAccess>{children}</AdminAccess>
    </Suspense>
  );
}
