import type { PrismaClient } from "wasp/server";

interface WebhookEventIdentity {
  paymentProcessorEventId: string;
  eventType: string;
}

/**
 * Payment processors deliver each webhook event at least once. They retry when
 * your endpoint fails or times out, so the same event can reach your app twice.
 * Handling a "paid" event twice would grant purchased credits twice.
 *
 * Commit the event and payment together. If the process exits between
 * writes, the next delivery can still grant the purchased credits.
 * Keep external calls outside this transaction.
 */
export async function processWebhookEventOnce(
  webhookEvent: WebhookEventIdentity,
  prisma: PrismaClient,
  handleEvent: (user: PrismaClient["user"]) => Promise<void>,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.processedWebhookEvent.createMany({
      data: [webhookEvent],
      skipDuplicates: true,
    });
    if (count === 0) {
      return;
    }

    await handleEvent(tx.user);
  });
}
