import { useMutation } from "@tanstack/react-query";
import { ArrowUp } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import type { PostTo } from "@/api/board";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { useMessageScroller } from "@/components/ui/message-scroller";
import { createPostMutation } from "@/queries/board";

export function Composer({ to }: { to: PostTo }) {
  const [text, setText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const { mutate } = useMutation(createPostMutation(to));
  const { scrollToEnd } = useMessageScroller();
  const canSend = text.trim().length > 0;
  const label = "re" in to ? "Reply" : "Message";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) return;
    mutate({ id: crypto.randomUUID(), ...to, text: text.trim() });
    setText("");
    scrollToEnd({ behavior: "instant" });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit}>
      <InputGroup>
        <InputGroupTextarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={label}
          aria-label={label}
          maxLength={10000}
          className="max-h-48 p-3"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
        />
        <InputGroupAddon align="block-end">
          <InputGroupButton
            type="submit"
            size="icon-sm"
            variant="default"
            className="ml-auto rounded-full"
            aria-label="Send"
          >
            <ArrowUp />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
