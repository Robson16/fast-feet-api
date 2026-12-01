import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  NotFoundException,
  Param,
  Post,
} from "@nestjs/common";
import { Headers } from "@nestjs/common";
import { ApiHeader } from "@nestjs/swagger";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { UnavailablePacketError } from "@/domain/order/application/use-cases/errors/unavailable-packet-error";
import { PacketUpdateStatusToWithdrawnUseCase } from "@/domain/order/application/use-cases/packet-update-status-to-withdrawn.usecase";
import { CurrentUser } from "@/infra/auth/current-user-decorator";
import { UserPayload } from "@/infra/auth/jwt.strategy";
import { Roles } from "@/infra/auth/roles-decorator";
import { PacketEnvelopeResponseDto } from "@/infra/http/dtos/packet-response.dto";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import { PacketPresenter } from "@/infra/http/presenters/packet-presenter";
import {
  PacketWithdrawnParamsSchema,
  packetWithdrawnParamsSchema,
} from "@/infra/http/schemas/packet-withdrawn.schema";

@Controller("/packets/:id/withdrawal")
@ApiTags("Packets")
@ApiBearerAuth()
export class PacketWithdrawnController {
  constructor(
    private packetUpdateStatusToWithdrawn: PacketUpdateStatusToWithdrawnUseCase,
  ) {}

  @Post()
  @Roles("DELIVERER")
  @HttpCode(200)
  @ApiOperation({
    summary: "Withdraw a packet",
    description:
      "Assigns the authenticated DELIVERER to a packet awaiting withdrawal and updates its status to WITHDRAWN.",
  })
  @ApiParam({ name: "id", description: "Packet UUID", format: "uuid" })
  @ApiOkResponse({
    description: "Packet withdrawn successfully.",
    type: PacketEnvelopeResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid UUID format." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Only DELIVERER users can withdraw packets.",
  })
  @ApiNotFoundResponse({ description: "Packet or deliverer not found." })
  @ApiConflictResponse({
    description: "Packet is not available for withdrawal.",
  })
  @ApiHeader({
    name: "Idempotency-Key",
    required: false,
    description:
      "Optional key to ensure idempotency when creating a notification for this status transition.",
  })
  async handle(
    @CurrentUser() user: UserPayload,
    @Param(new ZodValidationPipe(packetWithdrawnParamsSchema))
    params: PacketWithdrawnParamsSchema,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    const normalizedIdempotencyKey = idempotencyKey?.trim() || undefined;

    const result = await this.packetUpdateStatusToWithdrawn.execute({
      delivererId: user.sub,
      packetId: params.id,
      idempotencyKey: normalizedIdempotencyKey,
    });

    if (result.isLeft()) {
      const error = result.value;

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        case NotAllowedError:
          throw new ForbiddenException(error.message);
        case UnavailablePacketError:
          throw new ConflictException(error.message);
        default:
          throw new BadRequestException(error.message);
      }
    }

    return {
      packet: PacketPresenter.toHTTP(result.value.packet),
    };
  }
}
