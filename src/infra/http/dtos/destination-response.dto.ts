import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class DestinationResponseDto {
  @ApiProperty({ example: "f4ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  id: string = "";

  @ApiProperty({ example: "a1ce0bf8-91a6-44c8-b5b4-eadcfe0e2c90" })
  recipientId: string = "";

  @ApiProperty({ example: "Home" })
  title: string = "";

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

  @ApiProperty({ example: "Example Country" })
  addressCountry: string = "";

  @ApiProperty({ example: -23.1857 })
  latitude: number = 0;

  @ApiProperty({ example: -46.8978 })
  longitude: number = 0;

  @ApiProperty({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
  })
  createdAt: string = "";

  @ApiPropertyOptional({
    type: String,
    format: "date-time",
    example: "2024-01-01T12:00:00.000Z",
    nullable: true,
  })
  updatedAt?: string | null;
}

export class DestinationDetailsResponseDto {
  @ApiProperty({ type: DestinationResponseDto })
  destination: DestinationResponseDto = new DestinationResponseDto();
}

export class DestinationListResponseDto {
  @ApiProperty({ type: [DestinationResponseDto] })
  destinations: DestinationResponseDto[] = [];

  @ApiProperty({ example: 1 })
  page: number = 1;

  @ApiProperty({ example: 20 })
  perPage: number = 20;
}
