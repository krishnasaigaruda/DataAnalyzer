/* ============================================
   DataOpener — Table Engine (Spreadsheet Style)
   ============================================ */

const Table = {

    state: {
        page: 1,
        pageSize: 5000,
        sortCol: null,
        sortDir: 'asc',
        search: '',
    },

    // Convert column index to spreadsheet letter (0→A, 1→B, ..., 25→Z, 26→AA)
    colLetter(i) {
        let s = '';
        i++;
        while (i > 0) {
            i--;
            s = String.fromCharCode(65 + (i % 26)) + s;
            i = Math.floor(i / 26);
        }
        return s;
    },

    init() {
        this.state.page = 1;
        this.state.sortCol = null;
        this.state.sortDir = 'asc';
        this.state.search = '';
        document.getElementById('searchInput').value = '';
    },

    getFilteredData(data) {
        const q = this.state.search.toLowerCase().trim();
        if (!q) return data;
        return data.filter(row =>
            Object.values(row).some(v =>
                v !== null && v !== undefined && String(v).toLowerCase().includes(q)
            )
        );
    },

    getSortedData(data) {
        const { sortCol, sortDir } = this.state;
        if (!sortCol) return data;
        const sorted = [...data].sort((a, b) => {
            let va = a[sortCol], vb = b[sortCol];
            if (va == null) return 1;
            if (vb == null) return -1;
            if (typeof va === 'number' && typeof vb === 'number') return va - vb;
            return String(va).localeCompare(String(vb), undefined, { numeric: true });
        });
        return sortDir === 'desc' ? sorted.reverse() : sorted;
    },

    getPage(data) {
        const start = (this.state.page - 1) * this.state.pageSize;
        return data.slice(start, start + this.state.pageSize);
    },

    isNumeric(val) {
        return typeof val === 'number' || (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val)));
    },

    render(data, columns) {
        let filtered = this.getFilteredData(data);
        let sorted = this.getSortedData(filtered);
        let page = this.getPage(sorted);
        const startRow = (this.state.page - 1) * this.state.pageSize;

        this.renderHead(columns);
        this.renderBody(page, columns, startRow);
        this.renderPagination(sorted.length);
    },

    renderHead(columns) {
        const thead = document.getElementById('tableHead');
        const { sortCol, sortDir } = this.state;

        // Two header rows: letter row + column name row
        let letterRow = '<tr class="letter-row"><th class="row-num-header"></th>';
        let nameRow = '<tr class="name-row"><th class="row-num-header">#</th>';

        columns.forEach((col, idx) => {
            const letter = this.colLetter(idx);
            const isSorted = sortCol === col;
            const arrow = isSorted ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';

            letterRow += `<th class="col-letter${isSorted ? ' sorted' : ''}" data-col="${col}">${letter}</th>`;
            nameRow += `<th class="col-name${isSorted ? ' sorted' : ''}" data-col="${col}">
                ${this.escapeHtml(col)}<span class="sort-arrow">${arrow}</span>
            </th>`;
        });

        letterRow += '</tr>';
        nameRow += '</tr>';
        thead.innerHTML = letterRow + nameRow;
    },

    renderBody(rows, columns, startRow) {
        const tbody = document.getElementById('tableBody');
        if (rows.length === 0) {
            tbody.innerHTML = `<tr><td colspan="${columns.length + 1}" style="text-align:center;padding:40px;color:var(--text-3)">No matching rows</td></tr>`;
            return;
        }
        tbody.innerHTML = rows.map((row, idx) => {
            const rowNum = startRow + idx + 1;
            return '<tr>' +
                `<td class="row-num">${rowNum}</td>` +
                columns.map(col => {
                    const val = row[col];
                    const isEmpty = val === null || val === undefined || val === '';
                    const display = isEmpty ? '' : String(val);
                    const isNum = !isEmpty && this.isNumeric(val);
                    // Use &nbsp; for empty cells so they keep their height/borders
                    return `<td class="${isNum ? 'numeric' : ''}" title="${this.escapeHtml(display)}">${isEmpty ? '&nbsp;' : this.escapeHtml(display)}</td>`;
                }).join('') +
            '</tr>';
        }).join('');
    },

    renderPagination(total) {
        const pg = document.getElementById('pagination');
        const { page, pageSize } = this.state;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const start = Math.min((page - 1) * pageSize + 1, total);
        const end = Math.min(page * pageSize, total);

        pg.innerHTML = `
            <button ${page <= 1 ? 'disabled' : ''} data-pg="prev">‹</button>
            <span class="page-info">${start}–${end} of ${total.toLocaleString()}</span>
            <button ${page >= totalPages ? 'disabled' : ''} data-pg="next">›</button>
        `;
    },

    handleSort(col) {
        if (this.state.sortCol === col) {
            this.state.sortDir = this.state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
            this.state.sortCol = col;
            this.state.sortDir = 'asc';
        }
        this.state.page = 1;
    },

    handleSearch(query) {
        this.state.search = query;
        this.state.page = 1;
    },

    handlePage(dir) {
        if (dir === 'prev' && this.state.page > 1) this.state.page--;
        if (dir === 'next') this.state.page++;
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },
};
