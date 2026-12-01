import type { ApiBodyOptions } from "@nestjs/swagger";
import { z } from "zod";

export const accountRegisterBodySchema = z.object({
  name: z.string(),
  cpf: z.string(),
  email: z.string().email(),
  password: z
    .string()
    .min(6, "The password must be at least 6 characters long."),
});

export type AccountRegisterBodySchema = z.infer<
  typeof accountRegisterBodySchema
>;

export const accountRegisterApiBody: ApiBodyOptions = {
  schema: {
    type: "object",
    required: ["name", "cpf", "email", "password"],
    properties: {
      name: { type: "string", example: "John Doe" },
      cpf: { type: "string" },
      email: {
        type: "string",
        format: "email",
        example: "john.doe@example.com",
      },
      password: {
        type: "string",
        format: "password",
        minLength: 6,
        example: "strong-password",
      },
    },
  },
};
