import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { signOut, useSession } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/")({ component: Home });

function Home() {
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();

  if (isPending) return null;

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>nerds</CardTitle>
          <CardDescription>Signed in as {session?.user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              signOut({
                fetchOptions: {
                  onSuccess: () => navigate({ to: "/sign-in" }),
                },
              })
            }
          >
            Sign out
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
