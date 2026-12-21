import { cn } from "../../../client/utils";
import { SubscriptionStatus } from "../../../payment/plans";

/** `null` are users who have never subscribed. */
export type UserSubscriptionStatus = SubscriptionStatus | null;

export const userSubscriptionStatuses: UserSubscriptionStatus[] = [
  ...Object.values(SubscriptionStatus),
  null,
];

export function SubscriptionStatusLabel({ status }: { status: string | null }) {
  const subscriptionStatus = toUserSubscriptionStatus(status);

  if (subscriptionStatus === null) {
    return (
      <span className="text-muted-foreground text-sm">
        {getSubscriptionStatusName(null)}
      </span>
    );
  }

  return (
    <span className="text-foreground flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={cn(
          "size-2 rounded-full",
          statusDotClassNames[subscriptionStatus],
        )}
      />
      {getSubscriptionStatusName(subscriptionStatus)}
    </span>
  );
}

export function getSubscriptionStatusName(status: UserSubscriptionStatus) {
  return status === null ? "Never subscribed" : statusNames[status];
}

const statusNames: Record<SubscriptionStatus, string> = {
  [SubscriptionStatus.Active]: "Active",
  [SubscriptionStatus.Trialing]: "Trialing",
  [SubscriptionStatus.PastDue]: "Past due",
  [SubscriptionStatus.Paused]: "Paused",
  [SubscriptionStatus.Canceled]: "Canceled",
};

const statusDotClassNames: Record<SubscriptionStatus, string> = {
  [SubscriptionStatus.Active]: "bg-success",
  [SubscriptionStatus.Trialing]: "border-success border-2",
  [SubscriptionStatus.PastDue]: "bg-warning",
  [SubscriptionStatus.Paused]: "bg-muted-foreground/50",
  [SubscriptionStatus.Canceled]: "bg-destructive",
};

function toUserSubscriptionStatus(
  status: string | null,
): UserSubscriptionStatus {
  const knownStatus = Object.values(SubscriptionStatus).find(
    (subscriptionStatus) => subscriptionStatus === status,
  );
  return knownStatus ?? null;
}
