import type { ComponentType } from 'react';
import { DpaStaging202612 } from './dpa-staging-2026-12';
import { PrivacyStaging202612 } from './privacy-staging-2026-12';
import { TermsStaging202612 } from './terms-staging-2026-12';

export type DocumentKind = 'terms' | 'dpa' | 'privacy';

type LegalDocumentEntry = {
  title: string;
  /** The version owners are asked to accept now: the server's TERMS_VERSION or DPA_VERSION. */
  current: string;
  status: 'Draft' | 'In force';
  /**
   * Every version ever published, each at its own address (/legal/<kind>/<version>/). A version
   * never changes once anyone may have accepted it: a change is a new version.
   */
  versions: Readonly<Record<string, ComponentType>>;
};

export const documents: Readonly<Record<DocumentKind, LegalDocumentEntry>> = {
  terms: {
    title: 'Terms of Service',
    current: 'staging-2026-12',
    status: 'Draft',
    versions: { 'staging-2026-12': TermsStaging202612 },
  },
  dpa: {
    title: 'Data Processing Agreement',
    current: 'staging-2026-12',
    status: 'Draft',
    versions: { 'staging-2026-12': DpaStaging202612 },
  },
  privacy: {
    title: 'Privacy Policy',
    current: 'staging-2026-12',
    status: 'Draft',
    versions: { 'staging-2026-12': PrivacyStaging202612 },
  },
};

export const documentKinds: readonly DocumentKind[] = ['terms', 'dpa', 'privacy'];

/** A document's address: the current version unless another is named. */
export const documentPath = (kind: DocumentKind, version = documents[kind].current) =>
  `/legal/${kind}/${version}/`;
