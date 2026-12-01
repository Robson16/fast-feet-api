import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { PacketGetDeliveryPhotoUseCase } from "@/domain/order/application/use-cases/packet-get-delivery-photo.usecase";
import { CurrentUser } from "@/infra/auth/current-user-decorator";
import { UserPayload } from "@/infra/auth/jwt.strategy";
import { DeliveryPhotoResponseDto } from "@/infra/http/dtos/packet-response.dto";
import { ZodValidationPipe } from "@/infra/http/pipes/zod-validation-pipe";
import {
  PacketGetDeliveryPhotoParamsSchema,
  packetGetDeliveryPhotoParamsSchema,
} from "@/infra/http/schemas/packet-get-delivery-photo.schema";

@ApiTags("Packets")
@ApiBearerAuth()
@Controller("/packets/:id/delivery-photo")
export class PacketGetDeliveryPhotoController {
  constructor(private packetGetDeliveryPhoto: PacketGetDeliveryPhotoUseCase) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({
    summary: "Get delivery proof photo URL",
    description:
      "Returns a temporary presigned URL for a packet's delivery proof photo. ADMIN can access any packet, RECIPIENT only packets linked to their destination, and DELIVERER only packets assigned to them.",
  })
  @ApiParam({
    name: "id",
    description: "Packet UUID",
    schema: { type: "string", format: "uuid" },
  })
  @ApiResponse({
    status: 200,
    description: "Presigned URL generated successfully.",
    type: DeliveryPhotoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Invalid UUID format.",
  })
  @ApiResponse({
    status: 401,
    description: "Authentication is required.",
  })
  @ApiResponse({
    status: 404,
    description: "Packet or delivery photo not found.",
  })
  async handle(
    @CurrentUser() user: UserPayload,
    @Param(new ZodValidationPipe(packetGetDeliveryPhotoParamsSchema))
    params: PacketGetDeliveryPhotoParamsSchema,
  ) {
    const result = await this.packetGetDeliveryPhoto.execute({
      packetId: params.id,
      requesterId: user.sub,
      requesterRole: user.role,
    });

    if (result.isLeft()) {
      const error = result.value;

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        default:
          throw new BadRequestException(error.message);
      }
    }

    return {
      url: result.value.url,
      expiresIn: result.value.expiresIn,
    };
  }
}
