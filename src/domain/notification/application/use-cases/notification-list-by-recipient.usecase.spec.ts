import { notificationMaker } from "test/factories/notification/notification-maker";
import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";

import { NotificationListByRecipientUseCase } from "./notification-list-by-recipient.usecase";

let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let sut: NotificationListByRecipientUseCase;

describe("Fetch Recipient Notifications", () => {
  beforeEach(() => {
    inMemoryNotificationsRepository = new InMemoryNotificationsRepository();
    sut = new NotificationListByRecipientUseCase(
      inMemoryNotificationsRepository,
    );
  });

  it("should be able to fetch notifications for a recipient ordered by most recent", async () => {
    const recipientId = new UniqueEntityID("recipient-1");
    const otherRecipientId = new UniqueEntityID("recipient-2");

    await inMemoryNotificationsRepository.create(
      notificationMaker({
        recipientId,
        title: "Older",
        createdAt: new Date("2026-11-01T10:00:00Z"),
      }),
    );
    await inMemoryNotificationsRepository.create(
      notificationMaker({
        recipientId,
        title: "Newer",
        createdAt: new Date("2026-11-02T10:00:00Z"),
      }),
    );
    await inMemoryNotificationsRepository.create(
      notificationMaker({
        recipientId: otherRecipientId,
        title: "Other recipient",
      }),
    );

    const result = await sut.execute({
      recipientId: recipientId.toString(),
      page: 1,
    });

    expect(result.isRight()).toBe(true);
    expect(result.value?.notifications).toHaveLength(2);
    expect(result.value?.notifications[0].title).toBe("Newer");
    expect(result.value?.notifications[1].title).toBe("Older");
  });

  it("should be able to filter only unread notifications when unreadOnly is true", async () => {
    const recipientId = new UniqueEntityID("recipient-1");

    await inMemoryNotificationsRepository.create(
      notificationMaker({
        recipientId,
        title: "Unread notification",
        readAt: null,
      }),
    );
    await inMemoryNotificationsRepository.create(
      notificationMaker({
        recipientId,
        title: "Read notification",
        readAt: new Date("2026-11-02T12:00:00Z"),
      }),
    );

    const result = await sut.execute({
      recipientId: recipientId.toString(),
      page: 1,
      unreadOnly: true,
    });

    expect(result.isRight()).toBe(true);
    expect(result.value?.notifications).toHaveLength(1);
    expect(result.value?.notifications[0].title).toBe("Unread notification");
  });

  it("should be able to fetch paginated notifications", async () => {
    const recipientId = new UniqueEntityID("recipient-1");

    for (let i = 1; i <= 22; i++) {
      await inMemoryNotificationsRepository.create(
        notificationMaker({
          recipientId,
          createdAt: new Date(2026, 10, i),
        }),
      );
    }

    const result = await sut.execute({
      recipientId: recipientId.toString(),
      page: 2,
    });

    expect(result.isRight()).toBe(true);
    expect(result.value?.notifications).toHaveLength(2);
  });
});
