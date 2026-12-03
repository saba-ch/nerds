import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { XIcon } from "lucide-react";
import { Composer } from "@/components/chat/composer";
import { MessageList } from "@/components/chat/message-list";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { threadQuery } from "@/queries/board";

export function ThreadPanel({ id }: { id: string }) {
  const { data: thread } = useQuery(threadQuery(id));
  const isMobile = useIsMobile();
  const navigate = useNavigate({ from: "/c/$" });
  const close = () => navigate({ search: {} });

  const conversation = (
    <>
      <MessageList
        to={{ re: id }}
        threads={thread?.replies.map((message) => ({
          message,
          replies: 0,
          last: null,
        }))}
      />
      <div className="px-4 pt-2 pb-4">
        <Composer to={{ re: id }} />
      </div>
    </>
  );

  if (isMobile)
    return (
      <Sheet open onOpenChange={close}>
        <SheetContent className="gap-0 data-[side=right]:w-full">
          <SheetHeader className="pr-12">
            <SheetTitle className="truncate">{thread?.message.text}</SheetTitle>
          </SheetHeader>
          {conversation}
        </SheetContent>
      </Sheet>
    );

  return (
    <aside className="flex h-svh w-96 shrink-0 flex-col border-l">
      <header className="flex h-13 shrink-0 items-center gap-2 pr-3 pl-4">
        <h2 className="min-w-0 flex-1 truncate font-heading text-base font-medium">
          {thread?.message.text}
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close"
          onClick={close}
        >
          <XIcon />
        </Button>
      </header>
      {conversation}
    </aside>
  );
}
