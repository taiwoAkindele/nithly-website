import { useEffect, type ReactNode } from 'react';

type PageTitleProps = {
  /** The browser tab's title, before "Nithly". */
  title: string;
  id?: string;
  children: ReactNode;
};

/**
 * The page's heading. It takes focus after moving between pages, so screen readers announce the
 * new page; it isn't in the Tab order, so it shows no focus ring.
 */
export const PageTitle = ({ title, id, children }: PageTitleProps) => {
  useEffect(() => {
    document.title = `${title}: Nithly`;
  }, [title]);
  return (
    <h1 id={id} tabIndex={-1}>
      {children}
    </h1>
  );
};
