import ky from "ky";

export const stopTurn = (session: string) =>
  ky
    .post(
      `${import.meta.env.VITE_API_URL ?? "http://localhost:3000"}/api/stop/${session}`,
      { credentials: "include", retry: 0 },
    )
    .json<{ stopped: boolean }>();
