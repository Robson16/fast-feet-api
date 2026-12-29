import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { ValueObject } from "@/core/entities/value-object";

export interface PacketDetailsProps {
  packetId: UniqueEntityID;
  recipientId: UniqueEntityID;
  delivererId?: UniqueEntityID | null;
  delivererName?: string | null;
  destinationTitle: string;
  destinationId: UniqueEntityID;
  recipient: string;
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressZipCode: string;
  addressNeighborhood: string;
  addressCity: string;
  addressState: string;
  addressCountry?: string;
  latitude: number;
  longitude: number;
  status: string;
  deliveryPhotoKey?: string;
  deliveryPhotoMimeType?: string;
  deliveryPhotoSize?: number;
  deliveryPhotoUploadedAt?: Date;
  withdrawnAt?: Date | null;
  deliveredAt?: Date | null;
  returnedAt?: Date | null;
  returnReason?: string | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

export class PacketDetails extends ValueObject<PacketDetailsProps> {
  get packetId() {
    return this.props.packetId;
  }

  get destinationId() {
    return this.props.destinationId;
  }

  get destinationTitle() {
    return this.props.destinationTitle;
  }

  get recipientId() {
    return this.props.recipientId;
  }

  get delivererId() {
    return this.props.delivererId;
  }

  get delivererName() {
    return this.props.delivererName;
  }

  get recipient() {
    return this.props.recipient;
  }

  get addressStreet() {
    return this.props.addressStreet;
  }

  get addressNumber() {
    return this.props.addressNumber;
  }

  get addressComplement() {
    return this.props.addressComplement;
  }

  get addressZipCode() {
    return this.props.addressZipCode;
  }

  get addressNeighborhood() {
    return this.props.addressNeighborhood;
  }

  get addressCity() {
    return this.props.addressCity;
  }

  get addressState() {
    return this.props.addressState;
  }

  get addressCountry() {
    return this.props.addressCountry;
  }

  get latitude() {
    return this.props.latitude;
  }

  get longitude() {
    return this.props.longitude;
  }

  get status() {
    return this.props.status;
  }

  get deliveryPhotoKey() {
    return this.props.deliveryPhotoKey;
  }

  get deliveryPhotoMimeType() {
    return this.props.deliveryPhotoMimeType;
  }

  get deliveryPhotoSize() {
    return this.props.deliveryPhotoSize;
  }

  get deliveryPhotoUploadedAt() {
    return this.props.deliveryPhotoUploadedAt;
  }

  get withdrawnAt() {
    return this.props.withdrawnAt;
  }

  get deliveredAt() {
    return this.props.deliveredAt;
  }

  get returnedAt() {
    return this.props.returnedAt;
  }

  get returnReason() {
    return this.props.returnReason;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  static create(props: PacketDetailsProps) {
    return new PacketDetails(props);
  }
}
