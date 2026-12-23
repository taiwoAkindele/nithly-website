import type { ReactNode } from 'react';

/** A point the owner and their lawyer must settle before the document can take effect. */
export const Todo = ({ children }: { children: ReactNode }) => (
  <span className="todo">[{children}]</span>
);
