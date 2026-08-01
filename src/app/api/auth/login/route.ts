import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { signToken, getCookieName } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Usuario y contraseña son requeridos' },
        { status: 400 }
      );
    }

    let result = await pool.query(
      'SELECT id, username, display_name, password_hash FROM users WHERE LOWER(username) = LOWER($1)',
      [username]
    );

    // Auto-seed default users if database was initialized before seed or is empty
    if (result.rows.length === 0 && ['mbautista', 'ferssita'].includes(username.toLowerCase())) {
      const defaultHash = '$2b$10$ctbaLhc33ke1KtPDIpD9A.ge3Cv//xQHCSorO3JKmMYVJyVnN5Gj.';
      await pool.query(
        `INSERT INTO users (username, display_name, password_hash)
         VALUES ('MBautista', 'M. Bautista', $1), ('Ferssita', 'Ferssita', $1)
         ON CONFLICT (username) DO NOTHING`,
        [defaultHash]
      );
      result = await pool.query(
        'SELECT id, username, display_name, password_hash FROM users WHERE LOWER(username) = LOWER($1)',
        [username]
      );
    }

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    const user = result.rows[0];
    let validPassword = await bcrypt.compare(password, user.password_hash);

    // Self-healing check: if the database was initialized with the old placeholder hash
    if (
      !validPassword &&
      password === 'matcha2024' &&
      user.password_hash === '$2a$10$8KzVNxhRvBGOPjKBqEz.6OzHkNEZhB1nFGXsHLk.ZxJZbFOdKiWEm'
    ) {
      const correctHash = '$2b$10$ctbaLhc33ke1KtPDIpD9A.ge3Cv//xQHCSorO3JKmMYVJyVnN5Gj.';
      await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
        correctHash,
        user.id,
      ]);
      validPassword = true;
    }

    if (!validPassword) {
      return NextResponse.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      );
    }

    const token = await signToken({
      userId: user.id,
      username: user.username,
      displayName: user.display_name,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
      },
    });

    response.cookies.set(getCookieName(), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
