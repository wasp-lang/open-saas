import { ChevronDown } from "lucide-react";
import { Button } from "../../../../client/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../../../client/components/ui/dropdown-menu";
import {
  getSubscriptionStatusName,
  type UserSubscriptionStatus,
  userSubscriptionStatuses,
} from "../subscriptionStatus";

interface SubscriptionStatusFilterProps {
  selectedStatuses: UserSubscriptionStatus[];
  onSelectedStatusesChange: (statuses: UserSubscriptionStatus[]) => void;
}

export function SubscriptionStatusFilter({
  selectedStatuses,
  onSelectedStatusesChange,
}: SubscriptionStatusFilterProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-56 justify-between font-normal">
          <span>
            <span className="sr-only">Subscription filter: </span>
            {describeSelectedStatuses(selectedStatuses)}
          </span>
          <ChevronDown className="opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {userSubscriptionStatuses.map((status) => (
          <DropdownMenuCheckboxItem
            key={status ?? "never-subscribed"}
            checked={selectedStatuses.includes(status)}
            onCheckedChange={() =>
              onSelectedStatusesChange(toggleStatus(selectedStatuses, status))
            }
            // Keeps the menu open so that several statuses can be picked.
            onSelect={(e) => e.preventDefault()}
          >
            {getSubscriptionStatusName(status)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function describeSelectedStatuses(statuses: UserSubscriptionStatus[]): string {
  switch (statuses.length) {
    case 0:
      return "Any subscription";
    case 1:
      return getSubscriptionStatusName(statuses[0]);
    default:
      return `${statuses.length} subscription statuses`;
  }
}

function toggleStatus(
  statuses: UserSubscriptionStatus[],
  status: UserSubscriptionStatus,
): UserSubscriptionStatus[] {
  return statuses.includes(status)
    ? statuses.filter((s) => s !== status)
    : [...statuses, status];
}
