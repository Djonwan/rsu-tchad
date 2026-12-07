export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  order?: number;
  count?: number;
}

export interface ArticleSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  category: Category | null;
  cover_src: string;
  cover_alt: string;
  publish_at: string;
  featured: boolean;
}

export interface Article extends ArticleSummary {
  content: string;
  cover_credit: string;
  seo_title: string;
  seo_description: string;
  updated_at: string;
  author: string;
  views: number;
  related?: ArticleSummary[];
}

export interface ActivityPhoto {
  id: number;
  image: string;
  caption: string;
  order: number;
}

export interface Activity {
  id: number;
  title: string;
  slug: string;
  kind: string;
  kind_label: string;
  summary: string;
  date: string;
  end_date: string | null;
  location: string;
  province: string;
  cover_src: string;
  cover_alt: string;
  description?: string;
  photos?: ActivityPhoto[];
}

export interface Publication {
  id: number;
  title: string;
  slug: string;
  category: string;
  category_label: string;
  description: string;
  date: string;
  file_size: number;
  pages: number | null;
  download_url: string;
  cover_src: string;
  downloads: number;
}

export interface Partner {
  id: number;
  name: string;
  acronym: string;
  kind: string;
  kind_label: string;
  logo: string | null;
  description: string;
  role: string;
  website: string;
  order: number;
  is_active: boolean;
}

export interface MediaItem {
  id: number;
  album: number;
  kind: "photo" | "video";
  src: string;
  video_url: string;
  embed_url: string;
  caption: string;
  alt: string;
  credit: string;
  order: number;
  image?: string | null;
  image_external?: string;
}

export interface Album {
  id: number;
  title: string;
  slug: string;
  description: string;
  date: string | null;
  activity: number | null;
  activity_title: string;
  cover_src: string;
  cover_external?: string;
  is_published: boolean;
  order: number;
  count?: number;
  items?: MediaItem[];
}

export interface FAQ {
  id: number;
  question: string;
  answer: string;
  category: string;
  order: number;
  is_published: boolean;
}

export interface KeyFigure {
  id: number;
  value: string;
  label: string;
  description: string;
  source: string;
  order: number;
  is_published: boolean;
}

export interface PageData {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  content: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sections: Record<string, any>;
  hero_src: string;
  hero_external: string;
  seo_title: string;
  seo_description: string;
  updated_at: string;
  updated_by_name: string;
}

export interface SiteSettings {
  address: string;
  po_box: string;
  email: string;
  phone: string;
  toll_free: string;
  opening_hours: string;
  latitude: string;
  longitude: string;
  facebook: string;
  x_twitter: string;
  linkedin: string;
  youtube: string;
  inseed_website: string;
  message_author: string;
  message_role: string;
  message_text: string;
  message_photo: string | null;
  announcement: string;
  key_figures?: KeyFigure[];
}

export interface HomeData {
  page: PageData | null;
  news: ArticleSummary[];
  activities: Activity[];
  partners: Partner[];
  key_figures: KeyFigure[];
}

export type Role = "superadmin" | "communication" | "contributor";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: Role;
  role_label: string;
  job_title: string;
  must_change_password: boolean;
  last_login: string | null;
  is_active?: boolean;
  locked_until?: string | null;
  date_joined?: string;
}
