import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../client/components/ui/button";
import { Input } from "../../../client/components/ui/input";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft />
        Previous
      </Button>
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <span>Page</span>
        <PageNumberInput
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
        <span>of {totalPages}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ChevronRight />
      </Button>
    </nav>
  );
}

function PageNumberInput({ page, totalPages, onPageChange }: PaginationProps) {
  // Holds the raw text while the user is typing. The page only changes once
  // the text is committed, so typing "25" doesn't load page 2 on the way.
  const [draft, setDraft] = useState<string | null>(null);
  const isDraftInvalid =
    draft !== null && parsePage(draft, totalPages) === undefined;

  const commitDraft = () => {
    if (draft === null) {
      return;
    }

    const requestedPage = parsePage(draft, totalPages);
    if (requestedPage !== undefined && requestedPage !== page) {
      onPageChange(requestedPage);
    }
    setDraft(null);
  };

  return (
    <Input
      type="number"
      aria-label="Page number"
      aria-invalid={isDraftInvalid}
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
      // The stepper arrows are hidden, because the Previous and Next buttons
      // already step through the pages.
      className="text-foreground aria-invalid:border-destructive aria-invalid:text-destructive h-8 w-16 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  );
}

function parsePage(text: string, totalPages: number): number | undefined {
  const page = Number(text);
  const isValidPage = Number.isInteger(page) && page >= 1 && page <= totalPages;
  return isValidPage ? page : undefined;
}
