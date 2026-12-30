import { CATALOG_ROUTE_GUIDES } from './catalog.guides';
import { COMMERCIAL_ROUTE_GUIDES } from './commercial.guides';
import { GENERAL_GUIDE, SYSTEM_ROUTE_GUIDES } from './general.guides';
import { RouteGuideEntry } from './help-guide.model';

export type { ModuleGuide, ModuleGuideStep, RouteGuideEntry } from './help-guide.model';
export { GENERAL_GUIDE };

export const ROUTE_GUIDES: RouteGuideEntry[] = [
  ...COMMERCIAL_ROUTE_GUIDES,
  ...CATALOG_ROUTE_GUIDES,
  ...SYSTEM_ROUTE_GUIDES
];
