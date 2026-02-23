/* ============================================
   DataOpener — File Parsers
   ============================================ */

const Parsers = {

    generateId() {
        return 'f_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },

    detectType(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        const map = {
            // Structured data
            csv: 'csv', tsv: 'tsv', tab: 'tsv',
            json: 'json', geojson: 'json', jsonl: 'jsonl', ndjson: 'jsonl',
            xml: 'xml', html: 'xml', svg: 'xml', rss: 'xml', atom: 'xml', plist: 'xml', xhtml: 'xml',
            yaml: 'yaml', yml: 'yaml', toml: 'toml',
            xlsx: 'excel', xls: 'excel', ods: 'excel',
            // Data/science
            arff: 'csv', sas7bdat: 'text', sav: 'text', dta: 'text', rdata: 'text',
            // Config/settings
            ini: 'ini', cfg: 'ini', conf: 'ini', properties: 'ini', env: 'ini',
            // Text/docs
            txt: 'text', log: 'text', md: 'text', markdown: 'text', rst: 'text', rtf: 'text',
            dat: 'text', out: 'text', err: 'text', diff: 'text', patch: 'text',
            // Code/scripts (treat as text)
            js: 'text', ts: 'text', jsx: 'text', tsx: 'text',
            py: 'text', rb: 'text', php: 'text', java: 'text', kt: 'text',
            c: 'text', cpp: 'text', h: 'text', hpp: 'text', cs: 'text',
            go: 'text', rs: 'text', swift: 'text', m: 'text',
            r: 'text', R: 'text', jl: 'text', lua: 'text', pl: 'text',
            sh: 'text', bash: 'text', zsh: 'text', fish: 'text', bat: 'text', cmd: 'text', ps1: 'text',
            sql: 'text', graphql: 'text', gql: 'text',
            // Web
            css: 'text', scss: 'text', sass: 'text', less: 'text',
            // Serialization
            proto: 'text', thrift: 'text', avsc: 'json',
            // Other data
            ics: 'text', vcf: 'text', bib: 'text',
            tex: 'text', latex: 'text',
            dockerfile: 'text', makefile: 'text',
        };
        return map[ext] || 'text';
    },

    formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    },

    async parseFile(file) {
        const type = this.detectType(file);
        const id = this.generateId();
        let data, columns, rawText = '';

        try {
            if (type === 'excel') {
                const buffer = await file.arrayBuffer();
                ({ data, columns } = this.parseExcel(buffer));
            } else {
                rawText = await file.text();
                switch (type) {
                    case 'csv':   ({ data, columns } = this.parseCSV(rawText, ',')); break;
                    case 'tsv':   ({ data, columns } = this.parseCSV(rawText, '\t')); break;
                    case 'json':  ({ data, columns } = this.parseJSON(rawText)); break;
                    case 'jsonl': ({ data, columns } = this.parseJSONL(rawText)); break;
                    case 'xml':   ({ data, columns } = this.parseXML(rawText)); break;
                    case 'yaml':  ({ data, columns } = this.parseYAML(rawText)); break;
                    case 'toml':  ({ data, columns } = this.parseTOML(rawText)); break;
                    case 'ini':   ({ data, columns } = this.parseINI(rawText)); break;
                    case 'text':  ({ data, columns } = this.parseText(rawText)); break;
                    default:      ({ data, columns } = this.parseText(rawText));
                }
            }
        } catch (e) {
            console.error('Parse error:', e);
            // Fallback to text mode
            if (!rawText && type !== 'excel') rawText = await file.text();
            if (rawText) {
                ({ data, columns } = this.parseText(rawText));
            } else {
                data = []; columns = [];
            }
        }

        return {
            id, name: file.name, type, size: file.size,
            rows: data.length, columns, data, rawText,
        };
    },

    parseCSV(content, delimiter) {
        const result = Papa.parse(content, {
            delimiter,
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,
        });
        return { data: result.data, columns: result.meta.fields || [] };
    },

    parseJSON(content) {
        const parsed = JSON.parse(content);
        let data;
        if (Array.isArray(parsed)) {
            data = parsed.map(item =>
                (item && typeof item === 'object') ? this.flattenObject(item) : { value: item }
            );
        } else if (parsed && typeof parsed === 'object') {
            const arrayKey = Object.keys(parsed).find(k => Array.isArray(parsed[k]) && parsed[k].length > 0);
            if (arrayKey) {
                data = parsed[arrayKey].map(item =>
                    (item && typeof item === 'object') ? this.flattenObject(item) : { value: item }
                );
            } else {
                data = Object.entries(parsed).map(([key, value]) => ({
                    key,
                    value: (typeof value === 'object') ? JSON.stringify(value) : value
                }));
            }
        } else {
            data = [{ value: parsed }];
        }
        const columns = data.length > 0 ? Object.keys(data[0]) : [];
        return { data, columns };
    },

    flattenObject(obj, prefix) {
        const result = {};
        for (const [key, val] of Object.entries(obj)) {
            const k = prefix ? `${prefix}.${key}` : key;
            if (val && typeof val === 'object' && !Array.isArray(val)) {
                Object.assign(result, this.flattenObject(val, k));
            } else if (Array.isArray(val)) {
                result[k] = JSON.stringify(val);
            } else {
                result[k] = val;
            }
        }
        return result;
    },

    parseXML(content) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(content, 'text/xml');
        const root = doc.documentElement;

        // Find repeating elements
        const childCounts = {};
        for (const child of root.children) {
            childCounts[child.tagName] = (childCounts[child.tagName] || 0) + 1;
        }
        const top = Object.entries(childCounts).sort((a, b) => b[1] - a[1])[0];
        if (!top) return { data: [], columns: [] };

        const elements = root.getElementsByTagName(top[0]);
        const data = [];
        const colSet = new Set();

        for (const el of elements) {
            const row = {};
            for (const attr of el.attributes) {
                const k = '@' + attr.name;
                row[k] = attr.value; colSet.add(k);
            }
            for (const child of el.children) {
                row[child.tagName] = child.textContent;
                colSet.add(child.tagName);
            }
            if (!el.children.length && el.textContent) {
                row.value = el.textContent; colSet.add('value');
            }
            data.push(row);
        }
        return { data, columns: Array.from(colSet) };
    },

    parseYAML(content) {
        const parsed = jsyaml.load(content);
        return this.parseJSON(JSON.stringify(parsed));
    },

    parseExcel(buffer) {
        const wb = XLSX.read(buffer, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        const columns = data.length > 0 ? Object.keys(data[0]) : [];
        return { data, columns };
    },

    parseJSONL(content) {
        const lines = content.split('\n').filter(l => l.trim());
        const data = [];
        for (const line of lines) {
            try {
                const obj = JSON.parse(line);
                data.push(typeof obj === 'object' ? this.flattenObject(obj) : { value: obj });
            } catch (e) { /* skip bad lines */ }
        }
        const columns = data.length > 0 ? [...new Set(data.flatMap(Object.keys))] : [];
        return { data, columns };
    },

    parseTOML(content) {
        // Simple TOML parser for flat and section-based TOML
        const data = [];
        let currentSection = '';
        const obj = {};
        for (const line of content.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const sectionMatch = trimmed.match(/^\[(.+)\]$/);
            if (sectionMatch) {
                currentSection = sectionMatch[1];
                continue;
            }
            const kvMatch = trimmed.match(/^([^=]+)=(.+)$/);
            if (kvMatch) {
                const key = (currentSection ? currentSection + '.' : '') + kvMatch[1].trim();
                let val = kvMatch[2].trim();
                // Remove quotes
                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
                    val = val.slice(1, -1);
                else if (!isNaN(Number(val))) val = Number(val);
                else if (val === 'true') val = true;
                else if (val === 'false') val = false;
                obj[key] = val;
            }
        }
        // Convert to key-value rows
        const entries = Object.entries(obj).map(([key, value]) => ({ key, value }));
        return { data: entries.length ? entries : [obj], columns: entries.length ? ['key', 'value'] : Object.keys(obj) };
    },

    parseINI(content) {
        // Parse INI/config files into key-value-section rows
        const data = [];
        let section = 'default';
        for (const line of content.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) continue;
            const secMatch = trimmed.match(/^\[(.+)\]$/);
            if (secMatch) { section = secMatch[1]; continue; }
            const kvMatch = trimmed.match(/^([^=]+)=(.*)$/);
            if (kvMatch) {
                let val = kvMatch[2].trim();
                if ((val.startsWith('"') && val.endsWith('"'))) val = val.slice(1, -1);
                data.push({ section, key: kvMatch[1].trim(), value: val });
            }
        }
        return { data, columns: data.length ? ['section', 'key', 'value'] : [] };
    },

    parseText(content) {
        const lines = content.split('\n').filter(l => l.trim());
        if (lines.length === 0) return { data: [], columns: [] };

        // Try to detect structured delimiters
        const delimiters = ['\t', '|', ';'];
        for (const d of delimiters) {
            const counts = lines.slice(0, Math.min(5, lines.length)).map(l => l.split(d).length);
            if (counts[0] > 1 && counts.every(c => c === counts[0])) {
                return this.parseCSV(content, d);
            }
        }

        // Fallback: line-by-line
        const data = lines.map((line, i) => ({ line: i + 1, content: line }));
        return { data, columns: ['line', 'content'] };
    },
};
