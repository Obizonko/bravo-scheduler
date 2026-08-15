(function () {
    const adminsList = document.getElementById('admins-list');
    const participantsList = document.getElementById('participants-list');
    const peopleForm = document.getElementById('people-form');

    if (!adminsList || !participantsList || !peopleForm) return;

    const API_USERS = '/api/v1/users';

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderGroup(container, people, emptyText) {
        if (!people.length) {
            container.innerHTML = `<p class="people-empty">${emptyText}</p>`;
            return;
        }

        container.innerHTML = people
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
            const people = json.data || [];

            renderGroup(adminsList, people.filter((p) => p.is_admin), 'Ще немає жодного адміна.');
            renderGroup(
                participantsList,
                people.filter((p) => !p.is_admin),
                'Ще немає жодного учасника.'
            );
        } catch (err) {
            adminsList.innerHTML = '<p class="people-empty">Не вдалося завантажити список.</p>';
            participantsList.innerHTML = '<p class="people-empty">Не вдалося завантажити список.</p>';
        }
    }

    peopleForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const name = document.getElementById('person-name').value.trim();
        const telegram_id = document.getElementById('person-telegram').value.trim();
        const is_driver = document.getElementById('person-driver').checked;
        const is_admin = document.getElementById('person-admin').checked;

        if (!name) return;

        await fetch(API_USERS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, telegram_id, is_driver, is_admin }),
        });

        peopleForm.reset();
        loadPeople();
    });

    function handleDeleteClick(event) {
        const btn = event.target.closest('.person-delete');
        if (!btn) return;

        const row = btn.closest('.person-row');
        const id = row.dataset.id;
        const name = row.querySelector('strong').textContent;

        if (!confirm(`Видалити ${name}?`)) return;

        fetch(`${API_USERS}/${id}`, { method: 'DELETE' }).then(loadPeople);
    }

    adminsList.addEventListener('click', handleDeleteClick);
    participantsList.addEventListener('click', handleDeleteClick);

    loadPeople();
})();

