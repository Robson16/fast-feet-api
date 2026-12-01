import { z } from "zod";

export const destinationDeleteParamsSchema = z.object({
  id: z.uuidv4(),
});

export type DestinationDeleteParamsSchema = z.infer<
  typeof destinationDeleteParamsSchema
>;
