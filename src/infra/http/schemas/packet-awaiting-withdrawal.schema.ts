import { z } from "zod";

export const packetAwaitingWithdrawalParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketAwaitingWithdrawalParamsSchema = z.infer<
  typeof packetAwaitingWithdrawalParamsSchema
>;
