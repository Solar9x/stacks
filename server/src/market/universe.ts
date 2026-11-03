import { CATALOG, catalogByKey, type CatalogAsset } from './catalog';

export type Curated = { key: string; name: string; group: CatalogAsset['group']; about: string };

export const UNIVERSE: Curated[] = CATALOG.map((asset) => ({ key: asset.key, name: asset.name, group: asset.group, about: '' }));

export const curated = (key: string) => UNIVERSE.find((item) => item.key === key) ?? null;

export const curatedType = (key: string) => catalogByKey(key)?.instrumentType ?? null;
