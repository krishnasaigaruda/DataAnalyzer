/* ============================================
   DataOpener — Main Application
   ============================================ */

(function () {
    'use strict';

    // ==================== STATE ====================
    const state = {
        files: [],
        activeFileId: null,
        view: 'table',
        editMode: false,
        chart: {
            type: 'bar',
            xCol: null,
            yCols: [],
            labelCol: null,
            valueCol: null,
            openCol: null,
            highCol: null,
            lowCol: null,
            closeCol: null,
            sizeCol: null,
            parentCol: null,
            zCol: null,
            title: '',
            schemeIndex: 0,
        },
    };

    // ==================== VIEW DEFINITIONS ====================
    // All views with their icons — ordering is determined dynamically per file
    const viewDefs = {
        table:     { label: 'Table',      icon: '<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><line x1="3" y1="9" x2="21" y2="9" stroke="currentColor" stroke-width="2"/><line x1="3" y1="15" x2="21" y2="15" stroke="currentColor" stroke-width="2"/><line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" stroke-width="2"/>' },
        chart:     { label: 'Chart',      icon: '<line x1="18" y1="20" x2="18" y2="10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="20" x2="12" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="20" x2="6" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
        raw:       { label: 'Raw',        icon: '<polyline points="4 7 4 4 20 4 20 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="9" y1="20" x2="15" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
        stats:     { label: 'Statistics', icon: '<path d="M3 3v18h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="13" r="2" fill="currentColor"/><circle cx="14" cy="8" r="2" fill="currentColor"/><circle cx="18" cy="11" r="2" fill="currentColor"/>' },
        columns:   { label: 'Columns',   icon: '<rect x="3" y="3" width="7" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>' },
        json:      { label: 'JSON',      icon: '<path d="M8 3H6a2 2 0 00-2 2v2m0 6v2a2 2 0 002 2h2m8-14h2a2 2 0 012 2v2m0 6v2a2 2 0 01-2 2h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
        cards:     { label: 'Cards',     icon: '<rect x="3" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="13" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>' },
        transpose: { label: 'Transpose', icon: '<path d="M3 6h18M3 12h12M3 18h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 15l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
        summary:   { label: 'Summary',   icon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16" r="1" fill="currentColor"/>' },
        gallery:   { label: 'Gallery',   icon: '<rect x="2" y="2" width="20" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="2" fill="currentColor"/><path d="M21 15l-5-5L5 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    };

    // ==================== SMART VIEW CLASSIFIER ====================
    // Analyzes the actual data shape to rank views — never checks file extension

    function classifyFileViews(file) {
        if (!file) return Object.keys(viewDefs);

        const cols = file.columns || [];
        const rows = file.data || [];
        const colCount = cols.length;
        const rowCount = rows.length;
        const hasRaw = !!file.rawText;
        const raw = file.rawText || '';
        const structured = colCount > 0 && rowCount > 0;

        // --- Detect what kind of data this actually is ---

        // Text parser produces exactly ['line','content'] — that's not real structure
        const isPseudoTabular = colCount === 2 &&
            cols.includes('line') && cols.includes('content');

        // Config parser produces ['section','key','value'] or ['key','value']
        const isConfig = structured && cols.includes('key') && cols.includes('value') && colCount <= 3;

        // Real tabular = structured, NOT pseudo-tabular, NOT just key-value config, 3+ cols
        const isRealTabular = structured && !isPseudoTabular && !isConfig && colCount >= 2;

        // Numeric column detection
        const numCols = structured ? cols.filter(col =>
            rows.slice(0, 30).some(r => {
                const v = r[col];
                return typeof v === 'number' || (v !== '' && v !== null && v !== undefined && !isNaN(Number(v)));
            })
        ) : [];
        const numRatio = colCount > 0 ? numCols.length / colCount : 0;
        const hasNumbers = numCols.length >= 1;

        // Raw text analysis
        const looksLikeJSON = hasRaw && /^\s*[\[{]/.test(raw);
        const looksLikeXML = hasRaw && /^\s*</.test(raw);
        const looksLikeYAML = hasRaw && /^[\w-]+\s*:/.test(raw) && !looksLikeJSON;

        // Score map
        const s = {};

        // ---- TABLE: real tabular data with meaningful columns ----
        if (isRealTabular)         s.table = 200;
        else if (isConfig)         s.table = 60;
        else if (isPseudoTabular)  s.table = 20;
        else                       s.table = 5;

        // ---- CHART: needs real numeric tabular data ----
        if (isRealTabular && hasNumbers)  s.chart = 180 + numRatio * 20;
        else if (isRealTabular)           s.chart = 80;
        else                              s.chart = 0;

        // ---- RAW: plain text, code, logs, unstructured content ----
        if (isPseudoTabular)       s.raw = 250;  // text parsed as lines = raw is best
        else if (!structured)      s.raw = 250;  // completely unstructured
        else if (hasRaw)           s.raw = 30;   // available but not primary
        else                       s.raw = 0;

        // ---- JSON: data that came from or looks like JSON ----
        if (looksLikeJSON)         s.json = 240;
        else if (structured)       s.json = 25;
        else                       s.json = 15;

        // ---- STATS: wide numeric tables ----
        if (isRealTabular && numCols.length >= 2)  s.stats = 120 + numRatio * 30;
        else if (isRealTabular)                     s.stats = 60;
        else                                        s.stats = 0;

        // ---- COLUMNS: schema inspection, useful for many columns ----
        if (isRealTabular && colCount >= 6)   s.columns = 90;
        else if (isRealTabular)               s.columns = 50;
        else if (isConfig)                    s.columns = 40;
        else                                  s.columns = 0;

        // ---- CARDS: records with multiple fields ----
        if (isRealTabular && rowCount <= 200 && colCount >= 3)  s.cards = 100;
        else if (isRealTabular)                                  s.cards = 40;
        else                                                     s.cards = 0;

        // ---- TRANSPOSE: more columns than rows ----
        if (isRealTabular && colCount > rowCount)  s.transpose = 110;
        else if (isRealTabular)                     s.transpose = 30;
        else                                        s.transpose = 0;

        // ---- SUMMARY: always useful as overview ----
        if (isRealTabular)         s.summary = 70;
        else if (isPseudoTabular)  s.summary = 100; // good for text files
        else if (hasRaw)           s.summary = 80;
        else                       s.summary = 40;

        // ---- GALLERY: small visual datasets ----
        if (isRealTabular && rowCount <= 100 && colCount >= 2)  s.gallery = 60;
        else if (isRealTabular)                                  s.gallery = 20;
        else                                                     s.gallery = 0;

        // --- All views always available, just sorted by score ---
        const all = Object.keys(viewDefs);
        all.sort((a, b) => (s[b] || 0) - (s[a] || 0));
        return all;
    }

    // ==================== HELPERS ====================

    function getActiveFile() {
        return state.files.find(f => f.id === state.activeFileId);
    }

    function toast(msg, type) {
        const container = document.getElementById('toastContainer');
        const el = document.createElement('div');
        el.className = `toast ${type || 'success'}`;
        el.textContent = msg;
        container.appendChild(el);
        setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, 2800);
    }

    function isStructured(file) {
        return file && file.columns && file.columns.length > 0 && file.data.length > 0;
    }

    function getNumericColumns(file) {
        if (!file || !file.data.length) return [];
        return file.columns.filter(col =>
            file.data.slice(0, 20).some(r => typeof r[col] === 'number' || (!isNaN(Number(r[col])) && r[col] !== '' && r[col] !== null))
        );
    }

    // ==================== FILE MANAGEMENT ====================

    async function importFiles(fileList) {
        for (const file of fileList) {
            try {
                const parsed = await Parsers.parseFile(file);
                state.files.push(parsed);
                toast(`Imported ${parsed.name} — ${parsed.rows.toLocaleString()} rows`, 'success');
            } catch (e) {
                toast(`Failed to parse ${file.name}`, 'error');
                console.error(e);
            }
        }
        if (state.files.length > 0 && !state.activeFileId) {
            state.activeFileId = state.files[0].id;
            const ranked = classifyFileViews(state.files[0]);
            state.view = ranked[0] || 'table';
        }
        renderAll();
    }

    function removeFile(id) {
        state.files = state.files.filter(f => f.id !== id);
        if (state.activeFileId === id) {
            state.activeFileId = state.files.length > 0 ? state.files[0].id : null;
        }
        renderAll();
    }

    function selectFile(id) {
        state.activeFileId = id;
        // Auto-select the best view for this file
        const file = state.files.find(f => f.id === id);
        const ranked = classifyFileViews(file);
        state.view = ranked[0] || 'table';
        renderAll();
    }

    // ==================== RENDER ====================

    function renderAll() {
        renderSidebar();
        renderWorkspace();
    }

    function renderSidebar() {
        const list = document.getElementById('fileList');
        const count = document.getElementById('fileCount');
        const empty = document.getElementById('fileListEmpty');

        count.textContent = state.files.length;

        if (state.files.length === 0) {
            empty.style.display = '';
            list.querySelectorAll('.file-item').forEach(el => el.remove());
            return;
        }

        empty.style.display = 'none';

        // Remove old items
        list.querySelectorAll('.file-item').forEach(el => el.remove());

        state.files.forEach(f => {
            const el = document.createElement('div');
            el.className = `file-item${f.id === state.activeFileId ? ' active' : ''}`;
            el.dataset.id = f.id;

            const typeLabel = f.type === 'excel' ? 'XLS' : f.type.toUpperCase();
            const typeClass = f.type;

            el.innerHTML = `
                <div class="file-icon ${typeClass}">${typeLabel}</div>
                <div class="file-info">
                    <div class="file-name" title="${f.name}">${f.name}</div>
                    <div class="file-details">${f.rows.toLocaleString()} rows · ${f.columns.length} cols · ${Parsers.formatSize(f.size)}</div>
                </div>
                <button class="file-delete" data-delete="${f.id}" title="Remove file">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
            `;
            list.appendChild(el);
        });
    }

    function renderWorkspace() {
        const emptyState = document.getElementById('emptyState');
        const workspace = document.getElementById('workspace');
        const file = getActiveFile();

        if (!file) {
            emptyState.style.display = '';
            workspace.style.display = 'none';
            return;
        }

        emptyState.style.display = 'none';
        workspace.style.display = '';

        // File meta + edit button
        const metaEl = document.getElementById('fileMeta');
        metaEl.innerHTML = `${file.rows.toLocaleString()} rows · ${file.columns.length} columns · ${Parsers.formatSize(file.size)}
            <button class="edit-toggle ${state.editMode ? 'active' : ''}" id="editToggle" title="${state.editMode ? 'Exit edit mode' : 'Edit mode'}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17 3a2.85 2.85 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                </svg>
            </button>`;

        // Edit banner
        let banner = document.getElementById('editBanner');
        if (state.editMode) {
            if (!banner) {
                banner = document.createElement('div');
                banner.id = 'editBanner';
                banner.className = 'edit-banner';
                banner.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 3a2.85 2.85 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> Edit Mode — changes will be included when you export <span class="edit-banner-esc">ESC to exit</span>';
                document.getElementById('workspace').prepend(banner);
            }
        } else if (banner) {
            banner.remove();
        }

        renderViewTabs();
        renderActiveView();
    }

    function renderViewTabs() {
        const file = getActiveFile();
        const tabsContainer = document.querySelector('.view-tabs');
        tabsContainer.innerHTML = '';

        let orderedIds;
        if (state.editMode) {
            // Edit mode: only raw, json, and table (table only for tabular formats)
            const isSpreadsheet = file && ['csv', 'tsv', 'excel'].includes(file.type);
            orderedIds = ['raw', 'json'];
            if (isSpreadsheet) orderedIds.unshift('table');
        } else {
            orderedIds = classifyFileViews(file);
        }

        orderedIds.forEach(id => {
            const def = viewDefs[id];
            if (!def) return;
            const btn = document.createElement('button');
            btn.className = `vtab${state.view === id ? ' active' : ''}`;
            btn.dataset.view = id;
            btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">${def.icon}</svg>${def.label}`;
            tabsContainer.appendChild(btn);
        });
    }

    function renderActiveView() {
        const file = getActiveFile();
        if (!file) return;

        // Hide all panels
        document.querySelectorAll('.view-panel').forEach(p => p.style.display = 'none');

        switch (state.view) {
            case 'table': {
                document.getElementById('tableView').style.display = '';
                Table.init();
                // For pseudo-tabular (text parsed as line/content), hide 'line' col
                const isPseudo = file.columns.length === 2 &&
                    file.columns.includes('line') && file.columns.includes('content');
                const tableCols = isPseudo ? ['content'] : file.columns;
                Table.render(file.data, tableCols);
                if (state.editMode) makeTableEditable(file);
                break;
            }
            case 'chart':
                document.getElementById('chartView').style.display = '';
                autoSelectChartAxes(file);
                renderChartTypeBar();
                renderChartConfig();
                renderChart();
                break;
            case 'raw':
                renderRawView(file);
                break;
            case 'stats':
                renderStatsView(file);
                break;
            case 'columns':
                renderColumnsView(file);
                break;
            case 'json':
                renderJSONView(file);
                break;
            case 'cards':
                renderCardsView(file);
                break;
            case 'transpose':
                renderTransposeView(file);
                break;
            case 'summary':
                renderSummaryView(file);
                break;
            case 'gallery':
                renderGalleryView(file);
                break;
        }
    }

    // ==================== RAW VIEW ====================

    function renderRawView(file) {
        let panel = document.getElementById('rawView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'rawView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';
        const raw = file.rawText || JSON.stringify(file.data, null, 2);

        if (state.editMode) {
            panel.innerHTML = `
                <div class="raw-toolbar">
                    <span class="raw-info">Editing — ${raw.split('\n').length.toLocaleString()} lines</span>
                </div>
                <textarea class="edit-textarea" id="rawEditor">${escapeHtml(raw)}</textarea>
            `;
            const editor = document.getElementById('rawEditor');
            editor.addEventListener('input', () => { file.rawText = editor.value; });
        } else {
            const lines = raw.split('\n');
            const numbered = lines.slice(0, 5000).map((line, i) =>
                `<span class="raw-linenum">${i + 1}</span>${escapeHtml(line)}`
            ).join('\n');
            panel.innerHTML = `
                <div class="raw-toolbar">
                    <span class="raw-info">${lines.length.toLocaleString()} lines · ${Parsers.formatSize(file.size)}</span>
                    <button class="raw-copy-btn" onclick="navigator.clipboard.writeText(document.querySelector('.raw-content pre').textContent).then(()=>App.toast('Copied!','success'))">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                        Copy
                    </button>
                </div>
                <div class="raw-content"><pre>${numbered}${lines.length > 5000 ? '\n\n... truncated ...' : ''}</pre></div>
            `;
        }
    }

    // ==================== STATS VIEW ====================

    function renderStatsView(file) {
        let panel = document.getElementById('statsView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'statsView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        const numCols = getNumericColumns(file);
        let html = '<div class="stats-grid">';

        file.columns.forEach(col => {
            const values = file.data.map(r => r[col]).filter(v => v !== null && v !== undefined && v !== '');
            const isNum = numCols.includes(col);
            let stats = {};

            stats.count = values.length;
            stats.missing = file.data.length - values.length;
            stats.unique = new Set(values.map(String)).size;

            if (isNum) {
                const nums = values.map(Number).filter(n => !isNaN(n));
                if (nums.length > 0) {
                    nums.sort((a, b) => a - b);
                    stats.min = nums[0];
                    stats.max = nums[nums.length - 1];
                    stats.mean = nums.reduce((a, b) => a + b, 0) / nums.length;
                    stats.median = nums.length % 2 === 0
                        ? (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2
                        : nums[Math.floor(nums.length / 2)];
                    const variance = nums.reduce((sum, n) => sum + Math.pow(n - stats.mean, 2), 0) / nums.length;
                    stats.stddev = Math.sqrt(variance);
                    stats.sum = nums.reduce((a, b) => a + b, 0);
                }
            } else {
                // Top 3 values for non-numeric
                const freq = {};
                values.forEach(v => { freq[String(v)] = (freq[String(v)] || 0) + 1; });
                stats.topValues = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 3);
            }

            html += `
                <div class="stat-card">
                    <div class="stat-header">
                        <span class="stat-name">${escapeHtml(col)}</span>
                        <span class="stat-type ${isNum ? 'numeric' : 'text'}">${isNum ? 'Numeric' : 'Text'}</span>
                    </div>
                    <div class="stat-body">
                        <div class="stat-row"><span>Count</span><span>${stats.count.toLocaleString()}</span></div>
                        <div class="stat-row"><span>Missing</span><span>${stats.missing}</span></div>
                        <div class="stat-row"><span>Unique</span><span>${stats.unique.toLocaleString()}</span></div>
                        ${isNum && stats.min !== undefined ? `
                            <div class="stat-row"><span>Min</span><span>${formatNumber(stats.min)}</span></div>
                            <div class="stat-row"><span>Max</span><span>${formatNumber(stats.max)}</span></div>
                            <div class="stat-row"><span>Mean</span><span>${formatNumber(stats.mean)}</span></div>
                            <div class="stat-row"><span>Median</span><span>${formatNumber(stats.median)}</span></div>
                            <div class="stat-row"><span>Std Dev</span><span>${formatNumber(stats.stddev)}</span></div>
                            <div class="stat-row"><span>Sum</span><span>${formatNumber(stats.sum)}</span></div>
                        ` : ''}
                        ${!isNum && stats.topValues ? `
                            <div class="stat-row-label">Top values</div>
                            ${stats.topValues.map(([v, c]) => `<div class="stat-row"><span class="stat-val">${escapeHtml(v)}</span><span>${c}</span></div>`).join('')}
                        ` : ''}
                    </div>
                </div>
            `;
        });

        html += '</div>';
        panel.innerHTML = html;
    }

    // ==================== COLUMNS VIEW ====================

    function renderColumnsView(file) {
        let panel = document.getElementById('columnsView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'columnsView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        const numCols = getNumericColumns(file);
        let html = '<div class="columns-list">';

        file.columns.forEach((col, idx) => {
            const isNum = numCols.includes(col);
            const sample = file.data.slice(0, 5).map(r => r[col]).filter(v => v !== null && v !== undefined);
            const unique = new Set(file.data.map(r => String(r[col]))).size;
            const nullCount = file.data.filter(r => r[col] === null || r[col] === undefined || r[col] === '').length;

            html += `
                <div class="column-card">
                    <div class="column-idx">${idx + 1}</div>
                    <div class="column-info">
                        <div class="column-name">${escapeHtml(col)}</div>
                        <div class="column-meta">
                            <span class="col-badge ${isNum ? 'numeric' : 'text'}">${isNum ? 'Number' : 'Text'}</span>
                            <span>${unique} unique</span>
                            <span>${nullCount} null</span>
                        </div>
                        <div class="column-sample">
                            ${sample.map(v => `<span class="sample-val">${escapeHtml(String(v))}</span>`).join('')}
                        </div>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        panel.innerHTML = html;
    }

    // ==================== JSON VIEW ====================

    function renderJSONView(file) {
        let panel = document.getElementById('jsonView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'jsonView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        if (state.editMode) {
            const jsonStr = JSON.stringify(file.data, null, 2);
            panel.innerHTML = `
                <div class="raw-toolbar">
                    <span class="raw-info">Editing JSON — ${file.data.length} records</span>
                </div>
                <textarea class="edit-textarea" id="jsonEditor">${escapeHtml(jsonStr)}</textarea>
            `;
            const editor = document.getElementById('jsonEditor');
            editor.addEventListener('input', () => {
                try {
                    const parsed = JSON.parse(editor.value);
                    file.data = Array.isArray(parsed) ? parsed : [parsed];
                    file.columns = file.data.length > 0 ? Object.keys(file.data[0]) : [];
                    file.rows = file.data.length;
                    editor.style.borderColor = '';
                } catch (e) {
                    // Invalid JSON while typing, that's okay
                    editor.style.borderColor = 'var(--red)';
                }
            });
        } else {
            const jsonStr = JSON.stringify(file.data.slice(0, 500), null, 2);
            panel.innerHTML = `
                <div class="raw-toolbar">
                    <span class="raw-info">${file.data.length} records${file.data.length > 500 ? ' (showing first 500)' : ''}</span>
                    <button class="raw-copy-btn" onclick="navigator.clipboard.writeText(JSON.stringify(App.getActiveFile().data,null,2)).then(()=>App.toast('Copied!','success'))">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                        Copy All
                    </button>
                </div>
                <div class="raw-content json-highlight"><pre>${syntaxHighlight(jsonStr)}</pre></div>
            `;
        }
    }

    // ==================== CARDS VIEW ====================

    function renderCardsView(file) {
        let panel = document.getElementById('cardsView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'cardsView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        const maxCards = 100;
        const data = file.data.slice(0, maxCards);
        const cols = file.columns;

        let html = `<div class="cards-info">${file.data.length > maxCards ? `Showing first ${maxCards} of ${file.data.length.toLocaleString()} records` : `${data.length} records`}</div><div class="cards-grid">`;

        data.forEach((row, idx) => {
            html += `<div class="data-card"><div class="card-idx">#${idx + 1}</div>`;
            cols.forEach(col => {
                const val = row[col];
                if (val === null || val === undefined || val === '') return;
                html += `<div class="card-field"><span class="card-label">${escapeHtml(col)}</span><span class="card-value">${escapeHtml(String(val))}</span></div>`;
            });
            html += '</div>';
        });

        html += '</div>';
        panel.innerHTML = html;
    }

    // ==================== TRANSPOSE VIEW ====================

    function renderTransposeView(file) {
        let panel = document.getElementById('transposeView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'transposeView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        // Show columns as rows, first N records as columns
        const maxRows = Math.min(20, file.data.length);
        let html = '<div class="table-scroll"><table class="transpose-table"><thead><tr><th>Column</th>';
        for (let i = 0; i < maxRows; i++) html += `<th>Row ${i + 1}</th>`;
        html += '</tr></thead><tbody>';

        file.columns.forEach(col => {
            html += `<tr><td class="transpose-col-name">${escapeHtml(col)}</td>`;
            for (let i = 0; i < maxRows; i++) {
                const val = file.data[i]?.[col];
                html += `<td>${val !== null && val !== undefined ? escapeHtml(String(val)) : '<span class="null-val">null</span>'}</td>`;
            }
            html += '</tr>';
        });

        html += '</tbody></table></div>';
        if (file.data.length > maxRows) {
            html += `<div class="truncation-note">Showing first ${maxRows} of ${file.data.length.toLocaleString()} rows</div>`;
        }
        panel.innerHTML = html;
    }

    // ==================== SUMMARY VIEW ====================

    function renderSummaryView(file) {
        let panel = document.getElementById('summaryView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'summaryView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        const numCols = getNumericColumns(file);
        const textCols = file.columns.filter(c => !numCols.includes(c));

        let html = `<div class="summary-container">
            <div class="summary-section">
                <h3>File Overview</h3>
                <div class="summary-grid">
                    <div class="summary-item" style="grid-column:1/-1"><div class="summary-big">${escapeHtml(file.name)}</div><div class="summary-label">Filename</div></div>
                    <div class="summary-item"><div class="summary-big">${file.type.toUpperCase()}</div><div class="summary-label">File Opened As</div></div>
                    <div class="summary-item"><div class="summary-big">${Parsers.formatSize(file.size)}</div><div class="summary-label">File Size</div></div>
                    <div class="summary-item"><div class="summary-big">${file.rows.toLocaleString()}</div><div class="summary-label">Rows</div></div>
                    <div class="summary-item"><div class="summary-big">${file.columns.length}</div><div class="summary-label">Columns</div></div>
                    <div class="summary-item"><div class="summary-big">${numCols.length}</div><div class="summary-label">Numeric Cols</div></div>
                    <div class="summary-item"><div class="summary-big">${textCols.length}</div><div class="summary-label">Text Cols</div></div>
                </div>
            </div>
            <div class="summary-section">
                <h3>Columns</h3>
                <div class="summary-cols">
                    ${file.columns.map(c => `<span class="summary-col ${numCols.includes(c) ? 'num' : 'txt'}">${escapeHtml(c)}</span>`).join('')}
                </div>
            </div>
            <div class="summary-section">
                <h3>Data Preview</h3>
                <div class="summary-preview">${escapeHtml(JSON.stringify(file.data[0], null, 2))}</div>
            </div>
        </div>`;
        panel.innerHTML = html;
    }

    // ==================== GALLERY VIEW ====================

    function renderGalleryView(file) {
        let panel = document.getElementById('galleryView');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'galleryView';
            panel.className = 'view-panel';
            document.getElementById('workspace').appendChild(panel);
        }
        panel.style.display = '';

        // Show data as large tiles with primary/secondary info
        const primaryCol = file.columns[0];
        const secondaryCol = file.columns[1] || null;
        const maxItems = 60;
        const data = file.data.slice(0, maxItems);
        const colors = Charts.colorSchemes[0];

        let html = `<div class="gallery-grid">`;
        data.forEach((row, i) => {
            const color = colors[i % colors.length];
            const primary = row[primaryCol] ?? '';
            const secondary = secondaryCol ? (row[secondaryCol] ?? '') : '';
            html += `
                <div class="gallery-tile" style="--accent-color: ${color}">
                    <div class="gallery-primary">${escapeHtml(String(primary))}</div>
                    ${secondary ? `<div class="gallery-secondary">${escapeHtml(String(secondary))}</div>` : ''}
                    <div class="gallery-idx">${i + 1}</div>
                </div>
            `;
        });
        html += '</div>';
        if (file.data.length > maxItems) {
            html += `<div class="truncation-note">Showing first ${maxItems} of ${file.data.length.toLocaleString()} records</div>`;
        }
        panel.innerHTML = html;
    }

    // ==================== EDIT MODE ====================

    function toggleEditMode() {
        // If exiting edit mode, flush any pending cell edits first
        if (state.editMode) {
            document.activeElement?.blur();
        }

        state.editMode = !state.editMode;
        if (state.editMode) {
            // Switch to best editable view
            const file = getActiveFile();
            const isSpreadsheet = file && ['csv', 'tsv', 'excel'].includes(file.type);
            if (isSpreadsheet && state.view === 'table') {
                // keep table
            } else if (state.view !== 'raw' && state.view !== 'json') {
                state.view = 'raw';
            }
        }
        renderAll();
    }

    function saveCellToData(td, file) {
        const tbody = document.getElementById('tableBody');
        if (!tbody || !td) return;
        const tr = td.closest('tr');
        if (!tr) return;
        const rowIdx = Array.from(tbody.children).indexOf(tr);
        const colIdx = Array.from(tr.children).indexOf(td) - 1; // -1 for row-num
        // Figure out which columns are displayed (may differ from file.columns for pseudo-tabular)
        const isPseudo = file.columns.length === 2 &&
            file.columns.includes('line') && file.columns.includes('content');
        const displayCols = isPseudo ? ['content'] : file.columns;
        if (rowIdx >= 0 && colIdx >= 0 && file.data[rowIdx]) {
            const col = displayCols[colIdx];
            if (col) {
                const val = td.textContent.trim();
                file.data[rowIdx][col] = (!isNaN(Number(val)) && val !== '') ? Number(val) : val;
            }
        }
    }

    function makeTableEditable(file) {
        const tbody = document.getElementById('tableBody');
        if (!tbody) return;
        const cells = tbody.querySelectorAll('td:not(.row-num)');
        cells.forEach(td => {
            td.contentEditable = 'true';
            // Save on every keystroke so nothing is lost
            td.addEventListener('input', function () {
                saveCellToData(td, file);
            });
        });
    }

    // ==================== CHART RENDERING ====================

    function autoSelectChartAxes(file) {
        if (!file || !file.columns.length) return;
        const numCols = getNumericColumns(file);
        const textCols = file.columns.filter(c => !numCols.includes(c));

        if (!state.chart.xCol || !file.columns.includes(state.chart.xCol)) {
            state.chart.xCol = textCols[0] || file.columns[0];
        }
        if (!state.chart.yCols.length || !state.chart.yCols.some(c => file.columns.includes(c))) {
            state.chart.yCols = numCols.length > 0 ? [numCols[0]] : [file.columns[1] || file.columns[0]];
        }
        if (!state.chart.labelCol) state.chart.labelCol = textCols[0] || file.columns[0];
        if (!state.chart.valueCol) state.chart.valueCol = numCols[0] || file.columns[1] || file.columns[0];
    }

    function renderChartTypeBar() {
        const bar = document.getElementById('chartTypeBar');
        bar.innerHTML = Charts.types.map(t =>
            `<button class="chart-type-btn${state.chart.type === t.id ? ' active' : ''}" data-chart="${t.id}">
                ${Charts.getIcon(t.icon)}
                <span>${t.label}</span>
            </button>`
        ).join('');
    }

    function renderChartConfig() {
        const cfg = document.getElementById('chartConfig');
        const file = getActiveFile();
        if (!file) return;

        const chartDef = Charts.types.find(t => t.id === state.chart.type);
        const axes = chartDef ? chartDef.axes : ['x', 'y'];
        const cols = file.columns;

        let html = '';

        const makeSelect = (label, id, selected, multi) => {
            let s = `<div class="config-group"><label>${label}</label><select id="cfg_${id}"${multi ? ' multiple' : ''}>`;
            if (!multi) s += '<option value="">—</option>';
            cols.forEach(c => {
                const isSel = multi ? (Array.isArray(selected) && selected.includes(c)) : (selected === c);
                s += `<option value="${c}"${isSel ? ' selected' : ''}>${c}</option>`;
            });
            s += '</select></div>';
            return s;
        };

        if (axes.includes('x')) html += makeSelect('X Axis', 'x', state.chart.xCol);
        if (axes.includes('y')) html += makeSelect('Y Axis', 'y', state.chart.yCols, true);
        if (axes.includes('label')) html += makeSelect('Labels', 'label', state.chart.labelCol);
        if (axes.includes('value')) html += makeSelect('Values', 'value', state.chart.valueCol);
        if (axes.includes('open')) html += makeSelect('Open', 'open', state.chart.openCol);
        if (axes.includes('high')) html += makeSelect('High', 'high', state.chart.highCol);
        if (axes.includes('low')) html += makeSelect('Low', 'low', state.chart.lowCol);
        if (axes.includes('close')) html += makeSelect('Close', 'close', state.chart.closeCol);
        if (axes.includes('size')) html += makeSelect('Size', 'size', state.chart.sizeCol);
        if (axes.includes('z')) html += makeSelect('Z / Value', 'z', state.chart.zCol);
        if (axes.includes('parent')) html += makeSelect('Parent', 'parent', state.chart.parentCol);

        html += `<div class="config-group"><label>Title</label><input type="text" id="cfg_title" value="${state.chart.title}" placeholder="Chart title..."></div>`;

        // Color scheme buttons
        html += '<div class="config-group"><label>Colors</label>';
        Charts.colorSchemes.forEach((scheme, idx) => {
            html += `<button class="color-scheme-btn${state.chart.schemeIndex === idx ? ' active' : ''}" data-scheme="${idx}">`;
            scheme.slice(0, 5).forEach(c => { html += `<span class="color-dot" style="background:${c}"></span>`; });
            html += '</button>';
        });
        html += '</div>';

        cfg.innerHTML = html;

        // Bind config change events
        cfg.querySelectorAll('select, input').forEach(el => {
            el.addEventListener('change', onConfigChange);
            el.addEventListener('input', onConfigChange);
        });
    }

    function onConfigChange() {
        const file = getActiveFile();
        if (!file) return;

        const get = (id) => { const el = document.getElementById('cfg_' + id); return el ? el.value : null; };
        const getMulti = (id) => {
            const el = document.getElementById('cfg_' + id);
            if (!el) return [];
            return Array.from(el.selectedOptions).map(o => o.value);
        };

        state.chart.xCol = get('x');
        state.chart.yCols = getMulti('y');
        state.chart.labelCol = get('label');
        state.chart.valueCol = get('value');
        state.chart.openCol = get('open');
        state.chart.highCol = get('high');
        state.chart.lowCol = get('low');
        state.chart.closeCol = get('close');
        state.chart.sizeCol = get('size');
        state.chart.zCol = get('z');
        state.chart.parentCol = get('parent');
        state.chart.title = get('title') || '';

        renderChart();
    }

    function renderChart() {
        const file = getActiveFile();
        if (!file) return;

        Charts.render('plotlyChart', state.chart.type, file.data, {
            xCol: state.chart.xCol,
            yCols: state.chart.yCols,
            yCol: state.chart.yCols[0],
            labelCol: state.chart.labelCol,
            valueCol: state.chart.valueCol,
            openCol: state.chart.openCol,
            highCol: state.chart.highCol,
            lowCol: state.chart.lowCol,
            closeCol: state.chart.closeCol,
            sizeCol: state.chart.sizeCol,
            zCol: state.chart.zCol,
            parentCol: state.chart.parentCol,
            title: state.chart.title,
        }, state.chart.schemeIndex);
    }

    // ==================== EXPORT ====================

    function handleExport(type) {
        const file = getActiveFile();
        if (!file) return;
        const baseName = file.name.replace(/\.[^.]+$/, '');
        const origExt = file.name.includes('.') ? file.name.split('.').pop() : 'txt';

        switch (type) {
            case 'chart-png':
                Charts.exportChart('plotlyChart', 'png');
                toast('Exported chart as PNG', 'success');
                break;
            case 'chart-svg':
                Charts.exportChart('plotlyChart', 'svg');
                toast('Exported chart as SVG', 'success');
                break;
            case 'data-original': {
                // Save with changes in the original file format
                let content;
                if (['csv', 'tsv'].includes(file.type)) {
                    const delim = file.type === 'tsv' ? '\t' : ',';
                    content = Papa.unparse(file.data, { delimiter: delim });
                } else if (file.type === 'json' || file.type === 'jsonl') {
                    content = JSON.stringify(file.data, null, 2);
                } else {
                    // For text/xml/yaml/ini/toml/etc use rawText (may have been edited)
                    content = file.rawText || JSON.stringify(file.data, null, 2);
                }
                downloadBlob(content, baseName + '.' + origExt, 'application/octet-stream');
                toast('Saved as ' + file.name, 'success');
                break;
            }
            case 'data-txt': {
                const raw = file.rawText || JSON.stringify(file.data, null, 2);
                downloadBlob(raw, baseName + '.txt', 'text/plain');
                toast('Saved as text file', 'success');
                break;
            }
            case 'data-csv': {
                const csv = Papa.unparse(file.data);
                downloadBlob(csv, baseName + '.csv', 'text/csv');
                toast('Saved as CSV', 'success');
                break;
            }
            case 'data-json': {
                const json = JSON.stringify(file.data, null, 2);
                downloadBlob(json, baseName + '.json', 'application/json');
                toast('Saved as JSON', 'success');
                break;
            }
        }
    }

    function downloadBlob(content, name, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ==================== UTILITY ====================

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function formatNumber(n) {
        if (Number.isInteger(n)) return n.toLocaleString();
        return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    }

    function syntaxHighlight(json) {
        return json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?/g, function (match) {
                let cls = 'json-string';
                if (/:\s*$/.test(match)) cls = 'json-key';
                return '<span class="' + cls + '">' + match + '</span>';
            })
            .replace(/\b(true|false)\b/g, '<span class="json-bool">$&</span>')
            .replace(/\bnull\b/g, '<span class="json-null">$&</span>')
            .replace(/\b(-?\d+\.?\d*([eE][+-]?\d+)?)\b/g, '<span class="json-num">$&</span>');
    }

    // ==================== EVENTS ====================

    function init() {
        const fileInput = document.getElementById('fileInput');
        const dropOverlay = document.getElementById('dropOverlay');

        // File input
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length) importFiles(Array.from(e.target.files));
            e.target.value = '';
        });

        // Drag and drop on entire window
        let dragCounter = 0;
        document.addEventListener('dragenter', (e) => {
            e.preventDefault();
            dragCounter++;
            dropOverlay.classList.add('visible');
        });
        document.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dragCounter--;
            if (dragCounter <= 0) { dropOverlay.classList.remove('visible'); dragCounter = 0; }
        });
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => {
            e.preventDefault();
            dragCounter = 0;
            dropOverlay.classList.remove('visible');
            if (e.dataTransfer.files.length) importFiles(Array.from(e.dataTransfer.files));
        });

        // Sidebar - file select + delete
        document.getElementById('fileList').addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('[data-delete]');
            if (deleteBtn) {
                e.stopPropagation();
                removeFile(deleteBtn.dataset.delete);
                return;
            }
            const item = e.target.closest('.file-item');
            if (item) selectFile(item.dataset.id);
        });

        // View tabs
        document.querySelector('.toolbar').addEventListener('click', (e) => {
            const tab = e.target.closest('.vtab');
            if (tab) {
                state.view = tab.dataset.view;
                renderAll();
            }
        });

        // Table: sort, search, pagination
        document.getElementById('tableHead').addEventListener('click', (e) => {
            const th = e.target.closest('th[data-col]');
            if (th && th.dataset.col) {
                Table.handleSort(th.dataset.col);
                const file = getActiveFile();
                if (file) Table.render(file.data, file.columns);
            }
        });
        document.getElementById('searchInput').addEventListener('input', (e) => {
            Table.handleSearch(e.target.value);
            const file = getActiveFile();
            if (file) Table.render(file.data, file.columns);
        });
        document.getElementById('pagination').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-pg]');
            if (btn) {
                Table.handlePage(btn.dataset.pg);
                const file = getActiveFile();
                if (file) Table.render(file.data, file.columns);
            }
        });

        // Chart type selector
        document.getElementById('chartTypeBar').addEventListener('click', (e) => {
            const btn = e.target.closest('.chart-type-btn');
            if (btn) {
                state.chart.type = btn.dataset.chart;
                // Reset specific axes when switching types
                autoSelectChartAxes(getActiveFile());
                renderChartTypeBar();
                renderChartConfig();
                renderChart();
            }
        });

        // Color scheme buttons
        document.getElementById('chartConfig').addEventListener('click', (e) => {
            const btn = e.target.closest('.color-scheme-btn');
            if (btn) {
                state.chart.schemeIndex = parseInt(btn.dataset.scheme);
                document.querySelectorAll('.color-scheme-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderChart();
            }
        });

        // Export dropdown
        const exportBtn = document.getElementById('exportBtn');
        const exportMenu = document.getElementById('exportMenu');
        exportBtn.addEventListener('click', () => exportMenu.classList.toggle('open'));
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.export-wrap')) exportMenu.classList.remove('open');
        });
        exportMenu.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-export]');
            if (btn) {
                handleExport(btn.dataset.export);
                exportMenu.classList.remove('open');
            }
        });

        // Edit mode toggle (click on pencil button - uses event delegation)
        document.addEventListener('click', (e) => {
            if (e.target.closest('#editToggle')) {
                toggleEditMode();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+O to open files
            if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
                e.preventDefault();
                fileInput.click();
            }
            // ESC to exit edit mode
            if (e.key === 'Escape' && state.editMode) {
                const el = document.activeElement;
                const tag = el?.tagName;
                const isEditing = tag === 'TEXTAREA' || tag === 'INPUT' || el?.contentEditable === 'true';
                if (isEditing) {
                    // First ESC: blur the editor (saves the edit)
                    el.blur();
                } else {
                    // Second ESC (or ESC when not focused on editor): exit edit mode
                    toggleEditMode();
                }
            }
        });
    }

    // Expose for inline handlers
    window.App = { toast, getActiveFile };

    document.addEventListener('DOMContentLoaded', init);
})();
