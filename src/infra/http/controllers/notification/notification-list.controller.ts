import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { NotificationListByRecipientUseCase } from "@/domain/notification/application/use-cases/notification-list-by-recipient.usecase";
import { CurrentUser } from "@/infra/auth/current-user-decorator";
import { UserPayload } from "@/infra/auth/jwt.strategy";
import { Roles } from "@/infra/auth/roles-decorator";
import { NotificationListResponseDto } from "@/infra/http/dtos/notification-response.dto";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import { NotificationPresenter } from "@/infra/http/presenters/notification-presenter";
import {
  NotificationListQuerySchema,
  notificationListQuerySchema,
} from "@/infra/http/schemas/notification-list.schema";

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller("/notifications")
export class NotificationListController {
  constructor(
    private notificationListByRecipient: NotificationListByRecipientUseCase,
  ) {}

  @Get()
  @Roles("RECIPIENT")
  @ApiOperation({
    summary: "List notifications for the authenticated recipient",
  })
  @ApiQuery({
    name: "page",
    required: false,
    type: Number,
    example: 1,
  })
  @ApiQuery({
    name: "unreadOnly",
    required: false,
    type: Boolean,
    example: true,
    description: "When true, returns only unread notifications.",
  })
  @ApiResponse({
    status: 200,
    description: "Paginated list of notifications.",
    type: NotificationListResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Invalid query parameters.",
  })
  @ApiResponse({ status: 401, description: "Not authenticated." })
  @ApiResponse({ status: 403, description: "Access restricted to recipients." })
  async handle(
    @CurrentUser() user: UserPayload,
    @Query(new ZodValidationPipe(notificationListQuerySchema))
    query: NotificationListQuerySchema,
  ) {
    const result = await this.notificationListByRecipient.execute({
      recipientId: user.sub,
      page: query.page,
      unreadOnly: query.unreadOnly,
    });

    if (result.isLeft()) {
      throw new BadRequestException();
    }

    const notifications = result.value.notifications;

    return {
      notifications: notifications.map(NotificationPresenter.toHTTP),
    };
  }
}
