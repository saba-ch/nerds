import { mutationOptions } from "@tanstack/react-query";
import { stopTurn } from "@/api/stop";

export const stopTurnMutation = mutationOptions({ mutationFn: stopTurn });
