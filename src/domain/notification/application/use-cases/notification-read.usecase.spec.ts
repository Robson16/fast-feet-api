import { notificationMaker } from "test/factories/notification/notification-maker";
import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";

import { NotificationReadUseCase } from "./notification-read.usecase";

let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let sut: NotificationReadUseCase;

describe("Read Notification", () => {
  beforeEach(() => {
    inMemoryNotificationsRepository = new InMemoryNotificationsRepository();
    sut = new NotificationReadUseCase(inMemoryNotificationsRepository);
  });

  it("should be able to mark a notification as read", async () => {
    const notification = notificationMaker({
      recipientId: new UniqueEntityID("recipient-1"),
    });

    await inMemoryNotificationsRepository.create(notification);

    const result = await sut.execute({
      recipientId: "recipient-1",
      notificationId: notification.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryNotificationsRepository.items[0].readAt).toBeInstanceOf(
      Date,
    );
  });

  it("should keep original readAt when marking an already read notification as read", async () => {
    const originalReadAt = new Date("2026-11-10T10:00:00Z");
    const notification = notificationMaker({
      recipientId: new UniqueEntityID("recipient-1"),
      readAt: originalReadAt,
    });

    await inMemoryNotificationsRepository.create(notification);

    const saveSpy = vi.spyOn(inMemoryNotificationsRepository, "save");

    const result = await sut.execute({
      recipientId: "recipient-1",
      notificationId: notification.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryNotificationsRepository.items[0].readAt).toEqual(
      originalReadAt,
    );
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it("should not be able to read a non-existing notification", async () => {
    const result = await sut.execute({
      recipientId: "recipient-1",
      notificationId: "non-existing-id",
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("should not be able to read a notification from another recipient", async () => {
    const notification = notificationMaker({
      recipientId: new UniqueEntityID("recipient-1"),
    });

    await inMemoryNotificationsRepository.create(notification);

    const result = await sut.execute({
      recipientId: "recipient-2",
      notificationId: notification.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryNotificationsRepository.items[0].readAt).toBeNull();
  });
});
