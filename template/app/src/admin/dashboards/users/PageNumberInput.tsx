import { useState } from "react";
import { Input } from "../../../client/components/ui/input";

interface PageNumberInputProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function PageNumberInput({
  page,
  totalPages,
  onPageChange,
}: PageNumberInputProps) {
  const [draft, setDraft] = useState<{ text: string; page: number } | null>(
    null,
  );
  const draftText = draft?.page === page ? draft.text : undefined;
  const isDraftInvalid =
    draftText !== undefined && parsePage(draftText, totalPages) === undefined;

  return (
    <div className="flex max-w-60 flex-row items-center">
      <span className="text-md text-foreground mr-2">page</span>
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
        className="aria-invalid:border-destructive w-20"
      />
      <span className="text-md text-foreground"> /{totalPages} </span>
    </div>
  );
}

function parsePage(text: string, totalPages: number): number | undefined {
  const page = Number(text);
  const isValidPage = Number.isInteger(page) && page >= 1 && page <= totalPages;
  return isValidPage ? page : undefined;
}
