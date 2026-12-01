import {
  BadRequestException,
  Controller,
  ForbiddenException,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { NotificationReadUseCase } from "@/domain/notification/application/use-cases/notification-read.usecase";
import { CurrentUser } from "@/infra/auth/current-user-decorator";
import { UserPayload } from "@/infra/auth/jwt.strategy";
import { Roles } from "@/infra/auth/roles-decorator";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import {
  NotificationReadParamsSchema,
  notificationReadParamsSchema,
} from "@/infra/http/schemas/notification-read.schema";

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller("/notifications/:id/read")
export class NotificationReadController {
  constructor(private notificationRead: NotificationReadUseCase) {}

  @Patch()
  @HttpCode(204)
  @Roles("RECIPIENT")
  @ApiOperation({
    summary: "Mark a notification as read",
  })
  @ApiParam({
    name: "id",
    type: String,
    format: "uuid",
  })
  @ApiResponse({ status: 204, description: "Notification marked as read." })
  @ApiResponse({ status: 400, description: "Invalid notification ID." })
  @ApiResponse({ status: 401, description: "Not authenticated." })
  @ApiResponse({
    status: 403,
    description:
      "Insufficient permission or the notification belongs to another recipient.",
  })
  @ApiResponse({ status: 404, description: "Notification not found." })
  async handle(
    @CurrentUser() user: UserPayload,
    @Param(new ZodValidationPipe(notificationReadParamsSchema))
    params: NotificationReadParamsSchema,
  ) {
    const result = await this.notificationRead.execute({
      recipientId: user.sub,
      notificationId: params.id,
    });

    if (result.isLeft()) {
      const error = result.value;

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        case NotAllowedError:
          throw new ForbiddenException(error.message);
        default:
          throw new BadRequestException(error.message);
      }
    }
  }
}
