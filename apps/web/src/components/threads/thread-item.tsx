import { Link } from "@tanstack/react-router";
import type { MessageView, TaskView } from "@vercel/board";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const stateWords: Partial<Record<TaskView["state"], string>> = {
  claimed: "Working",
  blocked: "Waiting for you",
};

export function ThreadItem({
  message,
  task,
  replies,
}: {
  message: MessageView;
  task: TaskView;
  replies: number;
}) {
  return (
    <Link
      to="/c/$"
      params={{ _splat: message.channel }}
      search={{ task: message.id }}
      className="w-4/5 max-w-sm rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card size="sm" className="transition-colors hover:bg-muted">
        <CardHeader>
          <CardTitle>{message.text}</CardTitle>
          <CardDescription>
            {stateWords[task.state] ?? task.state} · {replies}{" "}
            {replies === 1 ? "reply" : "replies"}
          </CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}
