import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import { processWebhookEventOnce as processOnce } from "./src/payment/processedWebhookEvent.ts";
import { recordUserPayment as payment } from "./src/payment/user.ts";

// Run with Node 24+ against a disposable, schema-initialized PostgreSQL database.
if (!process.env.REPLAY_DATABASE_URL)
  throw Error("Set REPLAY_DATABASE_URL for the test database");
const child = process.argv[2];
const id = child || randomUUID();
const db = new PrismaClient({ datasourceUrl: process.env.REPLAY_DATABASE_URL });
const deliver = (suffix = "", fail = false) =>
  processOnce(
    { paymentProcessorEventId: id + suffix, eventType: "invoice.paid" },
    db,
    async (user) => {
      if (child) process.exit(77);
      await payment(
        {
          paymentProcessorUserId: id,
          datePaid: new Date(),
          numOfCreditsPurchased: 10,
        },
        user,
      );
      if (fail) throw Error("forced rollback");
    },
  );
const credits = async () =>
  (await db.user.findUniqueOrThrow({ where: { id } })).credits;
try {
  if (child) await deliver();
  else {
    await db.user.create({
      data: { id, paymentProcessorUserId: id, credits: 0 },
    });
    await db.$disconnect();
    const result = spawnSync(process.execPath, [process.argv[1], id], {
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(result.status, 77, result.stderr);
    await deliver();
    await deliver();
    console.log("credits after exit and two retries", await credits());
    assert.equal(await credits(), 10);
    await assert.rejects(deliver("-second", true), /forced rollback/);
    assert.equal(await credits(), 10);
    await Promise.all(Array.from({ length: 12 }, () => deliver("-second")));
    assert.equal(await credits(), 20);
    console.log("Rollback and 12 concurrent deliveries passed");
  }
} finally {
  try {
    if (!child) {
      await db.processedWebhookEvent.deleteMany({
        where: { paymentProcessorEventId: { in: [id, id + "-second"] } },
      });
      await db.user.deleteMany({ where: { id } });
    }
  } finally {
    await db.$disconnect();
  }
}
