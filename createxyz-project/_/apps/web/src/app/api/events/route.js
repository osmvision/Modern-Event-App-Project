import sql from '@/app/api/utils/sql';

// GET - Lister les événements avec filtres
export async function GET(request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const search = url.searchParams.get('search');
    const lat = url.searchParams.get('lat');
    const lng = url.searchParams.get('lng');
    const radius = url.searchParams.get('radius') || '50'; // km
    const limit = url.searchParams.get('limit') || '20';

    let query = `
      SELECT 
        id, title, description, category, date_time, end_date_time,
        location, latitude, longitude, organizer, image_url,
        price, is_free, max_attendees, current_attendees
    `;

    // Si position fournie, calculer la distance
    if (lat && lng) {
      query += `, (
        6371 * acos(
          cos(radians(${parseFloat(lat)})) 
          * cos(radians(latitude)) 
          * cos(radians(longitude) - radians(${parseFloat(lng)})) 
          + sin(radians(${parseFloat(lat)})) 
          * sin(radians(latitude))
        )
      ) AS distance`;
    }

    query += ` FROM events WHERE date_time >= NOW()`;

    const params = [];
    let paramCount = 0;

    if (category) {
      paramCount++;
      query += ` AND category = $${paramCount}`;
      params.push(category);
    }

    if (search) {
      paramCount++;
      query += ` AND (
        LOWER(title) LIKE LOWER($${paramCount})
        OR LOWER(description) LIKE LOWER($${paramCount})
        OR LOWER(location) LIKE LOWER($${paramCount})
      )`;
      params.push(`%${search}%`);
    }

    // Filtrer par distance si position fournie
    if (lat && lng && radius) {
      query += ` HAVING distance <= ${parseFloat(radius)}`;
    }

    query += ` ORDER BY date_time ASC LIMIT ${parseInt(limit)}`;

    const events = await sql(query, params);
    
    return Response.json(events);
  } catch (error) {
    console.error('Erreur lors de la récupération des événements:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST - Créer un nouvel événement
export async function POST(request) {
  try {
    const {
      title, description, category, date_time, end_date_time,
      location, latitude, longitude, organizer, image_url,
      price, is_free, max_attendees
    } = await request.json();

    if (!title || !category || !date_time || !location) {
      return Response.json({ 
        error: 'Champs obligatoires manquants' 
      }, { status: 400 });
    }

    const result = await sql`
      INSERT INTO events (
        title, description, category, date_time, end_date_time,
        location, latitude, longitude, organizer, image_url,
        price, is_free, max_attendees
      ) VALUES (
        ${title}, ${description}, ${category}, ${date_time}, ${end_date_time},
        ${location}, ${latitude}, ${longitude}, ${organizer}, ${image_url},
        ${price || 0}, ${is_free !== undefined ? is_free : true}, ${max_attendees}
      ) RETURNING *
    `;

    return Response.json(result[0], { status: 201 });
  } catch (error) {
    console.error('Erreur lors de la création de l\'événement:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}