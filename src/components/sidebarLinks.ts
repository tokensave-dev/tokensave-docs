import type { StarlightRouteData } from '@astrojs/starlight/route-data';

type SidebarEntry = StarlightRouteData['sidebar'][number];
type SidebarLink = Extract<SidebarEntry, { type: 'link' }>;
type SidebarGroup = Extract<SidebarEntry, { type: 'group' }>;

/** Label of the first entry of a page or section group built by page() in astro.config.mjs. */
export const OVERVIEW = 'Overview';

/** The link a group's heading opens: its leading "Overview" entry, if it has one. */
export function groupLink(group: SidebarGroup): SidebarLink | undefined {
	const [first] = group.entries;
	return first?.type === 'link' && first.label === OVERVIEW ? first : undefined;
}

/**
 * Sidebar pages in order, for previous/next links: section links (with a #)
 * and external links are skipped, and a page's "Overview" link takes its
 * group's label.
 */
const isPage = (link: SidebarLink) => !link.href.includes('#') && !/^https?:/.test(link.href);

export function pageLinks(entries: SidebarEntry[]): SidebarLink[] {
	return entries.flatMap((entry) => {
		if (entry.type === 'group') {
			const link = groupLink(entry);
			const rest = pageLinks(link ? entry.entries.slice(1) : entry.entries);
			return link && isPage(link) ? [{ ...link, label: entry.label }, ...rest] : rest;
		}
		return isPage(entry) ? [entry] : [];
	});
}
