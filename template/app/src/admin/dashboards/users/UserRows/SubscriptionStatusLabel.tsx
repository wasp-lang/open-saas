import { cn } from "../../../../client/utils";
import { SubscriptionStatus } from "../../../../payment/plans";
import { getSubscriptionStatusName } from "../subscriptionStatus";

export function SubscriptionStatusLabel({ status }: { status: string | null }) {
  if (status === null) {
    return (
      <span className="text-muted-foreground text-sm">
        {getSubscriptionStatusName(null)}
      </span>
    );
  }

  if (!isSubscriptionStatus(status)) {
    return <span className="text-foreground text-sm">{status}</span>;
  }

  return (
    <span className="text-foreground flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={cn("size-2 rounded-full", statusDotClassNames[status])}
      />
      {getSubscriptionStatusName(status)}
    </span>
  );
}

const statusDotClassNames: Record<SubscriptionStatus, string> = {
  [SubscriptionStatus.Active]: "bg-success",
  [SubscriptionStatus.Trialing]: "border-success border-2",
  [SubscriptionStatus.PastDue]: "bg-warning",
  [SubscriptionStatus.Paused]: "bg-muted-foreground/50",
  [SubscriptionStatus.Canceled]: "bg-destructive",
};

function isSubscriptionStatus(status: string): status is SubscriptionStatus {
  return Object.values<string>(SubscriptionStatus).includes(status);
}
