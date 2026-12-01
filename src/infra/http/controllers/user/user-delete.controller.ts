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

import { UserDeleteUseCase } from "@/domain/user/application/use-cases/user-delete.usecase";
import { Roles } from "@/infra/auth/roles-decorator";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import {
  UserDeleteParamsSchema,
  userDeleteParamsSchema,
} from "@/infra/http/schemas/user-delete.schema";

@Controller("/users/:id")
@ApiTags("Users")
@ApiBearerAuth()
export class UserDeleteController {
  constructor(private userDelete: UserDeleteUseCase) {}

  @Delete()
  @Roles("ADMIN")
  @HttpCode(204)
  @ApiOperation({
    summary: "Delete a user",
    description: "Removes a user from the system. Requires ADMIN role.",
  })
  @ApiNoContentResponse({ description: "User deleted successfully." })
  @ApiParam({ name: "id", type: String, format: "uuid" })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Requires ADMIN role." })
  @ApiNotFoundResponse({ description: "User not found." })
  @ApiBadRequestResponse({ description: "Invalid UUID format." })
  async handle(
    @Param(new ZodValidationPipe(userDeleteParamsSchema))
    params: UserDeleteParamsSchema,
  ) {
    const result = await this.userDelete.execute({
      userId: params.id,
    });

    if (result.isLeft()) {
      throw new NotFoundException(result.value.message);
    }
  }
}
