import sql from '@/app/api/utils/sql';

// GET - Obtenir un événement spécifique
export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    const result = await sql`
      SELECT 
        id, title, description, category, date_time, end_date_time,
        location, latitude, longitude, organizer, image_url,
        price, is_free, max_attendees, current_attendees
      FROM events 
      WHERE id = ${id}
    `;

    if (result.length === 0) {
      return Response.json({ error: 'Événement introuvable' }, { status: 404 });
    }

    return Response.json(result[0]);
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'événement:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT - Mettre à jour un événement
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const updates = await request.json();
    
    // Construire la requête de mise à jour dynamiquement
    const setClauses = [];
    const values = [];
    let paramCount = 0;

    const allowedFields = [
      'title', 'description', 'category', 'date_time', 'end_date_time',
      'location', 'latitude', 'longitude', 'organizer', 'image_url',
      'price', 'is_free', 'max_attendees', 'current_attendees'
    ];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key) && value !== undefined) {
        paramCount++;
        setClauses.push(`${key} = $${paramCount}`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) {
      return Response.json({ error: 'Aucune donnée à mettre à jour' }, { status: 400 });
    }

    // Ajouter updated_at
    paramCount++;
    setClauses.push(`updated_at = $${paramCount}`);
    values.push(new Date().toISOString());

    // Ajouter l'ID pour la clause WHERE
    paramCount++;
    values.push(id);

    const query = `
      UPDATE events 
      SET ${setClauses.join(', ')} 
      WHERE id = $${paramCount} 
      RETURNING *
    `;

    const result = await sql(query, values);

    if (result.length === 0) {
      return Response.json({ error: 'Événement introuvable' }, { status: 404 });
    }

    return Response.json(result[0]);
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'événement:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE - Supprimer un événement
export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    
    const result = await sql`
      DELETE FROM events 
      WHERE id = ${id} 
      RETURNING id
    `;

    if (result.length === 0) {
      return Response.json({ error: 'Événement introuvable' }, { status: 404 });
    }

    return Response.json({ message: 'Événement supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'événement:', error);
    return Response.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}