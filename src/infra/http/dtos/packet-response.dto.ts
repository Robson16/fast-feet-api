import { ApiProperty } from "@nestjs/swagger";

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

export class PacketDetailsDto extends PacketResponseDto {
  @ApiProperty({ example: "c3ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  recipientId: string = "";

  @ApiProperty({ example: "Jane Doe" })
  recipient: string = "";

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
  @ApiProperty({ type: [PacketResponseDto] })
  packets: PacketResponseDto[] = [];

  @ApiProperty({ example: 1 })
  page: number = 1;

  @ApiProperty({ example: 20 })
  perPage: number = 20;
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
