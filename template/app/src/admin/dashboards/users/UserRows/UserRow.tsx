import { type getPaginatedUsers } from "wasp/client/operations";
import { Switch } from "../../../../client/components/ui/switch";
import { cn } from "../../../../client/utils";
import { DropdownEditDelete } from "./DropdownEditDelete";
import { SubscriptionStatusLabel } from "./SubscriptionStatusLabel";

export type UserRowData = Awaited<
  ReturnType<typeof getPaginatedUsers>
>["users"][number];

interface UserRowProps {
  user: UserRowData;
  isCurrentUser: boolean;
  onIsAdminChange: (isAdmin: boolean) => void;
}

export function UserRow({
  user,
  isCurrentUser,
  onIsAdminChange,
}: UserRowProps) {
  return (
    <div className={cn(userRowColumnsClassName, "hover:bg-muted/40 py-3")}>
      <div className="min-w-0">
        <p className="text-foreground truncate text-sm font-medium">
          {user.email}
        </p>
        <p className="text-muted-foreground truncate text-sm">
          {user.username}
        </p>
      </div>
      <SubscriptionStatusLabel status={user.subscriptionStatus} />
      <p className="text-muted-foreground truncate text-sm">
        {user.paymentProcessorUserId}
      </p>
      <Switch
        aria-label={
          user.email ? `Admin rights for ${user.email}` : "Admin rights"
        }
        checked={user.isAdmin}
        disabled={isCurrentUser}
        onCheckedChange={onIsAdminChange}
      />
      <DropdownEditDelete />
    </div>
  );
}

export const userRowColumnsClassName =
  "grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)_minmax(0,3fr)_5rem_2rem] items-center gap-4 px-4 md:px-6";
