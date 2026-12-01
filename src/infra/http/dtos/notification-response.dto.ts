import { ApiProperty } from "@nestjs/swagger";

export class NotificationResponseDto {
  @ApiProperty({ example: "f4ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  id: string = "";

  @ApiProperty({ example: "a1ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  recipientId: string = "";

  @ApiProperty({ example: "b2ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  packetId: string = "";

  @ApiProperty({ example: "Packet ready for withdrawal" })
  title: string = "";

  @ApiProperty({ example: "Your packet is ready for withdrawal." })
  content: string = "";

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  readAt: string | null = null;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
  })
  createdAt: string = "";
}

export class NotificationListResponseDto {
  @ApiProperty({ type: [NotificationResponseDto] })
  notifications: NotificationResponseDto[] = [];
}
