import { useEffect, useState } from 'react';

export type Route =
  | { page: 'overview' }
  | { page: 'countries' }
  | { page: 'country'; geo: string }
  | { page: 'explorer' }
  | { page: 'charts'; query: string }
  | { page: 'road-users'; query: string }
  | { page: 'legislation' }
  | { page: 'commitments' }
  | { page: 'methodology' }
  | { page: 'about' }
  | { page: 'data' }
  | { page: 'sources' }
  | { page: 'notfound' };

export function parseHash(hash: string): Route {
  const [rawPath, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const path = rawPath.replace(/\/$/, '');
  const [first, second] = path.split('/');
  switch (first) {
    case '':
      return { page: 'overview' };
    case 'countries':
      return second ? { page: 'country', geo: second.toUpperCase() } : { page: 'countries' };
    case 'explorer':
      return { page: 'explorer' };
    case 'charts':
      return { page: 'charts', query };
    case 'road-users':
      return { page: 'road-users', query };
    case 'commitments':
      return { page: 'commitments' };
    case 'legislation':
      return { page: 'legislation' };
    case 'data':
      return { page: 'data' };
    case 'about':
      return { page: 'about' };
    case 'methodology':
      return { page: 'methodology' };
    case 'sources':
      return { page: 'sources' };
    default:
      return { page: 'notfound' };
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo?.({ top: 0 });
      // Move focus to the main landmark so keyboard and screen reader users land on the new page.
      document.getElementById('main')?.focus();
    };
    window.addEventListener('hashchange', onChange);
    // A link can be clicked after the page is drawn but before this listener is attached.
    setRoute(parseHash(window.location.hash));
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

const PAGE_TITLES: Record<Exclude<Route['page'], 'country'>, string> = {
  overview: 'Overview', countries: 'Countries', explorer: 'Data explorer', charts: 'Chart builder',
  'road-users': 'Road users', legislation: 'Legislation', commitments: 'Policy commitments',
  methodology: 'Methodology', about: 'About', data: 'Open data files', sources: 'Sources', notfound: 'Page not found',
};

/** Document title per page, so tabs, history and screen readers can tell pages apart (WCAG 2.4.2). */
export function pageTitle(route: Route, countryName?: (geo: string) => string | undefined): string {
  const page = route.page === 'country' ? countryName?.(route.geo) ?? route.geo : PAGE_TITLES[route.page];
  return `${page} · Vision Zero Monitor`;
}
