import { useMutation } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { createTaskMutation } from "@/queries/board";

export function AddTask({ channel }: { channel: string }) {
  const [text, setText] = useState("");
  const { mutate } = useMutation(createTaskMutation);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        mutate({ channel, id: crypto.randomUUID(), text: text.trim() });
        setText("");
      }}
    >
      <InputGroup>
        <InputGroupAddon>
          <Plus />
        </InputGroupAddon>
        <InputGroupInput
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a task…"
          aria-label="Add a task"
          maxLength={10000}
        />
      </InputGroup>
    </form>
  );
}
