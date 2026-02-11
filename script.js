// ============================================================
//  KANBAN BOARD — Covers 12 Key Interview Topics
//  1. localStorage load (getItem + JSON.parse)
//  2. Event Delegation (single listener on parent)
//  3. Responsive Design (handled in CSS)
//  4. Inline Editing (contentEditable)
//  5. data-* attributes (data-id on each card)
//  6. Array methods (map, filter, find)
//  7. Destructuring
//  8. Template Literals
//  9. Error Handling (try/catch)
// 10. Accessibility (aria-*, keyboard nav — in HTML + JS)
// 11. CSS Grid (handled in CSS)
// 12. Positioned delete button (handled in CSS + created in JS)
// ============================================================

let draggedItem = null;
let cardIdCounter = 0; // For unique data-id values (#5)

// ========================
// UTILITY: Generate unique ID (#5 data-* attributes)
// ========================
function generateId() {
    return `card-${Date.now()}-${cardIdCounter++}`;
}

// ========================
// #9 — ERROR HANDLING: Safe localStorage wrappers
// ========================
function saveBoard() {
    try {
        // #6 — Array method: map to build task arrays
        // #7 — Destructuring: { id, dataset }
        const boardData = {};
        document.querySelectorAll('.column').forEach(column => {
            const { id: columnId } = column;  // #7 destructuring
            const cards = [...column.querySelectorAll('.card')];
            boardData[columnId] = cards.map(card => ({   // #6 map
                text: card.querySelector('.card-text').innerText,
                id: card.dataset.id                       // #5 data-*
            }));
        });
        localStorage.setItem('kanbanData', JSON.stringify(boardData));
    } catch (error) {
        console.error('Failed to save board:', error);   // #9 try/catch
    }
    updateAllCounters();
}

// ========================
// #1 — LOAD BOARD from localStorage
// ========================
function loadBoard() {
    try {
        const raw = localStorage.getItem('kanbanData');
        if (!raw) return;

        const boardData = JSON.parse(raw);

        // #7 — Destructuring: [columnId, tasks]
        Object.entries(boardData).forEach(([columnId, tasks]) => {
            const column = document.getElementById(columnId);
            if (!column) return;
            const taskList = column.querySelector('.task-list');

            // #6 — Array method: filter out empty/corrupt entries
            tasks
                .filter(task => task && task.text && task.text.trim() !== '')
                .forEach(task => {
                    const card = createCard(task.text, task.id);
                    taskList.appendChild(card);
                });
        });
    } catch (error) {
        console.error('Failed to load board:', error);   // #9 try/catch
    }
    updateAllCounters();
    updateAllEmptyMessages();
}

// ========================
// #8 — TEMPLATE LITERALS + #5 data-* + #12 Delete Button
// ========================
function createCard(text, id = null) {
    const cardId = id || generateId();

    // #8 — Template literal to build inner HTML
    const card = document.createElement('div');
    card.classList.add('card');
    card.setAttribute('draggable', 'true');
    card.setAttribute('role', 'option');                  // #10 accessibility
    card.setAttribute('aria-label', `Task: ${text}`);     // #10
    card.setAttribute('tabindex', '0');                    // #10 keyboard nav
    card.dataset.id = cardId;                             // #5 data-*

    // #8 — Template literal
    card.innerHTML = `
        <span class="card-text">${text}</span>
        <button class="delete-btn" aria-label="Delete task: ${text}" title="Delete">×</button>
    `;

    return card;
}

// ========================
// DRAG & DROP LOGIC
// ========================
function handleDragStart(card) {
    draggedItem = card;
    document.querySelectorAll('.task-list').forEach(list => {
        list.classList.add('dragging-active');
    });
    setTimeout(() => card.style.display = 'none', 0);
}

function handleDragEnd() {
    document.querySelectorAll('.task-list').forEach(list => {
        list.classList.remove('dragging-active');
    });
    setTimeout(() => {
        if (draggedItem) draggedItem.style.display = 'block';
        draggedItem = null;
    }, 0);
}

// ========================
// #4 — INLINE EDITING with contentEditable
// ========================
function startEditing(card) {
    const cardText = card.querySelector('.card-text');
    if (!cardText) return;

    cardText.contentEditable = 'true';
    cardText.focus();
    card.classList.add('editing');
    card.setAttribute('draggable', 'false'); // Disable drag while editing

    // Select all text for easy replacement
    const range = document.createRange();
    range.selectNodeContents(cardText);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function finishEdit() {
        cardText.contentEditable = 'false';
        card.classList.remove('editing');
        card.setAttribute('draggable', 'true');

        // #6 — trim + empty check
        if (cardText.innerText.trim() === '') {
            card.remove();
        }

        // Update aria-label
        card.setAttribute('aria-label', `Task: ${cardText.innerText}`);
        saveBoard();
    }

    cardText.addEventListener('blur', finishEdit, { once: true });
    cardText.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            cardText.blur();
        }
        if (e.key === 'Escape') {
            cardText.blur();
        }
    });
}

