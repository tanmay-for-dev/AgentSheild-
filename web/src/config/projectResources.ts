export const OFFICIAL_GITHUB_REPO_URL =
  'https://github.com/tanmay-for-dev/FlowerRoot-MVP';

export interface ProjectResourceItem {
  id: 'stitch' | 'github' | 'live' | 'video';
  label: string;
  description: string;
  url: string;
}

/**
 * Configurable external links displayed on the About Project page.
 * Any entry with an empty `url` is automatically hidden from the UI.
 */
export const PROJECT_RESOURCES: ProjectResourceItem[] = [
  {
    id: 'github',
    label: 'GitHub repository',
    description: 'FlowerRoot source repository and project files',
    url: import.meta.env.VITE_GITHUB_REPO_URL ?? OFFICIAL_GITHUB_REPO_URL,
  },
  {
    id: 'stitch',
    label: 'Google Stitch design',
    description: 'Interface designs and layout exploration',
    url:
      import.meta.env.VITE_STITCH_DESIGN_URL ??
      'https://stitch.google.com/projects/13100103122692533079',
  },
  {
    id: 'live',
    label: 'Live application',
    description: 'Interactive FlowerRoot web deployment',
    url:
      import.meta.env.VITE_LIVE_APP_URL ??
      (typeof window !== 'undefined' ? window.location.origin : ''),
  },
  {
    id: 'video',
    label: 'Demo video',
    description: 'Walkthrough of guided and custom security checks',
    url: import.meta.env.VITE_DEMO_VIDEO_URL ?? '',
  },
];
