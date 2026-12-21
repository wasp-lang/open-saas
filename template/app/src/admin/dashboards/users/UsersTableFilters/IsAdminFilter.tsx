import { Label } from "../../../../client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../client/components/ui/select";

interface IsAdminFilterProps {
  isAdmin: boolean | undefined;
  onIsAdminChange: (isAdmin: boolean | undefined) => void;
}

export function IsAdminFilter({
  isAdmin,
  onIsAdminChange,
}: IsAdminFilterProps) {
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
