import { ApiBodyOptions } from "@nestjs/swagger";
import { z } from "zod";

export const packetEditParamsSchema = z.object({
  id: z.string().uuid(),
});

export type PacketEditParamsSchema = z.infer<typeof packetEditParamsSchema>;

export const packetEditBodySchema = z
  .object({
    destinationId: z.string().uuid().optional(),
    delivererId: z.string().uuid().nullable().optional(),
  })
  .refine(
    (data) =>
      data.destinationId !== undefined || data.delivererId !== undefined,
    {
      message:
        "At least one field (destinationId or delivererId) must be provided.",
    },
  );

export type PacketEditBodySchema = z.infer<typeof packetEditBodySchema>;

export const packetEditApiBody: ApiBodyOptions = {
  required: true,
  schema: {
    type: "object",
    minProperties: 1,
    properties: {
      destinationId: {
        type: "string",
        format: "uuid",
        example: "550e8400-e29b-41d4-a716-446655440000",
        description: "New destination UUID for the packet.",
      },
      delivererId: {
        type: "string",
        format: "uuid",
        nullable: true,
        example: "b2ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90",
        description:
          "DELIVERER user UUID to assign/reassign the packet, or null to unassign and return it to AWAITING_WITHDRAWAL.",
      },
    },
  },
};
