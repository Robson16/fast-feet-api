import { z } from "zod";

export const packetGetParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketGetParamsSchema = z.infer<typeof packetGetParamsSchema>;
