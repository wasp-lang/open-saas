import type { Prisma } from "@prisma/client";
import { prisma } from "wasp/server";

interface WebhookEventIdentity {
  paymentProcessorEventId: string;
  eventType: string;
}

/**
 * Payment processors deliver each webhook event at least once. They retry when
 * your endpoint fails or times out, so the same event can reach your app twice.
 * Handling a "paid" event twice would grant purchased credits twice.
 *
 * Both the event record and `handleEvent` run in one transaction, so a crash or
 * error rolls back both and lets the payment processor retry. Keep external
 * network calls outside `handleEvent`.
 */
export async function processWebhookEventOnce(
  webhookEvent: WebhookEventIdentity,
  handleEvent: (tx: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // `createMany` with `skipDuplicates` compiles to `ON CONFLICT DO NOTHING`,
    // avoiding a unique-violation error that would abort the Postgres transaction.
    const { count } = await tx.processedWebhookEvent.createMany({
      data: [webhookEvent],
      skipDuplicates: true,
    });
    if (count === 0) {
      console.info(
        `Skipping already processed webhook event ${webhookEvent.paymentProcessorEventId} (${webhookEvent.eventType})`,
      );
      return;
    }

    await handleEvent(tx);
  });
}
