import { z } from "zod";

export const packetGetDeliveryPhotoParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketGetDeliveryPhotoParamsSchema = z.infer<
  typeof packetGetDeliveryPhotoParamsSchema
>;
