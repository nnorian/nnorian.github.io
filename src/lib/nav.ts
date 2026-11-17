// Home-page section order and nav labels (03-research §3, 04-content, 05-spec §1).
import { getProjects } from './projects.ts';
export const NAV_SECTIONS = [
  { id: 'achievements', key: 'nav.achievements' },
  { id: 'about', key: 'nav.about' },
  { id: 'experience', key: 'nav.experience' },
  { id: 'writeups', key: 'nav.writeups' },
  { id: 'projects', key: 'nav.projects' },
  { id: 'skills', key: 'nav.skills' },
  { id: 'contact', key: 'nav.contact' },
] as const;

/** Sections that render: Projects is dropped when no project is confirmed (05-spec §2.6). */
export async function getNavSections() {
  const hasProjects = (await getProjects()).length > 0;
  return NAV_SECTIONS.filter((s) => s.id !== 'projects' || hasProjects);
}