// ========================
// COUNTER & EMPTY STATE HELPERS
// ========================
function updateColumnCounter(column) {
    const count = column.querySelectorAll('.card').length;
    const badge = column.querySelector('.task-count');
    if (badge) badge.textContent = count;
}

function updateAllCounters() {
    document.querySelectorAll('.column').forEach(updateColumnCounter);
}

function updateEmptyMessage(taskList) {
    const hasCards = taskList.querySelector('.card') !== null;
    let emptyMsg = taskList.querySelector('.empty-msg');

    if (hasCards && emptyMsg) {
        emptyMsg.remove();
    } else if (!hasCards && !emptyMsg) {
        emptyMsg = document.createElement('p');
        emptyMsg.classList.add('empty-msg');
        emptyMsg.textContent = 'No tasks yet';
        taskList.appendChild(emptyMsg);
    }
}

function updateAllEmptyMessages() {
    document.querySelectorAll('.task-list').forEach(updateEmptyMessage);
}

// ========================
// #2 — EVENT DELEGATION: One listener on each .task-list
//       Handles: delete click, card click (edit), drag events
// ========================
document.querySelectorAll('.task-list').forEach(taskList => {

    // --- Click delegation (#2) ---
    taskList.addEventListener('click', (e) => {
        const { target } = e;  // #7 destructuring

        // If the × delete button was clicked (#12)
        if (target.classList.contains('delete-btn')) {
            const card = target.closest('.card');
            if (card && confirm('Delete this task?')) {
                card.remove();
                saveBoard();
                updateEmptyMessage(taskList);
            }
            return;
        }

        // If a card (or its text) was clicked → start editing (#4)
        const card = target.closest('.card');
        if (card && !card.classList.contains('editing')) {
            startEditing(card);
        }
    });

    // --- Drag events (delegated from task-list) ---
    taskList.addEventListener('dragstart', (e) => {
        const card = e.target.closest('.card');
        if (card) handleDragStart(card);
    });

    taskList.addEventListener('dragend', (e) => {
        const card = e.target.closest('.card');
        if (card) handleDragEnd();
    });

    // --- Drop zone listeners ---
    taskList.addEventListener('dragover', (e) => {
        e.preventDefault(); // VITAL: allows dropping
        taskList.classList.add('drag-over-active');
    });

    taskList.addEventListener('dragleave', () => {
        taskList.classList.remove('drag-over-active');
    });

    taskList.addEventListener('drop', () => {
        taskList.classList.remove('drag-over-active');
        if (draggedItem) {
            taskList.appendChild(draggedItem);
            saveBoard();
            updateAllEmptyMessages();
        }
    });
});

// ========================
// #10 — KEYBOARD NAVIGATION (accessibility)
// ========================
document.addEventListener('keydown', (e) => {
    const { key, target } = e;  // #7 destructuring

    // If a card is focused and Enter is pressed → start editing
    if (key === 'Enter' && target.classList.contains('card') && !target.classList.contains('editing')) {
        e.preventDefault();
        startEditing(target);
    }

    // If a card is focused and Delete/Backspace → delete it
    if ((key === 'Delete' || key === 'Backspace') && target.classList.contains('card') && !target.classList.contains('editing')) {
        e.preventDefault();
        if (confirm('Delete this task?')) {
            const taskList = target.closest('.task-list');
            target.remove();
            saveBoard();
            updateEmptyMessage(taskList);
        }
    }
});

// ========================
// ADD BUTTON LISTENERS
// ========================
const addBtns = document.querySelectorAll('.add-btn');

addBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        const taskText = prompt("What's the new task?");

        // #6 — filter-style check: only non-empty strings
        if (taskText && taskText.trim() !== '') {
            const { parentElement: parentColumn } = btn;  // #7 destructuring
            const targetList = parentColumn.querySelector('.task-list');

            const newCard = createCard(taskText.trim());
            targetList.appendChild(newCard);

            saveBoard();
            updateEmptyMessage(targetList);
        }
    });
});

// ========================
// CLEAR ALL BUTTON
// ========================
document.getElementById('clear-all-btn').addEventListener('click', () => {
    if (!confirm('Are you sure you want to delete ALL tasks?')) return;

    document.querySelectorAll('.card').forEach(card => card.remove());
    saveBoard();
    updateAllEmptyMessages();
});

// ========================
// INIT: Load board on page load (#1)
// ========================
loadBoard();


