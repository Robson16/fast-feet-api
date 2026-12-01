import { z } from "zod";

export const userDeleteParamsSchema = z.object({
  id: z.uuidv4(),
});

export type UserDeleteParamsSchema = z.infer<typeof userDeleteParamsSchema>;
