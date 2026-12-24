import { Fragment, type ReactNode } from 'react';
import { PageTitle } from './page-title';

export type Section = {
  id: string;
  title: string;
  /** Annexes keep their own names instead of a number. */
  numbered?: boolean;
  body: ReactNode;
};

type LegalDocumentProps = {
  title: string;
  /** Version, status and dates, under the title. */
  meta: ReactNode;
  sections: readonly Section[];
};

/** A legal document: its title, a list of contents, then its numbered sections. */
export const LegalDocument = ({ title, meta, sections }: LegalDocumentProps) => {
  let number = 0;
  const headed = sections.map((section) => ({
    ...section,
    heading: section.numbered === false ? section.title : `${++number}. ${section.title}`,
  }));
  return (
    <article className="prose container section">
      <PageTitle title={title}>{title}</PageTitle>
      <p className="meta">{meta}</p>
      <nav className="contents" aria-labelledby="contents-title">
        <h2 id="contents-title">Contents</h2>
        <ol>
          {headed.map(({ id, title: name }) => (
            <li key={id}>
              <a href={`#${id}`}>{name}</a>
            </li>
          ))}
        </ol>
      </nav>
      {headed.map(({ id, heading, body }) => (
        <Fragment key={id}>
          <h2 id={id}>{heading}</h2>
          {body}
        </Fragment>
      ))}
    </article>
  );
};
