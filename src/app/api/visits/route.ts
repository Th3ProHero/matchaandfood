import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

// GET: Get user's visits
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');

    const visits = await pool.query(`
      SELECT v.id, v.visit_date, v.rating, v.notes, v.created_at,
             p.name as place_name, p.category, p.photo_url
      FROM visits v
      JOIN places p ON v.place_id = p.id
      WHERE v.user_id = $1
      ORDER BY v.visit_date DESC
      LIMIT $2
    `, [session.userId, limit]);

    // Get dishes for all visits
    const visitIds = visits.rows.map(v => v.id);
    let dishesMap: Record<number, Array<Record<string, unknown>>> = {};

    if (visitIds.length > 0) {
      const dishes = await pool.query(
        'SELECT * FROM dishes WHERE visit_id = ANY($1) ORDER BY created_at',
        [visitIds]
      );
      for (const dish of dishes.rows) {
        if (!dishesMap[dish.visit_id]) dishesMap[dish.visit_id] = [];
        dishesMap[dish.visit_id].push(dish);
      }
    }

    const enriched = visits.rows.map(v => ({
      ...v,
      dishes: dishesMap[v.id] || [],
    }));

    return NextResponse.json({ visits: enriched });
  } catch (error) {
    console.error('Visits fetch error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// POST: Create a new visit with dishes
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const { place_id, rating, notes, visit_date, dishes } = await request.json();

    if (!place_id || !rating) {
      return NextResponse.json({ error: 'place_id y rating son requeridos' }, { status: 400 });
    }

    // Create the visit
    const visitResult = await pool.query(
      `INSERT INTO visits (user_id, place_id, rating, notes, visit_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [session.userId, place_id, rating, notes || null, visit_date || new Date().toISOString().split('T')[0]]
    );

    const visit = visitResult.rows[0];

    // Add dishes if any
    const createdDishes = [];
    if (dishes && Array.isArray(dishes)) {
      for (const dish of dishes) {
        if (dish.name) {
          const dishResult = await pool.query(
            `INSERT INTO dishes (visit_id, name, rating, photo_path)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [visit.id, dish.name, dish.rating || null, dish.photo_path || null]
          );
          createdDishes.push(dishResult.rows[0]);
        }
      }
    }

    return NextResponse.json({
      visit: { ...visit, dishes: createdDishes },
    });
  } catch (error) {
    console.error('Visit create error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
