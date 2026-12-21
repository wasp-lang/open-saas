import { ChevronDown, Search, X } from "lucide-react";
import { Button } from "../../../client/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../../client/components/ui/dropdown-menu";
import { Input } from "../../../client/components/ui/input";
import { Label } from "../../../client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../client/components/ui/select";
import {
  getSubscriptionStatusName,
  type UserSubscriptionStatus,
  userSubscriptionStatuses,
} from "./SubscriptionStatusLabel";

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
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
        <Input
          type="search"
          aria-label="Filter by email"
          placeholder="Filter by email"
          value={filters.email}
          onChange={(e) =>
            onFiltersChange({ ...filters, email: e.currentTarget.value })
          }
          className="bg-background w-64 pl-9"
        />
      </div>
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

interface SubscriptionStatusFilterProps {
  selectedStatuses: UserSubscriptionStatus[];
  onSelectedStatusesChange: (statuses: UserSubscriptionStatus[]) => void;
}

function SubscriptionStatusFilter({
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

interface IsAdminFilterProps {
  isAdmin: boolean | undefined;
  onIsAdminChange: (isAdmin: boolean | undefined) => void;
}

function IsAdminFilter({ isAdmin, onIsAdminChange }: IsAdminFilterProps) {
  return (
    <Select
      value={isAdmin === undefined ? "everyone" : String(isAdmin)}
      onValueChange={(value) =>
        onIsAdminChange(value === "everyone" ? undefined : value === "true")
      }
    >
      <Label htmlFor="users-role-filter" className="sr-only">
        Filter by role
      </Label>
      <SelectTrigger id="users-role-filter" className="bg-background w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="everyone">Everyone</SelectItem>
        <SelectItem value="true">Admins</SelectItem>
        <SelectItem value="false">Not admins</SelectItem>
      </SelectContent>
    </Select>
  );
}

function hasActiveUsersFilters(filters: UsersFilters): boolean {
  return (
    filters.email.trim() !== "" ||
    filters.isAdmin !== undefined ||
    filters.subscriptionStatuses.length > 0
  );
}
