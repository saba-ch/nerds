import { useMutation, useQuery } from "@tanstack/react-query";
import { Square } from "lucide-react";
import { threadReplies, useBoard } from "@/chat/store";
import { Composer } from "@/components/chat/composer";
import { MessageList } from "@/components/chat/message-list";
import { Orb } from "@/components/chat/orb";
import { SidePanel } from "@/components/chat/side-panel";
import { Button } from "@/components/ui/button";
import { MessageScrollerProvider } from "@/components/ui/message-scroller";
import { threadQuery } from "@/queries/board";
import { stopTurnMutation } from "@/queries/stop";

export function ThreadPanel({ id }: { id: string }) {
  const { isSuccess } = useQuery(threadQuery(id));
  const { mutate: stop } = useMutation(stopTurnMutation);
  const board = useBoard();
  const root = board.messages[id];
  const replies = isSuccess ? threadReplies(board, id) : undefined;
  const pending = board.pending.filter(
    (post) => "re" in post && post.re === id,
  );

  return (
    <SidePanel title={root?.text}>
      <div className="flex shrink-0 justify-center pb-2">
        <Orb animate={Boolean(root?.labels["thread.working"])} />
        {root?.labels["thread.working"] && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Stop"
            className="absolute translate-x-8 self-center"
            onClick={() => stop(`thread:${id}`)}
          >
            <Square />
          </Button>
        )}
      </div>
      <MessageScrollerProvider autoScroll>
        <MessageList
          to={{ re: id }}
          threads={replies?.map((message) => ({
            message,
            replies: 0,
            last: null,
          }))}
          pending={pending}
          typing={Boolean(root?.labels["thread.typing"])}
        />
        <div className="px-4 pt-2 pb-4">
          <Composer to={{ re: id }} />
        </div>
      </MessageScrollerProvider>
    </SidePanel>
  );
}
