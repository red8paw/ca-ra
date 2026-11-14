import { useEffect } from "react";

const appName = "ca-ra";

/** Names the browser tab after the page (WCAG 2.4.2), e.g. "Ngã Tư Không Đèn · ca-ra"; the app name alone before. */
export const useDocumentTitle = (title: string | undefined) => {
  useEffect(() => {
    document.title = title ? `${title} · ${appName}` : appName;
    return () => {
      document.title = appName;
    };
  }, [title]);
};
