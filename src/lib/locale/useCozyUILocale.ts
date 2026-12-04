import { useContext } from "react";
import { CozyUILocaleContext, type CozyUILocaleContextValue } from "./CozyUIProvider";

/** Returns the active locale and messages. Defaults to en-US without a provider. */
export function useCozyUILocale(): CozyUILocaleContextValue {
  return useContext(CozyUILocaleContext);
}
