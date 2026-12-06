export type Expert = {
  id: string; slug: string; name: string; title: string | null; role_group: string | null;
  photo_url: string | null; bio_html: string | null; expertise: string[]; regions: string[];
  languages: string[]; education: string[]; media_contact_name: string | null;
  media_contact_email: string | null; linkedin_url: string | null; x_url: string | null;
  sort_order: number; published: boolean;
};
export type Article = {
  id: string; slug: string; title: string; summary: string | null; type: string; section: string | null; programme: string | null;
  topics: string[]; regions: string[]; body_html: string; key_takeaways: string[];
  hero_image_url: string | null; hero_caption: string | null; pdf_url: string | null;
  featured: boolean; status: 'draft' | 'in_review' | 'changes_requested' | 'scheduled' | 'published'; published_at: string | null;
  authors?: Expert[];
};
export type EventRow = {
  id: string; slug: string; title: string; type: string; summary: string | null; body_html: string | null;
  starts_at: string; ends_at: string | null; timezone: string; location: string | null;
  format: string; image_url: string | null; registration_open: boolean; status: 'draft' | 'published';
  speakers?: { id: string; name: string; title: string | null; expert_id: string | null; photo_url?: string | null }[];
};
export type VideoRow = {
  id: string; title: string; summary: string | null; expert_id: string | null; mux_playback_id: string | null;
  mux_status: string; featured: boolean; status: 'draft' | 'published'; published_at: string | null;
  duration_seconds: number | null; expert?: Expert | null;
};
