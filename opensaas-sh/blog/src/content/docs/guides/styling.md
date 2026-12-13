---
title: Styling & Theming
description: "How styling works in Open SaaS: Tailwind CSS v4 setup, the cn() utility, dark mode, design tokens, and fonts."
banner:
  content: |
    Have an Open SaaS app in production? <a href="https://e44cy1h4s0q.typeform.com/to/EPJCwsMi">We'll send you some swag! 👕</a>
---

Open SaaS uses [Tailwind CSS v4](https://tailwindcss.com/) for styling, together with [shadcn/ui](https://ui.shadcn.com/)-style components. This guide explains how the pieces fit together, so you know where to change colors, fonts, and other design tokens.

## Tailwind CSS Setup

Tailwind v4 is integrated through its Vite plugin. You can see this in `vite.config.ts` in the root of your app:

```ts title="vite.config.ts"
import tailwindcss from "@tailwindcss/vite";
// ...
export default defineConfig({
  plugins: [wasp(), tailwindcss()],
});
```

Unlike Tailwind v3, there is no `tailwind.config.js` file. Tailwind v4 uses a **CSS-first configuration**: everything lives in `src/client/Main.css`, which is imported once in `src/client/App.tsx`. The top of that file loads Tailwind and its plugins:

```css title="src/client/Main.css"
@import "tailwindcss";

@plugin "@tailwindcss/forms";
@plugin "@tailwindcss/typography";
@plugin "tailwindcss-animate";
```

- `@tailwindcss/forms` gives form elements a sensible default styling.
- `@tailwindcss/typography` provides the `prose` classes for styling rendered Markdown/HTML content.
- `tailwindcss-animate` adds animation utilities used by the UI components.

## Design Tokens and Theme Colors

Colors and other design tokens are defined as CSS variables in `src/client/Main.css`, following the shadcn/ui convention. The light theme values live under `:root`, and the dark theme values under `.dark`:

```css title="src/client/Main.css"
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 3.9%;
    --primary: 210 100% 13%;
    --primary-foreground: 0 0% 98%;
    /* ... */
    --radius: 0.5rem;
  }

  .dark {
    --background: 210 50% 5%;
    --foreground: 0 0% 98%;
    --primary: 31 57% 93%;
    --primary-foreground: 0 0% 9%;
    /* ... */
  }
}
```

The values are HSL channel triplets (without the `hsl()` wrapper). An `@theme inline` block then maps these variables to Tailwind color utilities, e.g. `--color-primary: hsl(var(--primary))` is what makes classes like `bg-primary` and `text-primary-foreground` work. The same block defines the custom breakpoints (e.g. `xsm`, `3xl`), title text sizes (e.g. `text-title-lg`), shadows, and animations used across the template.

:::tip
To rebrand your app, you usually only need to edit the CSS variables under `:root` and `.dark` in `src/client/Main.css`. Because components use semantic utilities like `bg-background`, `text-foreground`, and `bg-primary` instead of hard-coded colors, changing the variables updates the whole app, in both light and dark mode.
:::

## Dark Mode

Dark mode is **class-based**, not based on the operating system preference. `Main.css` redefines Tailwind's `dark:` variant so it applies whenever an ancestor has the `dark` class:

```css title="src/client/Main.css"
@custom-variant dark (&:where(.dark, .dark *));
```

The `dark` class is toggled on the `<body>` element by the `useColorMode` hook in `src/client/hooks/useColorMode.ts`. The user's choice is persisted in `localStorage` under the `color-theme` key, and defaults to `"light"`:

```ts title="src/client/hooks/useColorMode.ts"
export function useColorMode() {
  const [colorMode, setColorMode] = useLocalStorage("color-theme", "light");

  useEffect(() => {
    const className = "dark";
    const bodyClass = window.document.body.classList;

    if (colorMode === "dark") {
      bodyClass.add(className);
    } else {
      bodyClass.remove(className);
    }
  }, [colorMode]);

  return [colorMode, setColorMode];
}
```

The toggle UI is the `DarkModeSwitcher` component in `src/client/components/DarkModeSwitcher.tsx`, which is rendered in the navigation bar.

Because theme colors come from CSS variables, most components do not need explicit `dark:` classes at all — they automatically pick up the `.dark` variable values. You only need `dark:` utilities for one-off overrides that cannot be expressed through the tokens.

## The `cn()` Utility

Components combine conditional class names with the `cn()` helper from `src/client/utils.ts`:

```ts title="src/client/utils.ts"
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

It combines two libraries:

- [`clsx`](https://github.com/lukeed/clsx) builds a class string from strings, arrays, and objects, which makes conditional classes easy: `cn("base", { "opacity-100": isActive })`.
- [`tailwind-merge`](https://github.com/dcastil/tailwind-merge) resolves conflicts between Tailwind classes that target the same CSS property, keeping the last one. For example, `cn("px-2", "px-4")` returns `"px-4"` instead of leaving both classes to fight it out in the cascade.

This is especially useful in the UI components under `src/client/components/ui/`, where a component's default classes are merged with a `className` prop passed by the caller, so callers can reliably override the defaults:

```tsx
className={cn(buttonVariants({ variant, size, className }))}
```

## Fonts

Open SaaS does not bundle a custom web font. Text uses Tailwind's default sans-serif font stack (the system fonts of the visitor's device), which keeps the initial page load fast and avoids layout shift.

If you want to use a custom font, load it and point Tailwind's `--font-sans` theme variable at it. For example, to use Inter from Google Fonts, add the font stylesheet to the `head` config in `src/client/head.wasp.ts`:

```ts title="src/client/head.wasp.ts"
export const head: App["head"] = [
  // ...
  "<link rel='preconnect' href='https://fonts.googleapis.com' />",
  "<link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' rel='stylesheet' />",
];
```

Then set the font in the `@theme` block in `src/client/Main.css`:

```css title="src/client/Main.css"
@theme inline {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  /* ... existing theme tokens ... */
}
```

This makes Inter the default font everywhere, since Tailwind's preflight applies `--font-sans` to the page. You can define additional font variables (e.g. `--font-display`) the same way and use them via the corresponding utilities (e.g. `font-display`).

## Adding Custom Utilities

For reusable custom styles, `Main.css` already defines a few utilities with Tailwind v4's `@utility` directive, such as `no-scrollbar` and the `text-gradient-primary` text gradient. Follow the same pattern when adding your own:

```css title="src/client/Main.css"
@utility no-scrollbar {
  /* Chrome, Safari and Opera */
  &::-webkit-scrollbar {
    display: none;
  }
  -ms-overflow-style: none; /* IE and Edge */
  scrollbar-width: none; /* Firefox */
}
```

Utilities defined this way can be used like any built-in Tailwind class, including with variants such as `hover:` or `dark:`.
