import { z } from "zod";

export const destinationGetParamsSchema = z.object({
  id: z.uuidv4(),
});

export type DestinationGetParamsSchema = z.infer<
  typeof destinationGetParamsSchema
>;
