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
  // Holds the raw text while the user is typing, so that the field can be
  // empty or out of range for a moment without changing the page. It is tied
  // to the page it was typed on, so it gives way once the page changes from
  // the outside.
  const [draft, setDraft] = useState<{ text: string; page: number } | null>(
    null,
  );
  const draftText = draft?.page === page ? draft.text : undefined;
  const isDraftInvalid =
    draftText !== undefined && parsePage(draftText, totalPages) === undefined;

  return (
    <Input
      type="number"
      aria-label="Page number"
      aria-invalid={isDraftInvalid}
      min={1}
      max={totalPages}
      value={draftText ?? page}
      onChange={(e) => {
        const text = e.currentTarget.value;
        const requestedPage = parsePage(text, totalPages);

        setDraft({ text, page: requestedPage ?? page });
        if (requestedPage !== undefined) {
          onPageChange(requestedPage);
        }
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          setDraft(null);
        }
      }}
      className="text-foreground aria-invalid:border-destructive aria-invalid:text-destructive h-8 w-16 text-center"
    />
  );
}

function parsePage(text: string, totalPages: number): number | undefined {
  const page = Number(text);
  const isValidPage = Number.isInteger(page) && page >= 1 && page <= totalPages;
  return isValidPage ? page : undefined;
}
