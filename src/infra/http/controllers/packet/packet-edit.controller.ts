import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Headers,
  HttpCode,
  NotFoundException,
  Param,
  Put,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { PacketEditUseCase } from "@/domain/order/application/use-cases/packet-edit.usecase";
import { Roles } from "@/infra/auth/roles-decorator";
import { PacketEnvelopeResponseDto } from "@/infra/http/dtos/packet-response.dto";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import { PacketPresenter } from "@/infra/http/presenters/packet-presenter";
import {
  packetEditApiBody,
  PacketEditBodySchema,
  packetEditBodySchema,
  PacketEditParamsSchema,
  packetEditParamsSchema,
} from "@/infra/http/schemas/packet-edit.schema";

@Controller("/packets/:id")
@ApiTags("Packets")
@ApiBearerAuth()
export class PacketEditController {
  constructor(private packetEdit: PacketEditUseCase) {}

  @Put()
  @Roles("ADMIN")
  @HttpCode(200)
  @ApiOperation({
    summary: "Edit a packet's destination or assigned deliverer",
    description:
      "Updates destinationId and/or delivererId for AWAITING_WITHDRAWAL or WITHDRAWN packets. Assigning a deliverer transitions AWAITING_WITHDRAWAL to WITHDRAWN; passing delivererId as null returns a WITHDRAWN packet to AWAITING_WITHDRAWAL. Restricted to ADMIN users.",
  })
  @ApiParam({
    name: "id",
    type: "string",
    description: "Packet UUID",
    format: "uuid",
  })
  @ApiBody(packetEditApiBody)
  @ApiHeader({
    name: "Idempotency-Key",
    required: false,
    description:
      "Optional key to ensure idempotency when creating a notification for a resulting status transition.",
  })
  @ApiOkResponse({
    description: "Packet updated successfully.",
    type: PacketEnvelopeResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Invalid UUID, empty body, or selected user does not have DELIVERER role.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Only ADMIN users can edit packets." })
  @ApiNotFoundResponse({
    description: "Packet, destination, or deliverer not found.",
  })
  @ApiConflictResponse({
    description: "DELIVERED or RETURNED packets cannot be edited.",
  })
  async handle(
    @Param(new ZodValidationPipe(packetEditParamsSchema))
    params: PacketEditParamsSchema,
    @Body(new ZodValidationPipe(packetEditBodySchema))
    body: PacketEditBodySchema,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    const normalizedIdempotencyKey = idempotencyKey?.trim() || undefined;

    const result = await this.packetEdit.execute({
      packetId: params.id,
      destinationId: body.destinationId,
      delivererId: body.delivererId,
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
