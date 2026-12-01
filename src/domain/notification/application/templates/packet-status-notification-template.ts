export type PacketNotificationStatus =
  "AWAITING_WITHDRAWAL" | "WITHDRAWN" | "DELIVERED" | "RETURNED";

export interface NotificationTemplate {
  title: string;
  content: string;
}

export function buildPacketStatusNotificationTemplate(
  status: PacketNotificationStatus,
  packetId: string,
): NotificationTemplate {
  switch (status) {
    case "AWAITING_WITHDRAWAL":
      return {
        title: "Packet awaiting pickup",
        content: `Your packet ${packetId} is available and awaiting pickup by a courier.`,
      };
    case "WITHDRAWN":
      return {
        title: "Packet picked up for delivery",
        content: `Your packet ${packetId} has been picked up by the courier and is on its way.`,
      };
    case "DELIVERED":
      return {
        title: "Packet delivered",
        content: `Your packet ${packetId} has been delivered to its destination.`,
      };
    case "RETURNED":
      return {
        title: "Packet returned",
        content: `Your packet ${packetId} has been marked as returned.`,
      };
  }
}
