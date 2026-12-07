import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { pageLinks } from './components/sidebarLinks';

// Starlight picks previous/next pages from every sidebar link, which here
// includes links to sections and to the product website. Use pages only.
export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const pages = pageLinks(route.sidebar);
	const index = pages.findIndex((link) => link.isCurrent);
	if (index === -1) return;
	route.pagination = {
		prev: route.entry.data.prev === false ? undefined : pages[index - 1],
		next: route.entry.data.next === false ? undefined : pages[index + 1],
	};
});
