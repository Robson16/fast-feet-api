import { z } from "zod";

export const packetDeliveredParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketDeliveredParamsSchema = z.infer<
  typeof packetDeliveredParamsSchema
>;
