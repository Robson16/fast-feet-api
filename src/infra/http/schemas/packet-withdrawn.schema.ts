import { z } from "zod";

export const packetWithdrawnParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketWithdrawnParamsSchema = z.infer<
  typeof packetWithdrawnParamsSchema
>;
