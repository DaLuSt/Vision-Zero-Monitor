export const REPO_URL: string =
  import.meta.env.VITE_REPO_URL || 'https://github.com/DaLuSt/Vision-Zero-Monitor';
export const DOCS_URL = `${REPO_URL}/blob/main/docs`;
export const ISSUES_URL = `${REPO_URL}/issues/new`;
export const MAINTAINER_URL = 'https://github.com/DaLuSt';
export const MAINTAINER_LINKEDIN_URL = 'https://www.linkedin.com/in/daansteur';
export const WORKFLOW_RUNS_URL = `${REPO_URL}/actions/workflows/update-data.yml`;

/** Zenodo concept DOI: resolves to the latest release (each release also has its own DOI). */
export const DOI_ALL = '10.5281/zenodo.23437733';
/** The same for the separate record with only the data files (CC BY 4.0). */
export const DOI_DATA = '10.5281/zenodo.25611788';

/** When the weekly update last checked the sources successfully (set at deploy; null in local builds). */
export function lastChecked(): string | null {
  return import.meta.env.VITE_LAST_CHECKED || null;
}
