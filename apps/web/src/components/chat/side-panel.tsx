import { useNavigate } from "@tanstack/react-router";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

export function SidePanel({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  const isMobile = useIsMobile();
  const navigate = useNavigate({ from: "/c/$" });
  const close = () => navigate({ search: {} });

  if (isMobile)
    return (
      <Sheet open onOpenChange={close}>
        <SheetContent className="gap-0 data-[side=right]:w-full">
          <SheetHeader className="pr-12">
            <SheetTitle className="truncate">{title}</SheetTitle>
          </SheetHeader>
          {children}
        </SheetContent>
      </Sheet>
    );

  return (
    <aside className="flex h-svh w-96 shrink-0 flex-col border-l">
      <header className="flex h-13 shrink-0 items-center gap-2 pr-3 pl-4">
        <h2 className="min-w-0 flex-1 truncate font-heading text-base font-medium">
          {title}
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
      {children}
    </aside>
  );
}
