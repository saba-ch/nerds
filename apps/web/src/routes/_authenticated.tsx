import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/auth";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data: session } = await getSession();
    if (!session) throw redirect({ to: "/sign-in" });
  },
  component: Outlet,
});
