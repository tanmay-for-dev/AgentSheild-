import { DocSlug } from './security';

export interface DocHeading {
  id: string;
  label: string;
}

export interface DocNavItem {
  slug: DocSlug;
  title: string;
  shortDescription: string;
  headings: DocHeading[];
}

export interface DocNavGroup {
  group: string;
  items: DocNavItem[];
}

export interface DocParamRow {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface DocCodeTab {
  key: string;
  label: string;
  language: 'ts' | 'py' | 'bash' | 'json' | 'pseudo';
  code: string;
}
