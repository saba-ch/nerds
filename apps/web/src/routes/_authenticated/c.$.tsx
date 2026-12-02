import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Composer } from "@/components/chat/composer";
import { MessageList } from "@/components/chat/message-list";
import { Orb } from "@/components/chat/orb";

export const Route = createFileRoute("/_authenticated/c/$")({
  component: Channel,
});

function Channel() {
  const { _splat: channel } = Route.useParams();
  if (!channel) return <Navigate to="/c/$" params={{ _splat: "general" }} />;

  return (
    <div className="flex h-svh flex-col items-center pt-3.5">
      <Orb />
      <MessageList key={channel} channel={channel} />
      <div className="w-full max-w-3xl px-4 pt-2 pb-4">
        <Composer key={channel} channel={channel} />
      </div>
    </div>
  );
}
