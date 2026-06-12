import express from 'express';
import { Pool } from 'pg';

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/dvdrental';
const pool = new Pool({ connectionString: DB_URL });

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.get('/api/films', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT film_id, title, description, release_year, rental_rate
                FROM film
                ORDER BY title DESC                     LIMIT 10`
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching films:', error);
        res.status(500).json({ error: 'Unable to fetch films.' });
    }
});

app.post('/api/films', async (req, res) => {
    const { title, description, release_year } = req.body;

    if (!title) {
        return res.status(400).json({ error: 'Title is required.' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO film (title, description, release_year, language_id, rental_rate, rental_duration, replacement_cost, rating)
            VALUES ($1, $2, $3, 1, 4.99, 3, 19.99, 'PG')
            RETURNING film_id, title, description, release_year, rental_rate`,
            [title, description || '', release_year || null]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating film:', error);
        res.status(500).json({ error: 'Unable to create film.' });
    }
});

app.put('/api/films/:id', async (req, res) => {// localhost:3000/api/films/123
    const { id } = req.params;
    const { title, description, release_year } = req.body;

    if (!title) {
        return res.status(400).json({ error: 'Title is required.' });
    }

    try {
        const result = await pool.query(
            `UPDATE film
            SET title = $1, description = $2, release_year = $3
            WHERE film_id = $4
            RETURNING film_id, title, description, release_year, rental_rate`,
            [title, description || '', release_year || null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Film not found.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating film:', error);
        res.status(500).json({ error: 'Unable to update film.' });
    }
});

app.delete('/api/films/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query('DELETE FROM film WHERE film_id = $1', [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Film not found.' });
        }

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting film:', error);
        res.status(500).json({ error: 'Unable to delete film.' });
    }
});

app.use((req, res) => {
    console.error('404 Not Found:', req.method, req.url);
    res.status(404).redirect('/');
});

app.listen(port, () => {
    console.log(`DVD Store demo running on http://localhost:${port}`);
    console.log(`Using database: ${DB_URL}`);
});
