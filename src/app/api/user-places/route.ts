import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

// GET: Get user's places (wishlist or visited)
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const listType = searchParams.get('list_type');

  try {
    let query = `
      SELECT up.id, up.place_id, up.list_type, up.added_at,
             p.name, p.address, p.latitude, p.longitude,
             p.category, p.google_rating, p.photo_url, p.google_place_id
      FROM user_places up
      JOIN places p ON up.place_id = p.id
      WHERE up.user_id = $1
    `;
    const params: (string | number)[] = [session.userId];

    if (listType) {
      query += ' AND up.list_type = $2';
      params.push(listType);
    }

    query += ' ORDER BY up.added_at DESC';

    const result = await pool.query(query, params);
    return NextResponse.json({ places: result.rows });
  } catch (error) {
    console.error('User places fetch error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// POST: Add place to user's list
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const { place_id, list_type } = await request.json();

    if (!place_id || !list_type) {
      return NextResponse.json({ error: 'place_id y list_type son requeridos' }, { status: 400 });
    }

    if (!['wishlist', 'visited'].includes(list_type)) {
      return NextResponse.json({ error: 'list_type debe ser wishlist o visited' }, { status: 400 });
    }

    const result = await pool.query(
      `INSERT INTO user_places (user_id, place_id, list_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, place_id, list_type) DO NOTHING
       RETURNING *`,
      [session.userId, place_id, list_type]
    );

    return NextResponse.json({
      success: true,
      user_place: result.rows[0] || null,
    });
  } catch (error) {
    console.error('Add to list error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// DELETE: Remove place from user's list
export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'id es requerido' }, { status: 400 });
  }

  try {
    // Strict isolation: only delete if belongs to the authenticated user
    await pool.query(
      'DELETE FROM user_places WHERE id = $1 AND user_id = $2',
      [id, session.userId]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete from list error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
