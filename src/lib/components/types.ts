import type { Snippet } from 'svelte';

export type IconName =
  'back' | 'more' | 'close' | 'plus' | 'download' | 'upload' | 'trash' | 'edit' | 'check';
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'danger-secondary';
export type BannerTone = 'info' | 'success' | 'error';
export interface MenuItem {
  label: string;
  onselect: () => void;
  tone?: 'default' | 'danger';
}
export interface ListColumn<T> {
  header: string;
  cell: Snippet<[T]>;
}
export interface BarChartItem {
  label: string;
  count: number;
}
