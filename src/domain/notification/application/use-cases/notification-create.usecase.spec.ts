import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";

import { NotificationCreateUseCase } from "./notification-create.usecase";

let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let sut: NotificationCreateUseCase;

describe("Create Notification", () => {
  beforeEach(() => {
    inMemoryNotificationsRepository = new InMemoryNotificationsRepository();
    sut = new NotificationCreateUseCase(inMemoryNotificationsRepository);
  });

  it("should be able to Create a notification for a packet status transition", async () => {
    const result = await sut.execute({
      recipientId: "recipient-1",
      packetId: "packet-1",
      status: "WITHDRAWN",
      idempotencyKey: "packet:packet-1:withdrawn:req-1",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0].title).toBe(
      "Packet picked up for delivery",
    );
    expect(inMemoryNotificationsRepository.items[0].content).toContain(
      "packet-1",
    );
  });

  it("should return the existing notification without duplicating when idempotencyKey is reused", async () => {
    const first = await sut.execute({
      recipientId: "recipient-1",
      packetId: "packet-1",
      status: "DELIVERED",
      idempotencyKey: "packet:packet-1:delivered:req-1",
    });

    const second = await sut.execute({
      recipientId: "recipient-1",
      packetId: "packet-1",
      status: "DELIVERED",
      idempotencyKey: "packet:packet-1:delivered:req-1",
    });

    expect(first.isRight()).toBe(true);
    expect(second.isRight()).toBe(true);
    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(second.value?.notification.id).toEqual(first.value?.notification.id);
  });
});
