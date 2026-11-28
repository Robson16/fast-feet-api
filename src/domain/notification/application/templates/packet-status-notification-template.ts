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
        title: "Pacote aguardando retirada",
        content: `Seu pacote ${packetId} está disponível e aguardando retirada pelo entregador.`,
      };
    case "WITHDRAWN":
      return {
        title: "Pacote retirado para entrega",
        content: `Seu pacote ${packetId} foi retirado pelo entregador e está a caminho.`,
      };
    case "DELIVERED":
      return {
        title: "Pacote entregue",
        content: `Seu pacote ${packetId} foi entregue no endereço de destino.`,
      };
    case "RETURNED":
      return {
        title: "Pacote devolvido",
        content: `Seu pacote ${packetId} foi marcado como devolvido.`,
      };
  }
}
