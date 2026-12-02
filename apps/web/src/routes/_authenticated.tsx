import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/auth";
import { ChannelSidebar } from "@/components/channels/channel-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data: session } = await getSession();
    if (!session) throw redirect({ to: "/sign-in" });
  },
  component: Frame,
});

function Frame() {
  return (
    <SidebarProvider>
      <ChannelSidebar />
      <SidebarInset>
        <SidebarTrigger className="absolute top-3 left-3" />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
