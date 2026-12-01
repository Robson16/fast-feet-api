import { z } from "zod";

export const notificationListQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .default("1")
    .transform(Number)
    .pipe(z.number().int().min(1)),
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export type NotificationListQuerySchema = z.infer<
  typeof notificationListQuerySchema
>;
