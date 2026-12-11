import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { MessageView, TaskView } from "@vercel/board";
import { TypingDots } from "@/components/chat/typing-dots";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { completeTaskMutation } from "@/queries/board";

export const stateWords: Partial<Record<TaskView["state"], string>> = {
  ready: "To do",
  claimed: "Working",
  blocked: "Waiting for you",
  completed: "Done",
};

const blockedWords: Record<string, string> = {
  needs_input: "Waiting for a reply",
  awaiting_approval: "Ready to mark done",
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
  const { mutate } = useMutation(completeTaskMutation);
  const { blocked } = task;
  return (
    <Card size="sm" className="w-4/5 max-w-sm transition-colors hover:bg-muted">
      <Link
        to="."
        search={{ thread: message.id }}
        className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <CardHeader>
          <CardTitle>{message.text}</CardTitle>
          <CardDescription>
            {blockedWords[blocked?.kind ?? ""] ??
              stateWords[task.state] ??
              task.state}{" "}
            · {replies} {replies === 1 ? "reply" : "replies"}{" "}
            {message.labels["thread.typing"] && <TypingDots />}
          </CardDescription>
          {blocked?.kind === "awaiting_approval" && (
            <CardDescription>{blocked.reason}</CardDescription>
          )}
          {task.result && <CardDescription>{task.result}</CardDescription>}
        </CardHeader>
      </Link>
      {blocked?.kind === "awaiting_approval" && (
        <CardFooter>
          <Button
            size="sm"
            onClick={() => mutate({ id: message.id, result: blocked.reason })}
          >
            Mark done
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
