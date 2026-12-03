import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { TaskView } from "@vercel/board";
import { Circle, CircleDashed, CircleDot } from "lucide-react";
import { SidePanel } from "@/components/chat/side-panel";
import { AddTask } from "@/components/tasks/add-task";
import { stateWords } from "@/components/threads/thread-item";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { tasksQuery } from "@/queries/board";

const stateIcons: Partial<Record<TaskView["state"], typeof Circle>> = {
  ready: Circle,
  claimed: CircleDashed,
  blocked: CircleDot,
};

export function TasksPanel({ channel }: { channel: string }) {
  const { data } = useQuery(tasksQuery);
  const now = Date.now();

  return (
    <SidePanel title="Tasks">
      {data?.tasks.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No tasks yet</EmptyTitle>
            <EmptyDescription>
              Tasks people and agents add show up here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex-1 overflow-y-auto px-1 pb-2">
          {[
            ...Map.groupBy(data?.tasks ?? [], (task) => task.message.channel),
          ].map(([path, tasks]) => (
            <section key={path}>
              <h3 className="px-3 pt-4 pb-1 text-xs font-medium text-muted-foreground">
                {path} · {tasks.length}
              </h3>
              <ItemGroup>
                {tasks.map(({ message, last }) => {
                  const state = message.task?.state ?? "ready";
                  const Icon = stateIcons[state] ?? Circle;
                  const minutes = Math.floor(
                    (now - Date.parse(message.createdAt)) / 60000,
                  );
                  return (
                    <Item
                      key={message.id}
                      size="sm"
                      render={
                        <Link
                          to="/c/$"
                          params={{ _splat: path }}
                          search={{ thread: message.id }}
                        />
                      }
                    >
                      <ItemMedia variant="icon">
                        <Icon />
                      </ItemMedia>
                      <ItemContent className="min-w-0">
                        <ItemTitle>{message.text}</ItemTitle>
                        <ItemDescription className="line-clamp-1">
                          {stateWords[state] ?? state}
                          {last && ` · ${last.text}`}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions className="self-start text-xs text-muted-foreground">
                        {minutes < 60
                          ? `${minutes}m`
                          : minutes < 1440
                            ? `${Math.floor(minutes / 60)}h`
                            : `${Math.floor(minutes / 1440)}d`}
                      </ItemActions>
                    </Item>
                  );
                })}
              </ItemGroup>
            </section>
          ))}
        </div>
      )}
      <div className="px-4 pt-2 pb-4">
        <AddTask channel={channel} />
      </div>
    </SidePanel>
  );
}
