import { z } from "zod";

export const packetReturnedParamsSchema = z.object({
  id: z.uuidv4(),
});

export type PacketReturnedParamsSchema = z.infer<
  typeof packetReturnedParamsSchema
>;

export const packetReturnedBodySchema = z
  .object({
    returnReason: z
      .string()
      .trim()
      .min(1, "Return reason cannot be empty.")
      .max(500)
      .optional(),
  })
  .optional();

export type PacketReturnedBodySchema = z.infer<typeof packetReturnedBodySchema>;

export const packetReturnedApiBody = {
  required: false,
  schema: {
    type: "object",
    properties: {
      returnReason: {
        type: "string",
        minLength: 1,
        maxLength: 500,
        example: "Recipient absent after 3 delivery attempts.",
      },
    },
  },
};
