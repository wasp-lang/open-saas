import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "../../../../client/components/ui/input";

interface EmailFilterProps {
  email: string;
  onEmailChange: (email: string) => void;
}

export function EmailFilter({ email, onEmailChange }: EmailFilterProps) {
  // Holds the text while the user is typing.
  // The email only changes once the typing pauses, on Enter, or blur.
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  // A timer instead of `useDebounce`,
  // which would apply the draft from an effect,
  // where `onEmailChange` can't update synchronously.
  const typingPause = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typingPause.current), []);

  const applyEmailDraft = (text: string) => {
    clearTimeout(typingPause.current);
    setEmailDraft(null);
    if (text.trim() !== email) {
      onEmailChange(text.trim());
    }
  };

  const handleEmailInput = (text: string) => {
    setEmailDraft(text);
    clearTimeout(typingPause.current);
    typingPause.current = setTimeout(
      () => applyEmailDraft(text),
      emailDebounceMs,
    );
  };

  return (
    <div className="relative">
      <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
      <Input
        type="search"
        aria-label="Filter by email"
        placeholder="Filter by email"
        value={emailDraft ?? email}
        onChange={(e) => handleEmailInput(e.currentTarget.value)}
        onBlur={() => emailDraft !== null && applyEmailDraft(emailDraft)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && emailDraft !== null) {
            applyEmailDraft(emailDraft);
          }
        }}
        className="bg-background w-64 pl-9"
      />
    </div>
  );
}

const emailDebounceMs = 300;
