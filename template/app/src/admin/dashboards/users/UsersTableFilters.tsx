import { X } from "lucide-react";
import { Button } from "../../../client/components/ui/button";
import { Checkbox } from "../../../client/components/ui/checkbox";
import { Input } from "../../../client/components/ui/input";
import { Label } from "../../../client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../client/components/ui/select";
import { SubscriptionStatus } from "../../../payment/plans";

export interface UsersFilters {
  email: string;
  isAdmin: boolean | undefined;
  subscriptionStatuses: SubscriptionStatusFilter[];
}

/** `null` are users who have never subscribed. */
type SubscriptionStatusFilter = SubscriptionStatus | null;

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
  const setSubscriptionStatuses = (
    subscriptionStatuses: SubscriptionStatusFilter[],
  ) => onFiltersChange({ ...filters, subscriptionStatuses });

  return (
    <div className="relative flex items-center gap-3">
      <Label htmlFor="email-filter" className="text-muted-foreground text-sm">
        email:
      </Label>
      <Input
        type="text"
        id="email-filter"
        placeholder="dude@example.com"
        value={filters.email}
        onChange={(e) =>
          onFiltersChange({ ...filters, email: e.currentTarget.value })
        }
      />
      <Label
        htmlFor="status-filter"
        className="text-muted-foreground ml-2 text-sm"
      >
        status:
      </Label>
      <SubscriptionStatusSelect
        selectedStatuses={filters.subscriptionStatuses}
        onSelectedStatusesChange={setSubscriptionStatuses}
      />
      <div className="flex items-center gap-2">
        <Label
          htmlFor="admin-filter"
          className="text-muted-foreground ml-2 text-sm"
        >
          isAdmin:
        </Label>
        <IsAdminSelect
          isAdmin={filters.isAdmin}
          onIsAdminChange={(isAdmin) =>
            onFiltersChange({ ...filters, isAdmin })
          }
        />
      </div>
    </div>
  );
}

interface ActiveSubscriptionStatusFiltersProps {
  selectedStatuses: SubscriptionStatusFilter[];
  onSelectedStatusesChange: (statuses: SubscriptionStatusFilter[]) => void;
}

export function ActiveSubscriptionStatusFilters({
  selectedStatuses,
  onSelectedStatusesChange,
}: ActiveSubscriptionStatusFiltersProps) {
  if (selectedStatuses.length === 0) {
    return null;
  }

  return (
    <div className="border-border flex items-center gap-2 px-2 pt-2">
      <span className="text-muted-foreground text-sm font-medium">
        Active Filters:
      </span>
      <div className="flex flex-wrap gap-2">
        {selectedStatuses.map((status) => (
          <Button
            key={status ?? "null"}
            variant="outline"
            size="sm"
            onClick={() =>
              onSelectedStatusesChange(toggleStatus(selectedStatuses, status))
            }
          >
            <X className="mr-1 h-3 w-3" />
            {status ?? "Has Not Subscribed"}
          </Button>
        ))}
      </div>
    </div>
  );
}

function SubscriptionStatusSelect({
  selectedStatuses,
  onSelectedStatusesChange,
}: ActiveSubscriptionStatusFiltersProps) {
  const statusOptions: { id: string; status: SubscriptionStatusFilter }[] = [
    { id: "has-not-subscribed", status: null },
    ...Object.values(SubscriptionStatus).map((status) => ({
      id: status,
      status,
    })),
  ];

  return (
    <div className="relative">
      <Select>
        <SelectTrigger id="status-filter" className="w-full min-w-[200px]">
          <SelectValue placeholder="Select Status Filter" />
        </SelectTrigger>
        <SelectContent className="w-[300px]">
          <div className="p-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">Subscription Status</span>
              {selectedStatuses.length > 0 && (
                <button
                  onClick={() => onSelectedStatusesChange([])}
                  className="text-muted-foreground hover:text-foreground text-xs"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="space-y-2">
              <StatusCheckbox
                id="all-statuses"
                label="All Statuses"
                checked={selectedStatuses.length === 0}
                onToggle={() => onSelectedStatusesChange([])}
              />
              {statusOptions.map(({ id, status }) => (
                <StatusCheckbox
                  key={id}
                  id={id}
                  label={status ?? "Has Not Subscribed"}
                  checked={selectedStatuses.includes(status)}
                  onToggle={() =>
                    onSelectedStatusesChange(
                      toggleStatus(selectedStatuses, status),
                    )
                  }
                />
              ))}
            </div>
          </div>
        </SelectContent>
      </Select>
    </div>
  );
}

interface StatusCheckboxProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function StatusCheckbox({ id, label, checked, onToggle }: StatusCheckboxProps) {
  return (
    <div className="flex items-center space-x-2">
      <Checkbox id={id} checked={checked} onCheckedChange={onToggle} />
      <Label
        htmlFor={id}
        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </Label>
    </div>
  );
}

interface IsAdminSelectProps {
  isAdmin: boolean | undefined;
  onIsAdminChange: (isAdmin: boolean | undefined) => void;
}

function IsAdminSelect({ isAdmin, onIsAdminChange }: IsAdminSelectProps) {
  return (
    <Select
      value={isAdmin === undefined ? "both" : String(isAdmin)}
      onValueChange={(value) =>
        onIsAdminChange(value === "both" ? undefined : value === "true")
      }
    >
      <SelectTrigger id="admin-filter" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="both">both</SelectItem>
        <SelectItem value="true">true</SelectItem>
        <SelectItem value="false">false</SelectItem>
      </SelectContent>
    </Select>
  );
}

function toggleStatus(
  statuses: SubscriptionStatusFilter[],
  status: SubscriptionStatusFilter,
): SubscriptionStatusFilter[] {
  return statuses.includes(status)
    ? statuses.filter((s) => s !== status)
    : [...statuses, status];
}
