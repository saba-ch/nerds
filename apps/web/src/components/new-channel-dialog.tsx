import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { isHTTPError } from "ky";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { createChannelMutation } from "@/queries/board";

const schema = z.object({
  path: z
    .string()
    .min(1, "Enter a name.")
    .max(2048, "Use at most 2048 characters.")
    .regex(
      /^[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_-]*)*$/,
      "Use lowercase letters, numbers, _ and -, with / between parts. Each part starts with a letter or a number.",
    ),
});

const refusal = z.object({ error: z.object({ message: z.string() }) });

export function NewChannelDialog() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { mutateAsync } = useMutation(createChannelMutation);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { path: "" },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        reset();
      }}
    >
      <DialogTrigger render={<SidebarMenuButton />}>
        <Plus />
        <span>New channel</span>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={handleSubmit(async ({ path }) => {
            try {
              const { channel } = await mutateAsync(path);
              setOpen(false);
              reset();
              await navigate({ to: "/c/$", params: { _splat: channel.path } });
            } catch (error) {
              if (isHTTPError(error)) {
                const refused = refusal.safeParse(error.data);
                if (refused.success)
                  return setError("path", {
                    message: refused.data.error.message,
                  });
              }
              setError("path", {
                message: "Could not create the channel. Try again.",
              });
            }
          })}
        >
          <DialogHeader>
            <DialogTitle>New channel</DialogTitle>
            <DialogDescription>
              Everyone here can read and post in it.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!errors.path}>
            <FieldLabel htmlFor="path">Name</FieldLabel>
            <Input
              id="path"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="clients/acme"
              aria-invalid={!!errors.path}
              {...register("path")}
            />
            <FieldDescription>
              A name with a slash, such as clients/acme, goes into a group.
            </FieldDescription>
            <FieldError errors={[errors.path]} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              Create channel
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
