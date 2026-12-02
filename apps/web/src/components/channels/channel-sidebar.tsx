import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ChevronRight, Folder, LogOut } from "lucide-react";
import { signOut, useSession } from "@/auth";
import { NewChannelDialog } from "@/components/channels/new-channel-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { channelsQuery } from "@/queries/board";

export function ChannelSidebar() {
  const { data, isPending } = useQuery(channelsQuery);
  const { data: session } = useSession();
  const { _splat: current } = useParams({ strict: false });
  const navigate = useNavigate();

  const paths = data?.channels.map((channel) => channel.path) ?? [];
  const groups = Object.groupBy(
    paths.filter((path) => path.includes("/")),
    (path) => path.slice(0, path.lastIndexOf("/")),
  );

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 pt-1.5 font-heading text-base font-semibold tracking-tight">
          nerds
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {isPending &&
                ["a", "b", "c", "d"].map((key) => (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuSkeleton />
                  </SidebarMenuItem>
                ))}
              {paths
                .filter((path) => !path.includes("/"))
                .map((path) => (
                  <SidebarMenuItem key={path}>
                    <SidebarMenuButton
                      isActive={path === current}
                      render={<Link to="/c/$" params={{ _splat: path }} />}
                    >
                      <span>{path}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {Object.entries(groups).map(([prefix, members]) => (
          <Collapsible key={prefix} defaultOpen className="group/collapsible">
            <SidebarGroup>
              <SidebarGroupLabel
                className="gap-2"
                render={<CollapsibleTrigger />}
              >
                <Folder />
                <span className="truncate">{prefix}</span>
                <ChevronRight className="ml-auto transition-transform group-data-open/collapsible:rotate-90" />
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenuSub>
                    {members?.map((path) => (
                      <SidebarMenuSubItem key={path}>
                        <SidebarMenuSubButton
                          isActive={path === current}
                          render={<Link to="/c/$" params={{ _splat: path }} />}
                        >
                          <span>{path.slice(prefix.length + 1)}</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <NewChannelDialog />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem className="flex flex-col px-2 py-1 text-sm">
            <span className="truncate font-medium">{session?.user.name}</span>
            <span className="truncate text-xs text-sidebar-foreground/70">
              @{session?.user.username}
            </span>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() =>
                signOut({
                  fetchOptions: {
                    onSuccess: () => navigate({ to: "/sign-in" }),
                  },
                })
              }
            >
              <LogOut />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
