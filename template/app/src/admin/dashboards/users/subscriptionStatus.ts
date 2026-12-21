import { SubscriptionStatus } from "../../../payment/plans";

/** `null` are users who have never subscribed. */
export type UserSubscriptionStatus = SubscriptionStatus | null;

export const userSubscriptionStatuses: UserSubscriptionStatus[] = [
  ...Object.values(SubscriptionStatus),
  null,
];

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
