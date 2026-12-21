import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../client/components/ui/button";
import { Input } from "../../../client/components/ui/input";
import { cn } from "../../../client/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  disabled = false,
  onPageChange,
}: PaginationProps) {
  const [pageDraft, setPageDraft] = useState<string | null>(null);
  const isDraftInvalid =
    pageDraft !== null && pageDraft !== "" && !isPage(pageDraft);

  const applyPageDraft = () => {
    if (pageDraft === null) {
      return;
    }

    setPageDraft(null);
    if (isPage(pageDraft)) {
      const requestedPage = Math.min(Number(pageDraft), totalPages);
      if (requestedPage !== page) {
        onPageChange(requestedPage);
      }
    }
  };

  const stepTo = (nextPage: number) => {
    setPageDraft(null);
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
          value={pageDraft ?? page}
          onChange={(e) => setPageDraft(e.currentTarget.value)}
          onBlur={applyPageDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              applyPageDraft();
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
