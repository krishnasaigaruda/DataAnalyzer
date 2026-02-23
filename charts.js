/* ============================================
   DataOpener — Chart Engine
   ============================================ */

const Charts = {

    // All available chart types with metadata
    types: [
        { id: 'bar',         label: 'Bar',          axes: ['x','y'],     icon: 'bar' },
        { id: 'bar_h',       label: 'H-Bar',        axes: ['x','y'],     icon: 'barh' },
        { id: 'line',        label: 'Line',          axes: ['x','y'],     icon: 'line' },
        { id: 'area',        label: 'Area',          axes: ['x','y'],     icon: 'area' },
        { id: 'scatter',     label: 'Scatter',       axes: ['x','y'],     icon: 'scatter' },
        { id: 'pie',         label: 'Pie',           axes: ['label','value'], icon: 'pie' },
        { id: 'donut',       label: 'Donut',         axes: ['label','value'], icon: 'donut' },
        { id: 'candlestick', label: 'Candlestick',   axes: ['x','open','high','low','close'], icon: 'candle' },
        { id: 'heatmap',     label: 'Heatmap',       axes: ['x','y','z'], icon: 'heatmap' },
        { id: 'radar',       label: 'Radar',         axes: ['x','y'],     icon: 'radar' },
        { id: 'histogram',   label: 'Histogram',     axes: ['value'],     icon: 'histogram' },
        { id: 'treemap',     label: 'Treemap',       axes: ['label','parent','value'], icon: 'treemap' },
        { id: 'bubble',      label: 'Bubble',        axes: ['x','y','size'], icon: 'bubble' },
        { id: 'box',         label: 'Box Plot',      axes: ['x','y'],     icon: 'box' },
    ],

    colorSchemes: [
        ['#00dfa2','#6366f1','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16','#f97316','#14b8a6'],
        ['#3b82f6','#ef4444','#22c55e','#f59e0b','#a855f7','#ec4899','#06b6d4','#f97316','#6366f1','#14b8a6'],
        ['#8b5cf6','#06b6d4','#f59e0b','#ef4444','#22c55e','#ec4899','#3b82f6','#f97316','#14b8a6','#a855f7'],
        ['#f97316','#3b82f6','#22c55e','#8b5cf6','#ef4444','#eab308','#ec4899','#06b6d4','#14b8a6','#84cc16'],
    ],

    darkLayout: {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: '#8e90a6', family: 'DM Sans, system-ui, sans-serif', size: 12 },
        xaxis: {
            gridcolor: 'rgba(38,42,62,0.6)',
            zerolinecolor: '#262a3e',
            linecolor: '#262a3e',
            tickfont: { size: 11 },
        },
        yaxis: {
            gridcolor: 'rgba(38,42,62,0.6)',
            zerolinecolor: '#262a3e',
            linecolor: '#262a3e',
            tickfont: { size: 11 },
        },
        legend: {
            bgcolor: 'transparent',
            bordercolor: 'transparent',
            font: { size: 11, color: '#8e90a6' },
        },
        margin: { t: 40, r: 24, b: 48, l: 56 },
        hoverlabel: {
            bgcolor: '#181b28',
            bordercolor: '#343954',
            font: { color: '#e4e5ed', family: 'DM Sans', size: 12 },
        },
    },

    plotConfig: {
        responsive: true,
        displayModeBar: true,
        displaylogo: false,
        scrollZoom: true,
        modeBarButtonsToRemove: ['sendDataToCloud', 'lasso2d', 'select2d'],
    },

    // Generate SVG icon markup for chart type buttons
    getIcon(type) {
        const icons = {
            bar:       '<rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="14" rx="1"/><rect x="16" y="2" width="4" height="18" rx="1"/>',
            barh:      '<rect x="4" y="4" width="10" height="4" rx="1"/><rect x="4" y="10" width="16" height="4" rx="1"/><rect x="4" y="16" width="7" height="4" rx="1"/>',
            line:      '<polyline points="3,16 7,10 11,13 15,5 19,9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
            area:      '<path d="M3,18 L7,10 L11,13 L15,5 L19,9 L19,18 Z" fill="currentColor" opacity="0.3"/><polyline points="3,18 7,10 11,13 15,5 19,9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
            scatter:   '<circle cx="5" cy="15" r="2"/><circle cx="9" cy="7" r="2"/><circle cx="14" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="17" cy="16" r="2"/>',
            pie:       '<path d="M12,12 L12,3 A9,9 0 0,1 19.4,7.5 Z" fill="currentColor" opacity="0.9"/><path d="M12,12 L19.4,7.5 A9,9 0 0,1 14,20.8 Z" fill="currentColor" opacity="0.5"/><path d="M12,12 L14,20.8 A9,9 0 0,1 12,3 Z" fill="currentColor" opacity="0.25"/>',
            donut:     '<path d="M12,12 L12,4 A8,8 0 0,1 18.9,8 Z" fill="currentColor" opacity="0.9"/><path d="M12,12 L18.9,8 A8,8 0 0,1 12,20 Z" fill="currentColor" opacity="0.5"/><path d="M12,12 L12,20 A8,8 0 0,1 12,4 Z" fill="currentColor" opacity="0.25"/><circle cx="12" cy="12" r="4" fill="#0b0d14"/>',
            candle:    '<line x1="7" y1="3" x2="7" y2="19" stroke="currentColor" stroke-width="1.5"/><rect x="5" y="6" width="4" height="8" rx="0.5" fill="#22c55e"/><line x1="16" y1="3" x2="16" y2="19" stroke="currentColor" stroke-width="1.5"/><rect x="14" y="8" width="4" height="7" rx="0.5" fill="#ef4444"/>',
            heatmap:   '<rect x="3" y="3" width="5" height="5" rx="1" opacity="0.3"/><rect x="9" y="3" width="5" height="5" rx="1" opacity="0.7"/><rect x="15" y="3" width="5" height="5" rx="1" opacity="0.5"/><rect x="3" y="9" width="5" height="5" rx="1" opacity="0.9"/><rect x="9" y="9" width="5" height="5" rx="1" opacity="0.4"/><rect x="15" y="9" width="5" height="5" rx="1" opacity="0.8"/><rect x="3" y="15" width="5" height="5" rx="1" opacity="0.5"/><rect x="9" y="15" width="5" height="5" rx="1" opacity="0.6"/><rect x="15" y="15" width="5" height="5" rx="1" opacity="0.3"/>',
            radar:     '<polygon points="12,3 19,8 17,17 7,17 5,8" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="0.5" opacity="0.3"/>',
            histogram: '<rect x="3" y="16" width="3" height="4" rx="0.5"/><rect x="6.5" y="12" width="3" height="8" rx="0.5"/><rect x="10" y="6" width="3" height="14" rx="0.5"/><rect x="13.5" y="10" width="3" height="10" rx="0.5"/><rect x="17" y="14" width="3" height="6" rx="0.5"/>',
            treemap:   '<rect x="3" y="3" width="10" height="10" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5" opacity="0.6"/><rect x="14" y="9" width="7" height="4" rx="1.5" opacity="0.4"/><rect x="3" y="14" width="6" height="6" rx="1.5" opacity="0.5"/><rect x="10" y="14" width="11" height="6" rx="1.5" opacity="0.3"/>',
            bubble:    '<circle cx="7" cy="14" r="4" opacity="0.6"/><circle cx="15" cy="8" r="5" opacity="0.4"/><circle cx="17" cy="17" r="3" opacity="0.8"/><circle cx="8" cy="6" r="2.5" opacity="0.5"/>',
            box:       '<rect x="6" y="7" width="12" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="6" y1="12" x2="18" y2="12" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="3" x2="12" y2="7" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" stroke-width="1.5"/><line x1="9" y1="3" x2="15" y2="3" stroke="currentColor" stroke-width="1.5"/><line x1="9" y1="21" x2="15" y2="21" stroke="currentColor" stroke-width="1.5"/>',
        };
        return `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">${icons[type] || ''}</svg>`;
    },

    // Build Plotly traces from data and config
    buildTraces(chartType, data, cfg, schemeIndex) {
        const colors = this.colorSchemes[schemeIndex || 0];
        const c = (i) => colors[i % colors.length];

        switch (chartType) {
            case 'bar':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'bar', x: data.map(r => r[cfg.xCol]), y: data.map(r => r[col]),
                    name: col, marker: { color: c(i), opacity: 0.85 },
                }));

            case 'bar_h':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'bar', y: data.map(r => r[cfg.xCol]), x: data.map(r => r[col]),
                    name: col, orientation: 'h', marker: { color: c(i), opacity: 0.85 },
                }));

            case 'line':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'scatter', mode: 'lines+markers',
                    x: data.map(r => r[cfg.xCol]), y: data.map(r => r[col]),
                    name: col, line: { color: c(i), width: 2.5 },
                    marker: { color: c(i), size: 5 },
                }));

            case 'area':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'scatter', mode: 'lines',
                    fill: i === 0 ? 'tozeroy' : 'tonexty',
                    x: data.map(r => r[cfg.xCol]), y: data.map(r => r[col]),
                    name: col, line: { color: c(i), width: 2 },
                    fillcolor: c(i) + '30',
                }));

            case 'scatter':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'scatter', mode: 'markers',
                    x: data.map(r => r[cfg.xCol]), y: data.map(r => r[col]),
                    name: col, marker: { color: c(i), size: 7, opacity: 0.8 },
                }));

            case 'pie':
                return [{
                    type: 'pie',
                    labels: data.map(r => r[cfg.labelCol]),
                    values: data.map(r => r[cfg.valueCol]),
                    marker: { colors: colors },
                    textinfo: 'label+percent',
                    textfont: { size: 11, color: '#e4e5ed' },
                }];

            case 'donut':
                return [{
                    type: 'pie', hole: 0.45,
                    labels: data.map(r => r[cfg.labelCol]),
                    values: data.map(r => r[cfg.valueCol]),
                    marker: { colors: colors },
                    textinfo: 'label+percent',
                    textfont: { size: 11, color: '#e4e5ed' },
                }];

            case 'candlestick':
                return [{
                    type: 'candlestick',
                    x: data.map(r => r[cfg.xCol]),
                    open: data.map(r => r[cfg.openCol]),
                    high: data.map(r => r[cfg.highCol]),
                    low: data.map(r => r[cfg.lowCol]),
                    close: data.map(r => r[cfg.closeCol]),
                    increasing: { line: { color: '#22c55e' }, fillcolor: '#22c55e' },
                    decreasing: { line: { color: '#ef4444' }, fillcolor: '#ef4444' },
                }];

            case 'heatmap': {
                const xVals = [...new Set(data.map(r => r[cfg.xCol]))];
                const yVals = [...new Set(data.map(r => r[cfg.yCols?.[0] || cfg.yCol]))];
                const zCol = cfg.zCol || cfg.yCols?.[1] || cfg.valueCol;
                const z = yVals.map(yv =>
                    xVals.map(xv => {
                        const row = data.find(r => r[cfg.xCol] === xv && r[cfg.yCols?.[0] || cfg.yCol] === yv);
                        return row ? Number(row[zCol]) || 0 : 0;
                    })
                );
                return [{
                    type: 'heatmap', x: xVals, y: yVals, z,
                    colorscale: [[0, '#06070b'], [0.5, '#00dfa2'], [1, '#f59e0b']],
                    showscale: true,
                }];
            }

            case 'radar':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'scatterpolar', fill: 'toself',
                    r: data.map(r => r[col]),
                    theta: data.map(r => r[cfg.xCol]),
                    name: col,
                    line: { color: c(i) },
                    fillcolor: c(i) + '25',
                }));

            case 'histogram':
                return [{
                    type: 'histogram',
                    x: data.map(r => r[cfg.valueCol || cfg.xCol]),
                    marker: { color: c(0), opacity: 0.8 },
                    nbinsx: 30,
                }];

            case 'treemap': {
                const labels = data.map(r => r[cfg.labelCol]);
                const parents = cfg.parentCol ? data.map(r => r[cfg.parentCol] || '') : labels.map(() => '');
                const values = data.map(r => Number(r[cfg.valueCol]) || 1);
                return [{
                    type: 'treemap', labels, parents, values,
                    marker: { colors: labels.map((_, i) => c(i)) },
                    textfont: { color: '#e4e5ed' },
                }];
            }

            case 'bubble': {
                const yCol = cfg.yCols?.[0];
                const sizes = data.map(r => Math.abs(Number(r[cfg.sizeCol]) || 1));
                const maxSize = Math.max(...sizes);
                return [{
                    type: 'scatter', mode: 'markers',
                    x: data.map(r => r[cfg.xCol]),
                    y: data.map(r => r[yCol]),
                    marker: {
                        size: sizes.map(s => (s / maxSize) * 50 + 5),
                        color: sizes, colorscale: [[0, c(0)], [1, c(1)]],
                        opacity: 0.7, line: { width: 1, color: '#262a3e' },
                    },
                    text: sizes.map(s => `Size: ${s}`),
                }];
            }

            case 'box':
                return (cfg.yCols || []).map((col, i) => ({
                    type: 'box', y: data.map(r => r[col]), name: col,
                    marker: { color: c(i) },
                    line: { color: c(i) },
                    fillcolor: c(i) + '30',
                }));

            default:
                return [];
        }
    },

    // Get Plotly layout with chart-specific tweaks
    getLayout(chartType, cfg) {
        const layout = JSON.parse(JSON.stringify(this.darkLayout));
        layout.title = cfg.title ? { text: cfg.title, font: { size: 15, color: '#e4e5ed', family: 'Urbanist' } } : undefined;

        if (chartType === 'radar') {
            delete layout.xaxis;
            delete layout.yaxis;
            layout.polar = {
                bgcolor: 'transparent',
                radialaxis: { gridcolor: 'rgba(38,42,62,0.6)', linecolor: '#262a3e', tickfont: { color: '#8e90a6', size: 10 } },
                angularaxis: { gridcolor: 'rgba(38,42,62,0.6)', linecolor: '#262a3e', tickfont: { color: '#8e90a6', size: 10 } },
            };
        }
        if (chartType === 'pie' || chartType === 'donut') {
            delete layout.xaxis;
            delete layout.yaxis;
        }
        if (chartType === 'candlestick') {
            layout.xaxis.rangeslider = { visible: false };
        }
        if (chartType === 'heatmap') {
            layout.yaxis.automargin = true;
            layout.xaxis.automargin = true;
        }
        if (chartType === 'treemap') {
            delete layout.xaxis;
            delete layout.yaxis;
            layout.margin = { t: 30, r: 10, b: 10, l: 10 };
        }
        return layout;
    },

    // Render chart to element
    render(elementId, chartType, data, cfg, schemeIndex) {
        if (!data || data.length === 0) return;
        const traces = this.buildTraces(chartType, data, cfg, schemeIndex);
        const layout = this.getLayout(chartType, cfg);
        Plotly.react(elementId, traces, layout, this.plotConfig);
    },

    // Export chart
    async exportChart(elementId, format) {
        const el = document.getElementById(elementId);
        if (!el) return;
        if (format === 'png') {
            const url = await Plotly.toImage(el, { format: 'png', width: 1600, height: 900 });
            this.downloadURL(url, 'chart.png');
        } else if (format === 'svg') {
            const url = await Plotly.toImage(el, { format: 'svg', width: 1600, height: 900 });
            this.downloadURL(url, 'chart.svg');
        }
    },

    downloadURL(url, name) {
        const a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
    },
};
