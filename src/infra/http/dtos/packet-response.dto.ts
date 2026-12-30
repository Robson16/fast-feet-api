import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class PacketDeliveryPhotoMetadataDto {
  @ApiProperty({ example: "image/jpeg" })
  mimeType: string = "";

  @ApiProperty({
    example: 245760,
    description: "File size in bytes.",
  })
  size: number = 0;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
  })
  uploadedAt: string = "";
}

export class PacketResponseDto {
  @ApiProperty({ example: "f4ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  id: string = "";

  @ApiProperty({ example: "a1ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  destinationId: string = "";

  @ApiProperty({
    type: String,
    example: "b2ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90",
    nullable: true,
  })
  delivererId: string | null = null;

  @ApiProperty({
    example: "AWAITING_WITHDRAWAL",
    enum: ["AWAITING_WITHDRAWAL", "WITHDRAWN", "DELIVERED", "RETURNED"],
  })
  status: string = "";

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  withdrawnAt: string | null = null;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  deliveredAt: string | null = null;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  returnedAt: string | null = null;

  @ApiProperty({
    type: String,
    example: "Recipient absent after two attempts.",
    nullable: true,
  })
  returnReason: string | null = null;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
  })
  createdAt: string = "";

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  updatedAt: string | null = null;
}

export class PacketListItemDto extends PacketResponseDto {
  @ApiProperty({ example: "Jane Doe" })
  recipient: string = "";

  @ApiProperty({ example: "Home" })
  destinationTitle: string = "";

  @ApiProperty({ example: "Example Neighborhood" })
  addressNeighborhood: string = "";

  @ApiProperty({ example: "Example City" })
  addressCity: string = "";

  @ApiProperty({ example: "XX" })
  addressState: string = "";

  @ApiProperty({
    type: String,
    example: "John Deliverer",
    nullable: true,
  })
  delivererName: string | null = null;

  @ApiPropertyOptional({
    type: Number,
    example: 850,
    description:
      "Distance in meters from the searched coordinates (returned on nearby queries).",
  })
  distanceMeters?: number;
}

export class PacketDetailsDto extends PacketResponseDto {
  @ApiProperty({ example: "c3ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  recipientId: string = "";

  @ApiProperty({ example: "Jane Doe" })
  recipient: string = "";

  @ApiProperty({
    type: String,
    example: "John Deliverer",
    nullable: true,
  })
  delivererName: string | null = null;

  @ApiProperty({ example: "Home" })
  destinationTitle: string = "";

  @ApiProperty({ example: "Main Street" })
  addressStreet: string = "";

  @ApiProperty({ example: "123" })
  addressNumber: string = "";

  @ApiProperty({ example: "Apartment 4B" })
  addressComplement: string = "";

  @ApiProperty({ example: "00000-000" })
  addressZipCode: string = "";

  @ApiProperty({ example: "Example Neighborhood" })
  addressNeighborhood: string = "";

  @ApiProperty({ example: "Example City" })
  addressCity: string = "";

  @ApiProperty({ example: "XX" })
  addressState: string = "";

  @ApiProperty({ type: String, example: "Brazil", nullable: true })
  addressCountry: string | null = null;

  @ApiProperty({ example: -23.1857 })
  latitude: number = 0;

  @ApiProperty({ example: -46.8978 })
  longitude: number = 0;

  @ApiProperty({
    type: () => PacketDeliveryPhotoMetadataDto,
    nullable: true,
  })
  deliveryPhoto: PacketDeliveryPhotoMetadataDto | null = null;
}

export class PacketEnvelopeResponseDto {
  @ApiProperty({ type: PacketResponseDto })
  packet: PacketResponseDto = new PacketResponseDto();
}

export class PacketDetailsResponseDto {
  @ApiProperty({ type: PacketDetailsDto })
  packet: PacketDetailsDto = new PacketDetailsDto();
}

export class PacketListResponseDto {
  @ApiProperty({ type: [PacketListItemDto] })
  packets: PacketListItemDto[] = [];

  @ApiProperty({ example: 1 })
  page: number = 1;

  @ApiProperty({ example: 20 })
  perPage: number = 20;

  @ApiProperty({ example: 42 })
  total: number = 0;

  @ApiProperty({ example: 3 })
  totalPages: number = 0;
}

export class PacketSummaryResponseDto {
  @ApiProperty({ example: 12 })
  awaitingWithdrawal: number = 0;

  @ApiProperty({ example: 8 })
  withdrawn: number = 0;

  @ApiProperty({ example: 20 })
  delivered: number = 0;

  @ApiProperty({ example: 2 })
  returned: number = 0;

  @ApiProperty({ example: 42 })
  total: number = 0;
}

export class DeliveryPhotoResponseDto {
  @ApiProperty({
    type: String,
    format: "uri",
    example: "https://storage.example.com/delivery-photo?signature=...",
  })
  url: string = "";

  @ApiProperty({ example: 300 })
  expiresIn: number = 300;
}
