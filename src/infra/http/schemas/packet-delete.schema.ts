import { z } from "zod";

export const packetDeleteParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketDeleteParamsSchema = z.infer<typeof packetDeleteParamsSchema>;
