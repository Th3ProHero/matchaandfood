export interface User {
  id: number;
  username: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Place {
  id: number;
  google_place_id: string | null;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  category: string;
  photo_url: string | null;
  google_rating: number | null;
  created_at: string;
}

export interface UserPlace {
  id: number;
  user_id: number;
  place_id: number;
  list_type: 'wishlist' | 'visited';
  added_at: string;
  place?: Place;
}

export interface Visit {
  id: number;
  user_id: number;
  place_id: number;
  visit_date: string;
  rating: number | null;
  notes: string | null;
  created_at: string;
  place?: Place;
  dishes?: Dish[];
}

export interface Dish {
  id: number;
  visit_id: number;
  name: string;
  rating: number | null;
  photo_path: string | null;
  created_at: string;
}

export interface GooglePlace {
  id: string;
  displayName: { text: string };
  formattedAddress: string;
  location: { latitude: number; longitude: number };
  rating?: number;
  primaryType?: string;
  photos?: Array<{ name: string }>;
}
