import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getSession } from "@/auth";
import { openFeed } from "@/chat/feed";
import { ChannelSidebar } from "@/components/channels/channel-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { channelsQuery } from "@/queries/board";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data: session } = await getSession();
    if (!session) throw redirect({ to: "/sign-in" });
  },
  component: Frame,
});

function Frame() {
  const queryClient = useQueryClient();
  const { data: channels } = useQuery(channelsQuery);
  // The feed starts once, from the first cursor loaded: restarting it from each refetch's cursor could skip an event still on its way.
  const [after, setAfter] = useState<string>();
  if (channels && !after) setAfter(channels.cursor);

  useEffect(() => {
    if (!after) return;
    const feed = openFeed(queryClient, after);
    return () => feed.close();
  }, [queryClient, after]);

  return (
    <SidebarProvider>
      <ChannelSidebar />
      <SidebarInset>
        <SidebarTrigger className="absolute top-3 left-3 z-10" />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
