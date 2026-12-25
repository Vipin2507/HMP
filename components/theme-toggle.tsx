"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { strings } from "@/lib/strings";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-12 bg-transparent text-white hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white"
            aria-label={strings.a11y.themeMenu}
          />
        }
      >
        <SunIcon className="size-5 dark:hidden" />
        <MoonIcon className="hidden size-5 dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup
          value={theme ?? "system"}
          onValueChange={setTheme}
        >
          <DropdownMenuRadioItem value="light" className="min-h-12 text-base">
            <SunIcon />
            {strings.theme.light}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" className="min-h-12 text-base">
            <MoonIcon />
            {strings.theme.dark}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" className="min-h-12 text-base">
            <MonitorIcon />
            {strings.theme.system}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeToggleOnSurface() {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-12"
            aria-label={strings.a11y.themeMenu}
          />
        }
      >
        <SunIcon className="size-5 dark:hidden" />
        <MoonIcon className="hidden size-5 dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup
          value={theme ?? "system"}
          onValueChange={setTheme}
        >
          <DropdownMenuRadioItem value="light" className="min-h-12 text-base">
            <SunIcon />
            {strings.theme.light}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" className="min-h-12 text-base">
            <MoonIcon />
            {strings.theme.dark}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" className="min-h-12 text-base">
            <MonitorIcon />
            {strings.theme.system}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
