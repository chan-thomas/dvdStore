const filmForm = document.getElementById('film-form');
const filmList = document.getElementById('film-list');
const messageEl = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const saveButton = document.getElementById('save-button');
const cancelButton = document.getElementById('cancel-button');
const filmIdInput = document.getElementById('film-id');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const releaseYearInput = document.getElementById('release_year');

let films = [];

async function fetchFilms() {
    try {
        const response = await fetch('/api/films');
        films = await response.json();
        renderFilmList();
    } catch (error) {
        showMessage('Unable to load films.', true);
    }
}

function renderFilmList() {
    filmList.innerHTML = films.map(film => {
        return `
        <tr>
        <td>${film.film_id}</td>
        <td>${escapeHtml(film.title)}</td>
        <td>${escapeHtml(film.description || '')}</td>
        <td>${film.release_year || ''}</td>
        <td>$${Number(film.rental_rate).toFixed(2)}</td>
        <td class="actions-cell">
            <button class="edit" type="button" onclick="editFilm(${film.film_id})">Edit</button>
            <button class="delete" type="button" onclick="deleteFilm(${film.film_id})">Delete</button>
        </td>
        </tr>
    `;
    }).join('');
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showMessage(text, isError = false) {
    messageEl.textContent = text;
    messageEl.classList.toggle('error', isError);
}

function resetForm() {
    filmIdInput.value = '';
    titleInput.value = '';
    descriptionInput.value = '';
    releaseYearInput.value = '';
    formTitle.textContent = 'Add New Film';
    saveButton.textContent = 'Create Film';
    showMessage('');
}

function editFilm(id) {
    const film = films.find(item => item.film_id === id);
    if (!film) return showMessage('Film not found.', true);

    filmIdInput.value = film.film_id;
    titleInput.value = film.title;
    descriptionInput.value = film.description || '';
    releaseYearInput.value = film.release_year || '';
    formTitle.textContent = 'Edit Film';
    saveButton.textContent = 'Update Film';
    showMessage('Editing film. Submit to save changes.');
}

async function deleteFilm(id) {
    if (!confirm('Delete this film from the catalog?')) return;

    try {
        const response = await fetch(`/api/films/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Delete failed');
        films = films.filter(f => f.film_id !== id);
        renderFilmList();
        resetForm();
        showMessage('Film deleted successfully.');
    } catch (error) {
        showMessage('Unable to delete film.', true);
    }
}

filmForm.addEventListener('submit', async event => {
    event.preventDefault();

    const id = filmIdInput.value;
    const body = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        release_year: releaseYearInput.value ? Number(releaseYearInput.value) : null
    };

    if (!body.title) {
        return showMessage('Title is required.', true);
    }

    try {
        let response;
        if (id) {
            response = await fetch(`/api/films/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
        } else {
            response = await fetch('/api/films', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Save failed');
        }

        if (id) {
            films = films.map(film => film.film_id === data.film_id ? data : film);
            showMessage('Film updated successfully.');
        } else {
            films.unshift(data);
            showMessage('Film created successfully.');
        }

        renderFilmList();
        resetForm();
    } catch (error) {
        showMessage(error.message || 'Could not save film.', true);
    }
});

cancelButton.addEventListener('click', resetForm);

window.editFilm = editFilm;
window.deleteFilm = deleteFilm;

fetchFilms();
