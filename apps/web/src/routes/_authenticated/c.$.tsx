import { createFileRoute } from "@tanstack/react-router";
import { Orb } from "@/components/chat/orb";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export const Route = createFileRoute("/_authenticated/c/$")({
  component: Channel,
});

function Channel() {
  return (
    <div className="flex flex-1 flex-col items-center pt-3.5">
      <Orb />
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>
            What people post in this channel shows up here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
