import type { ApiBodyOptions } from "@nestjs/swagger";
import { z } from "zod";

export const destinationCreateBodySchema = z.object({
  recipientId: z.string().uuid(),
  title: z.string().min(1, "Title is required"),
  addressStreet: z.string().min(1, "Street is required"),
  addressNumber: z.string().min(1, "Number is required"),
  addressComplement: z.string().optional().default(""),
  addressZipCode: z.string().regex(/^\d{5}-\d{3}$/, "Invalid ZIP/CEP format"),
  addressNeighborhood: z.string().min(1, "Neighborhood is required"),
  addressCity: z.string().min(1, "City is required"),
  addressState: z.string().min(1, "State is required"),
  addressCountry: z.string().optional().default("Brazil"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type DestinationCreateBodySchema = z.infer<
  typeof destinationCreateBodySchema
>;

export const destinationCreateApiBody: ApiBodyOptions = {
  schema: {
    type: "object",
    required: [
      "recipientId",
      "title",
      "addressStreet",
      "addressNumber",
      "addressZipCode",
      "addressNeighborhood",
      "addressCity",
      "addressState",
      "latitude",
      "longitude",
    ],
    properties: {
      recipientId: {
        type: "string",
        format: "uuid",
        example: "550e8400-e29b-41d4-a716-446655440000",
      },
      title: { type: "string", minLength: 1, example: "Home" },
      addressStreet: { type: "string", minLength: 1, example: "Main Street" },
      addressNumber: { type: "string", minLength: 1, example: "123" },
      addressComplement: { type: "string", example: "Apartment 4B" },
      addressZipCode: {
        type: "string",
        pattern: "^\\d{5}-\\d{3}$",
        example: "00000-000",
      },
      addressNeighborhood: {
        type: "string",
        minLength: 1,
        example: "Example Neighborhood",
      },
      addressCity: { type: "string", minLength: 1, example: "Example City" },
      addressState: { type: "string", minLength: 1, example: "XX" },
      addressCountry: { type: "string", default: "Brazil" },
      latitude: { type: "number", minimum: -90, maximum: 90, example: 0 },
      longitude: { type: "number", minimum: -180, maximum: 180, example: 0 },
    },
  },
};
