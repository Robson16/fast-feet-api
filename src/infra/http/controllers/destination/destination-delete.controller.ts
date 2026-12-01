import {
  Controller,
  Delete,
  HttpCode,
  NotFoundException,
  Param,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { DestinationDeleteUseCase } from "@/domain/order/application/use-cases/destination-delete.usecase";
import { Roles } from "@/infra/auth/roles-decorator";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import {
  DestinationDeleteParamsSchema,
  destinationDeleteParamsSchema,
} from "@/infra/http/schemas/destination-delete.schema";

@Controller("/destinations/:id")
@ApiTags("Destinations")
@ApiBearerAuth()
export class DestinationDeleteController {
  constructor(private destinationDelete: DestinationDeleteUseCase) {}

  @Delete()
  @Roles("ADMIN")
  @HttpCode(204)
  @ApiOperation({
    summary: "Delete a destination by ID",
    description: "Removes a destination from the system. Requires ADMIN role.",
  })
  @ApiParam({ name: "id", description: "Destination UUID", format: "uuid" })
  @ApiNoContentResponse({ description: "Destination deleted successfully." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Requires ADMIN role." })
  @ApiNotFoundResponse({ description: "Destination not found." })
  @ApiBadRequestResponse({ description: "Invalid UUID format." })
  async handle(
    @Param(new ZodValidationPipe(destinationDeleteParamsSchema))
    params: DestinationDeleteParamsSchema,
  ) {
    const result = await this.destinationDelete.execute({
      destinationId: params.id,
    });

    if (result.isLeft()) {
      throw new NotFoundException(result.value.message);
    }
  }
}
