import { z } from "zod";

export const notificationReadParamsSchema = z.object({
  id: z.string().uuid(),
});

export type NotificationReadParamsSchema = z.infer<
  typeof notificationReadParamsSchema
>;
