import sql from '@/app/api/utils/sql';

// GET - Obtenir les favoris d'un utilisateur
export async function GET(request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      return Response.json({ error: 'ID utilisateur requis' }, { status: 400 });
    }

    const favorites = await sql`
      SELECT 
        e.id, e.title, e.description, e.category, e.date_time, e.end_date_time,
        e.location, e.latitude, e.longitude, e.organizer, e.image_url,
        e.price, e.is_free, e.max_attendees, e.current_attendees,
        f.created_at as favorited_at
      FROM user_favorites f
      JOIN events e ON f.event_id = e.id
      WHERE f.user_id = ${userId} AND e.date_time >= NOW()
      ORDER BY f.created_at DESC
    `;
    
    return Response.json(favorites);
  } catch (error) {
    console.error('Erreur lors de la récupération des favoris:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// POST - Ajouter un événement aux favoris
export async function POST(request) {
  try {
    const { userId, eventId } = await request.json();

    if (!userId || !eventId) {
      return Response.json({ 
        error: 'ID utilisateur et ID événement requis' 
      }, { status: 400 });
    }

    // Vérifier si l'événement existe
    const eventExists = await sql`
      SELECT id FROM events WHERE id = ${eventId}
    `;

    if (eventExists.length === 0) {
      return Response.json({ error: 'Événement introuvable' }, { status: 404 });
    }

    // Ajouter aux favoris (la contrainte UNIQUE empêchera les doublons)
    try {
      const result = await sql`
        INSERT INTO user_favorites (user_id, event_id) 
        VALUES (${userId}, ${eventId}) 
        RETURNING *
      `;

      return Response.json(result[0], { status: 201 });
    } catch (dbError) {
      // Si c'est une erreur de contrainte unique, l'événement est déjà en favoris
      if (dbError.code === '23505') {
        return Response.json({ 
          error: 'Événement déjà dans les favoris' 
        }, { status: 409 });
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Erreur lors de l\'ajout aux favoris:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE - Retirer un événement des favoris
export async function DELETE(request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const eventId = url.searchParams.get('eventId');

    if (!userId || !eventId) {
      return Response.json({ 
        error: 'ID utilisateur et ID événement requis' 
      }, { status: 400 });
    }

    const result = await sql`
      DELETE FROM user_favorites 
      WHERE user_id = ${userId} AND event_id = ${eventId}
      RETURNING *
    `;

    if (result.length === 0) {
      return Response.json({ 
        error: 'Favori introuvable' 
      }, { status: 404 });
    }

    return Response.json({ message: 'Événement retiré des favoris' });
  } catch (error) {
    console.error('Erreur lors de la suppression du favori:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}