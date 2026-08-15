(function () {
    const peopleList = document.getElementById('people-list');
    const peopleForm = document.getElementById('people-form');

    if (!peopleList || !peopleForm) return;

    const API_USERS = '/api/v1/users';

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderPeople(people) {
        if (!people.length) {
            peopleList.innerHTML = '<p class="people-empty">Ще немає жодної людини.</p>';
            return;
        }

        peopleList.innerHTML = people
            .map((person) => {
                const telegram = person.telegram_id
                    ? escapeHtml(person.telegram_id)
                    : 'Без Telegram';
                const driver = person.is_driver ? ' · Водій' : '';

                return `
                    <div class="person-row" data-id="${person.user_id}">
                        <div>
                            <strong>${escapeHtml(person.name)}</strong>
                            <p>${telegram}${driver}</p>
                        </div>
                        <button type="button" class="person-delete" aria-label="Видалити">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                `;
            })
            .join('');

        if (window.lucide) lucide.createIcons();
    }

    async function loadPeople() {
        try {
            const res = await fetch(API_USERS);
            const json = await res.json();
            renderPeople(json.data || []);
        } catch (err) {
            peopleList.innerHTML = '<p class="people-empty">Не вдалося завантажити список.</p>';
        }
    }

    peopleForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const name = document.getElementById('person-name').value.trim();
        const telegram_id = document.getElementById('person-telegram').value.trim();
        const is_driver = document.getElementById('person-driver').checked;

        if (!name) return;

        await fetch(API_USERS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, telegram_id, is_driver }),
        });

        peopleForm.reset();
        loadPeople();
    });

    peopleList.addEventListener('click', async (event) => {
        const btn = event.target.closest('.person-delete');
        if (!btn) return;

        const row = btn.closest('.person-row');
        const id = row.dataset.id;

        await fetch(`${API_USERS}/${id}`, { method: 'DELETE' });
        loadPeople();
    });

    loadPeople();
})();
