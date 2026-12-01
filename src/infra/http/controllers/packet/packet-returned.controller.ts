import {
  BadRequestException,
  ConflictException,
  Controller,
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
import { PacketUpdateStatusToReturnedUseCase } from "@/domain/order/application/use-cases/packet-update-status-to-returned.usecase";
import { Roles } from "@/infra/auth/roles-decorator";
import { PacketEnvelopeResponseDto } from "@/infra/http/dtos/packet-response.dto";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import { PacketPresenter } from "@/infra/http/presenters/packet-presenter";
import {
  PacketReturnedParamsSchema,
  packetReturnedParamsSchema,
} from "@/infra/http/schemas/packet-returned.schema";

@Controller("/packets/:id/returned")
@ApiTags("Packets")
@ApiBearerAuth()
export class PacketReturnedController {
  constructor(
    private packetUpdateStatusToReturned: PacketUpdateStatusToReturnedUseCase,
  ) {}

  @Post()
  @Roles("ADMIN")
  @HttpCode(200)
  @ApiOperation({
    summary: "Mark a packet as returned",
    description:
      "Updates a packet status to RETURNED and clears its assigned deliverer. Restricted to ADMIN users.",
  })
  @ApiParam({ name: "id", description: "Packet UUID", format: "uuid" })
  @ApiOkResponse({
    description: "Packet marked as returned successfully.",
    type: PacketEnvelopeResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid UUID format." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Only ADMIN users can mark packets as returned.",
  })
  @ApiNotFoundResponse({ description: "Packet not found." })
  @ApiConflictResponse({
    description: "Packet is already returned or still awaiting withdrawal.",
  })
  @ApiHeader({
    name: "Idempotency-Key",
    required: false,
    description:
      "Optional key to ensure idempotency when creating a notification for this status transition.",
  })
  async handle(
    @Param(new ZodValidationPipe(packetReturnedParamsSchema))
    params: PacketReturnedParamsSchema,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    const normalizedIdempotencyKey = idempotencyKey?.trim() || undefined;

    const result = await this.packetUpdateStatusToReturned.execute({
      packetId: params.id,
      idempotencyKey: normalizedIdempotencyKey,
    });

    if (result.isLeft()) {
      const error = result.value;

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        case NotAllowedError:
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
