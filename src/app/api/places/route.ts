import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

// POST: Upsert a place (by google_place_id)
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { google_place_id, name, address, latitude, longitude, category, google_rating, photo_url } = body;

    if (!name || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
    }

    // Upsert: insert or return existing
    const result = await pool.query(
      `INSERT INTO places (google_place_id, name, address, latitude, longitude, category, google_rating, photo_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (google_place_id)
       DO UPDATE SET
         name = EXCLUDED.name,
         address = EXCLUDED.address,
         google_rating = EXCLUDED.google_rating,
         photo_url = EXCLUDED.photo_url
       RETURNING *`,
      [google_place_id, name, address, latitude, longitude, category || 'restaurant', google_rating, photo_url]
    );

    return NextResponse.json({ place: result.rows[0] });
  } catch (error) {
    console.error('Place create error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// GET: Get all places (optionally filtered)
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let query = 'SELECT * FROM places';
    const params: string[] = [];

    if (category) {
      query += ' WHERE category = $1';
      params.push(category);
    }

    query += ' ORDER BY created_at DESC LIMIT 50';

    const result = await pool.query(query, params);
    return NextResponse.json({ places: result.rows });
  } catch (error) {
    console.error('Places fetch error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
