import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../client/components/ui/button";
import { Input } from "../../../client/components/ui/input";
import { cn } from "../../../client/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** Shows the pagination without letting it change the page. */
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  disabled = false,
  onPageChange,
}: PaginationProps) {
  // Holds the raw text while the user is typing in the page field. The page
  // only changes once the text is committed, so typing "25" doesn't load
  // page 2 on the way.
  const [draft, setDraft] = useState<string | null>(null);
  const isDraftInvalid = draft !== null && draft !== "" && !isPage(draft);

  const commitDraft = () => {
    if (draft === null) {
      return;
    }

    setDraft(null);
    if (isPage(draft)) {
      // A page past the last one goes to the last one.
      const requestedPage = Math.min(Number(draft), totalPages);
      if (requestedPage !== page) {
        onPageChange(requestedPage);
      }
    }
  };

  const stepTo = (nextPage: number) => {
    setDraft(null);
    onPageChange(nextPage);
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center gap-3", disabled && "opacity-60")}
    >
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || page <= 1}
        onMouseDown={keepFocusWhereItIs}
        onClick={() => stepTo(page - 1)}
      >
        <ChevronLeft />
        Previous
      </Button>
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <span>Page</span>
        <Input
          type="number"
          aria-label="Page number"
          aria-invalid={isDraftInvalid}
          disabled={disabled}
          min={1}
          max={totalPages}
          value={draft ?? page}
          onChange={(e) => setDraft(e.currentTarget.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              commitDraft();
            }
          }}
          // The stepper arrows are hidden, because the Previous and Next
          // buttons already step through the pages.
          className="text-foreground aria-invalid:border-destructive aria-invalid:text-destructive h-8 w-16 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span>of {totalPages}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || page >= totalPages}
        onMouseDown={keepFocusWhereItIs}
        onClick={() => stepTo(page + 1)}
      >
        Next
        <ChevronRight />
      </Button>
    </nav>
  );
}

/**
 * Stops a click on a button from blurring the page field first. The blur
 * would commit the typed page, and the click would then step from that page
 * instead of the one on screen.
 */
function keepFocusWhereItIs(event: React.MouseEvent) {
  event.preventDefault();
}

function isPage(text: string): boolean {
  const page = Number(text);
  return Number.isInteger(page) && page >= 1;
}
