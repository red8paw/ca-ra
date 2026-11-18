import { useEffect } from "react";

const appName = "Cà Ra";

/** Names the browser tab after the page (WCAG 2.4.2), e.g. "Cà Ra - Ngã Tư Không Đèn"; the app name alone before. */
export const useDocumentTitle = (title: string | undefined) => {
  useEffect(() => {
    document.title = title ? `${appName} - ${title}` : appName;
    return () => {
      document.title = appName;
    };
  }, [title]);
};
