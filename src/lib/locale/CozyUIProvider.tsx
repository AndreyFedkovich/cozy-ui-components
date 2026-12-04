import React, { createContext, useMemo, type ReactNode } from "react";
import { deepMergeMessages } from "./deepMerge";
import { enUS } from "./en-US";
import { ruRU } from "./ru-RU";
import type { CozyLocale, CozyUIMessages, DeepPartialMessages } from "./types";

export type CozyUILocaleContextValue = {
  locale: CozyLocale;
  messages: CozyUIMessages;
};

const dictionaries: Record<CozyLocale, CozyUIMessages> = {
  "en-US": enUS,
  "ru-RU": ruRU,
};

export const DEFAULT_LOCALE: CozyLocale = "en-US";

export const CozyUILocaleContext = createContext<CozyUILocaleContextValue>({
  locale: DEFAULT_LOCALE,
  messages: dictionaries[DEFAULT_LOCALE],
});

export type CozyUIProviderProps = {
  locale?: CozyLocale;
  /** Partial overrides merged on top of the selected locale dictionary. */
  messages?: DeepPartialMessages;
  children: ReactNode;
};

export function CozyUIProvider({
  locale = DEFAULT_LOCALE,
  messages: messageOverrides,
  children,
}: CozyUIProviderProps) {
  const value = useMemo<CozyUILocaleContextValue>(() => {
    const base = dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
    return {
      locale,
      messages: deepMergeMessages(base, messageOverrides),
    };
  }, [locale, messageOverrides]);

  return (
    <CozyUILocaleContext.Provider value={value}>{children}</CozyUILocaleContext.Provider>
  );
}

export function getDictionary(locale: CozyLocale): CozyUIMessages {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}
