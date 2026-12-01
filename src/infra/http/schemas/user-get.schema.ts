import { z } from "zod";

export const userGetParamsSchema = z.object({
  id: z.uuidv4(),
});

export type UserGetParamsSchema = z.infer<typeof userGetParamsSchema>;