(function () {
    const shiftsContainer = document.getElementById('shifts-container');
    if (!shiftsContainer) return;

    const API_SHIFTS = '/api/v1/shifts';
    const API_SCHEDULE = '/api/v1/schedule';
    const API_USERS = '/api/v1/users';

    const SERVICE_ICONS = {
        'Склад': 'package',
        'ТЕЦ': 'zap',
        'Поїздка': 'car',
        'Зовнішня активність': 'flag',
    };

    const SERVICE_CLASSES = {
        'Склад': 'warehouse',
        'ТЕЦ': 'tec',
        'Поїздка': 'trip',
        'Зовнішня активність': 'activity',
    };

    const dateInput = document.getElementById('monitor-date');
    const addShiftBtn = document.getElementById('add-shift-btn');
    const shiftForm = document.getElementById('shift-form');
    const shiftFormCancel = document.getElementById('shift-form-cancel');

    function todayIso() {
        const now = new Date();
        const offset = now.getTimezoneOffset();
        return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    async function fetchJson(url, options) {
        const res = await fetch(url, options);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((json.error && json.error.message) || 'Помилка запиту');
        return json;
    }

    async function renderShiftCard(shift, userById, allUsers) {
        let assignments = [];
        try {
            const res = await fetchJson(`${API_SCHEDULE}?shift_id=${shift.shift_id}`);
            assignments = (res.data || []).filter((r) => r.status !== 'Completed');
        } catch (err) {
            assignments = [];
        }

        const assignedCount = assignments.length;
        const maxPeople = shift.max_people;
        const full = assignedCount >= maxPeople;

        const peopleTags =
            assignments
                .map((a) => {
                    const user = userById[a.user_id];
                    const name = user ? escapeHtml(user.name) : 'Невідомо';
                    const replacement = a.status === 'Replacement' ? ' (заміна)' : '';
                    return `<span class="person-tag">${name}${replacement}</span>`;
                })
                .join('') || '<span class="person-tag empty">Ще нікого не призначено</span>';

        const assignedIds = assignments.map((a) => a.user_id);
        const availableUsers = allUsers.filter((u) => !assignedIds.includes(u.user_id));
        const options = availableUsers
            .map((u) => `<option value="${u.user_id}">${escapeHtml(u.name)}</option>`)
            .join('');

        const icon = SERVICE_ICONS[shift.service_type] || 'calendar';
        const iconClass = SERVICE_CLASSES[shift.service_type] || 'warehouse';

        return `
            <div class="card monitor-card" data-shift-id="${shift.shift_id}">
                <div class="monitor-header">
                    <div class="service-icon ${iconClass}">
                        <i data-lucide="${icon}"></i>
                    </div>
                    <span class="badge ${full ? 'success' : 'warning'}">
                        ${full ? 'Укомплектовано' : 'Потрібні люди'}
                    </span>
                </div>

                <h3>${escapeHtml(shift.service_type)}</h3>
                <h2>${escapeHtml(shift.time_start)}–${escapeHtml(shift.time_end)}</h2>
                <p>${assignedCount} / ${maxPeople}${full ? '' : ` · Потрібно ще ${maxPeople - assignedCount}`}</p>

                <div class="assigned-people">${peopleTags}</div>

                ${
                    availableUsers.length
                        ? `<div class="assign-row">
                            <select class="assign-select">${options}</select>
                            <button type="button" class="assign-btn">Призначити</button>
                        </div>`
                        : ''
                }
            </div>
        `;
    }

    async function loadShifts() {
        shiftsContainer.innerHTML = '<p class="people-empty">Завантаження...</p>';

        try {
            const [shiftsRes, usersRes] = await Promise.all([
                fetchJson(`${API_SHIFTS}?date=${dateInput.value}`),
                fetchJson(API_USERS),
            ]);

            const shifts = shiftsRes.data || [];
            const users = usersRes.data || [];
            const userById = Object.fromEntries(users.map((u) => [u.user_id, u]));

            if (!shifts.length) {
                shiftsContainer.innerHTML = '<p class="people-empty">На цю дату змін немає.</p>';
                return;
            }

            const cards = await Promise.all(shifts.map((s) => renderShiftCard(s, userById, users)));
            shiftsContainer.innerHTML = cards.join('');
            if (window.lucide) lucide.createIcons();
        } catch (err) {
            shiftsContainer.innerHTML = '<p class="people-empty">Не вдалося завантажити зміни.</p>';
        }
    }

    shiftsContainer.addEventListener('click', async (event) => {
        const btn = event.target.closest('.assign-btn');
        if (!btn) return;

        const card = btn.closest('.monitor-card');
        const select = card.querySelector('.assign-select');
        const userId = select.value;
        if (!userId) return;

        btn.disabled = true;
        try {
            await fetchJson(API_SCHEDULE, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ shift_id: card.dataset.shiftId, user_id: userId }),
            });
            loadShifts();
        } catch (err) {
            alert(err.message);
            btn.disabled = false;
        }
    });

    dateInput.value = todayIso();
    dateInput.addEventListener('change', loadShifts);

    addShiftBtn.addEventListener('click', () => {
        shiftForm.classList.toggle('hidden');
    });

    shiftFormCancel.addEventListener('click', () => {
        shiftForm.classList.add('hidden');
        shiftForm.reset();
    });

    shiftForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const payload = {
            date: dateInput.value,
            time_start: document.getElementById('shift-time-start').value,
            time_end: document.getElementById('shift-time-end').value,
            service_type: document.getElementById('shift-service-type').value,
            min_people: Number(document.getElementById('shift-min-people').value),
            max_people: Number(document.getElementById('shift-max-people').value),
        };

        try {
            await fetchJson(API_SHIFTS, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            shiftForm.reset();
            shiftForm.classList.add('hidden');
            loadShifts();
        } catch (err) {
            alert(err.message);
        }
    });

    loadShifts();
})();
