import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    // Get user stats
    const statsResult = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM user_places WHERE user_id = $1 AND list_type = 'wishlist') as wishlist_count,
        (SELECT COUNT(*) FROM user_places WHERE user_id = $1 AND list_type = 'visited') as visited_count,
        (SELECT COUNT(*) FROM visits WHERE user_id = $1) as total_visits,
        (SELECT AVG(rating)::numeric(3,1) FROM visits WHERE user_id = $1 AND rating IS NOT NULL) as avg_rating,
        (SELECT COUNT(*) FROM dishes d JOIN visits v ON d.visit_id = v.id WHERE v.user_id = $1 AND d.photo_path IS NOT NULL) as photos_count
    `, [session.userId]);

    // Get recent visits
    const visitsResult = await pool.query(`
      SELECT v.id, v.visit_date, v.rating, p.name as place_name
      FROM visits v
      JOIN places p ON v.place_id = p.id
      WHERE v.user_id = $1
      ORDER BY v.created_at DESC
      LIMIT 10
    `, [session.userId]);

    // Get dishes for those visits
    const visitIds = visitsResult.rows.map(v => v.id);
    let dishesMap: Record<number, Array<{ name: string; rating: number | null; photo_path: string | null }>> = {};

    if (visitIds.length > 0) {
      const dishesResult = await pool.query(
        `SELECT visit_id, name, rating, photo_path FROM dishes WHERE visit_id = ANY($1)`,
        [visitIds]
      );
      for (const dish of dishesResult.rows) {
        if (!dishesMap[dish.visit_id]) dishesMap[dish.visit_id] = [];
        dishesMap[dish.visit_id].push({
          name: dish.name,
          rating: dish.rating,
          photo_path: dish.photo_path,
        });
      }
    }

    const recent_visits = visitsResult.rows.map(v => ({
      id: v.id,
      place_name: v.place_name,
      visit_date: v.visit_date,
      rating: v.rating,
      dishes: dishesMap[v.id] || [],
    }));

    return NextResponse.json({
      username: session.username,
      display_name: session.displayName,
      stats: statsResult.rows[0],
      recent_visits,
    });
  } catch (error) {
    console.error('Profile error:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
