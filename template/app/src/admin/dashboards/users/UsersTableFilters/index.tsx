import { X } from "lucide-react";
import { Button } from "../../../../client/components/ui/button";
import { type UserSubscriptionStatus } from "../subscriptionStatus";
import { EmailFilter } from "./EmailFilter";
import { IsAdminFilter } from "./IsAdminFilter";
import { SubscriptionStatusFilter } from "./SubscriptionStatusFilter";

export interface UsersFilters {
  email: string;
  isAdmin: boolean | undefined;
  subscriptionStatuses: UserSubscriptionStatus[];
}

export const noUsersFilters: UsersFilters = {
  email: "",
  isAdmin: undefined,
  subscriptionStatuses: [],
};

interface UsersTableFiltersProps {
  filters: UsersFilters;
  onFiltersChange: (filters: UsersFilters) => void;
}

export function UsersTableFilters({
  filters,
  onFiltersChange,
}: UsersTableFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <EmailFilter
        email={filters.email}
        onEmailChange={(email) => onFiltersChange({ ...filters, email })}
      />
      <SubscriptionStatusFilter
        selectedStatuses={filters.subscriptionStatuses}
        onSelectedStatusesChange={(subscriptionStatuses) =>
          onFiltersChange({ ...filters, subscriptionStatuses })
        }
      />
      <IsAdminFilter
        isAdmin={filters.isAdmin}
        onIsAdminChange={(isAdmin) => onFiltersChange({ ...filters, isAdmin })}
      />
      {hasActiveUsersFilters(filters) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFiltersChange(noUsersFilters)}
        >
          <X />
          Clear filters
        </Button>
      )}
    </div>
  );
}

function hasActiveUsersFilters(filters: UsersFilters): boolean {
  return (
    filters.email.trim() !== "" ||
    filters.isAdmin !== undefined ||
    filters.subscriptionStatuses.length > 0
  );
}
