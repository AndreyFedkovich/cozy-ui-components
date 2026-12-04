import type { CozyUIMessages, DeepPartialMessages } from "./types";

export function deepMergeMessages(
  base: CozyUIMessages,
  overrides?: DeepPartialMessages,
): CozyUIMessages {
  if (!overrides) return base;

  const result = { ...base } as CozyUIMessages;

  (Object.keys(overrides) as (keyof CozyUIMessages)[]).forEach((key) => {
    const sectionOverride = overrides[key];
    if (!sectionOverride) return;

    (result as Record<string, unknown>)[key] = {
      ...(base[key] as object),
      ...(sectionOverride as object),
    };
  });

  return result;
}
