import { z } from "zod";

export const packetReturnedParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketReturnedParamsSchema = z.infer<
  typeof packetReturnedParamsSchema
>;
