export interface SearchItem {
    id: number;
    title: string;
    subtitle?: string;
    route?: string;
}

export interface GlobalSearchResult {
    products?: SearchItem[];
    brands?: SearchItem[];
    categories?: SearchItem[];
    suppliers?: SearchItem[];
    customers?: SearchItem[];
}