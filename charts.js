/**
 * Chart Rendering Module
 * Handles: Membership Function plots, Output Gauge, Temperature History
 */

class ChartRenderer {
    constructor(fuzzyEngine) {
        this.engine = fuzzyEngine;
        this.historyData = [];
        this.maxHistory = 200;

        // Color palette
        this.colors = {
            NL: '#818cf8',
            NS: '#22d3ee',
            ZE: '#34d399',
            PS: '#f59e0b',
            PL: '#ef4444',
            CS: '#818cf8',
            CM: '#6366f1',
            CL: '#22d3ee',
            NC: '#34d399',
            HL: '#fbbf24',
            HM: '#f59e0b',
            HS: '#ef4444'
        };
    }

    /**
     * Draw a membership function chart on a canvas
     */
    drawMembershipFunctions(canvasId, mfSet, currentValue, range, legendId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        // Handle high DPI
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        const W = rect.width;
        const H = rect.height;

        // Clear
        ctx.clearRect(0, 0, W, H);

        const padding = { top: 20, right: 30, bottom: 40, left: 45 };
        const plotW = W - padding.left - padding.right;
        const plotH = H - padding.top - padding.bottom;

        const [minX, maxX] = range;

        const mapX = (x) => padding.left + ((x - minX) / (maxX - minX)) * plotW;
        const mapY = (y) => padding.top + (1 - y) * plotH;

        // Grid lines
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)';
        ctx.lineWidth = 1;
        for (let y = 0; y <= 1; y += 0.25) {
            ctx.beginPath();
            ctx.moveTo(padding.left, mapY(y));
            ctx.lineTo(W - padding.right, mapY(y));
            ctx.stroke();
        }

        // Y-axis labels
        ctx.fillStyle = 'rgba(152, 152, 184, 0.6)';
        ctx.font = '11px "JetBrains Mono"';
        ctx.textAlign = 'right';
        for (let y = 0; y <= 1; y += 0.25) {
            ctx.fillText(y.toFixed(2), padding.left - 6, mapY(y) + 4);
        }

        // X-axis labels
        ctx.textAlign = 'center';
        const xStep = (maxX - minX) / 6;
        for (let x = minX; x <= maxX; x += xStep) {
            ctx.fillText(x.toFixed(0), mapX(x), H - padding.bottom + 18);
        }

        // Draw each MF
        const resolution = 300;
        const dx = (maxX - minX) / resolution;
        const labels = Object.keys(mfSet);

        for (const label of labels) {
            const mf = mfSet[label];
            const color = this.colors[label] || '#888';

            // Fill
            ctx.beginPath();
            ctx.moveTo(mapX(minX), mapY(0));
            for (let i = 0; i <= resolution; i++) {
                const x = minX + i * dx;
                const y = this.engine.evaluateMF(mf, x);
                ctx.lineTo(mapX(x), mapY(y));
            }
            ctx.lineTo(mapX(maxX), mapY(0));
            ctx.closePath();
            ctx.fillStyle = color + '15';
            ctx.fill();

            // Line
            ctx.beginPath();
            for (let i = 0; i <= resolution; i++) {
                const x = minX + i * dx;
                const y = this.engine.evaluateMF(mf, x);
                if (i === 0) ctx.moveTo(mapX(x), mapY(y));
                else ctx.lineTo(mapX(x), mapY(y));
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Current value indicator
        if (currentValue !== null && currentValue !== undefined) {
            const cx = mapX(currentValue);
            
            // Vertical line
            ctx.beginPath();
            ctx.moveTo(cx, padding.top);
            ctx.lineTo(cx, H - padding.bottom);
            ctx.strokeStyle = '#ffffff88';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Dots on each MF
            for (const label of labels) {
                const mf = mfSet[label];
                const y = this.engine.evaluateMF(mf, currentValue);
                if (y > 0.001) {
                    const color = this.colors[label];
                    ctx.beginPath();
                    ctx.arc(cx, mapY(y), 5, 0, Math.PI * 2);
                    ctx.fillStyle = color;
                    ctx.fill();
                    ctx.strokeStyle = '#0a0a1a';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
            }

            // Label
            ctx.fillStyle = '#e8e8f0';
            ctx.font = 'bold 11px "JetBrains Mono"';
            ctx.textAlign = 'center';
            ctx.fillText(currentValue.toFixed(1), cx, H - padding.bottom + 32);
        }

        // Build legend
        if (legendId) {
            const legendEl = document.getElementById(legendId);
            if (legendEl) {
                legendEl.innerHTML = labels.map(label => {
                    const color = this.colors[label];
                    const name = this.engine.errorNames[label] || this.engine.rateNames[label] || this.engine.outputNames[label] || label;
                    return `<div class="mf-legend-item">
                        <span class="mf-legend-color" style="background:${color}"></span>
                        <span>${label} (${name})</span>
                    </div>`;
                }).join('');
            }
        }
    }

    /**
     * Draw the output gauge (semi-circle)
     */
    drawOutputGauge(canvasId, value) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        const W = rect.width;
        const H = rect.height;

        ctx.clearRect(0, 0, W, H);

        const centerX = W / 2;
        const centerY = H - 10;
        const radius = Math.min(W / 2 - 20, H - 30);

        // Background arc
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, 0, false);
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Colored gradient arc segments
        const segments = [
            { start: Math.PI, end: Math.PI + Math.PI * 0.2, color: '#818cf8' },      // Cool Strong
            { start: Math.PI + Math.PI * 0.2, end: Math.PI + Math.PI * 0.35, color: '#22d3ee' }, // Cool
            { start: Math.PI + Math.PI * 0.35, end: Math.PI + Math.PI * 0.45, color: '#34d399' }, // Neutral-cool
            { start: Math.PI + Math.PI * 0.45, end: Math.PI + Math.PI * 0.55, color: '#34d399' }, // Neutral
            { start: Math.PI + Math.PI * 0.55, end: Math.PI + Math.PI * 0.65, color: '#fbbf24' }, // Neutral-warm
            { start: Math.PI + Math.PI * 0.65, end: Math.PI + Math.PI * 0.8, color: '#f59e0b' }, // Heat
            { start: Math.PI + Math.PI * 0.8, end: Math.PI * 2, color: '#ef4444' }    // Heat Strong
        ];

        for (const seg of segments) {
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, seg.start, seg.end, false);
            ctx.strokeStyle = seg.color + '30';
            ctx.lineWidth = 20;
            ctx.lineCap = 'butt';
            ctx.stroke();
        }

        // Needle
        const normalizedValue = (value + 100) / 200; // 0 to 1
        const angle = Math.PI + normalizedValue * Math.PI;
        const needleLength = radius - 15;

        const nx = centerX + Math.cos(angle) * needleLength;
        const ny = centerY + Math.sin(angle) * needleLength;

        // Glow
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = value >= 0 ? '#f59e0b66' : '#22d3ee66';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Needle line
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = value >= 0 ? '#f59e0b' : '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Center dot
        ctx.beginPath();
        ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#e8e8f0';
        ctx.fill();

        // Labels
        ctx.fillStyle = '#6868a0';
        ctx.font = '10px "JetBrains Mono"';
        ctx.textAlign = 'left';
        ctx.fillText('-100%', 8, centerY - 5);
        ctx.textAlign = 'right';
        ctx.fillText('+100%', W - 8, centerY - 5);
        ctx.textAlign = 'center';
        ctx.fillText('0%', centerX, centerY - radius - 8);
    }

    /**
     * Add a data point to history and draw
     */
    addHistoryPoint(time, currentTemp, setpoint, output) {
        this.historyData.push({ time, currentTemp, setpoint, output });
        if (this.historyData.length > this.maxHistory) {
            this.historyData.shift();
        }
    }

    drawHistory(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        const W = rect.width;
        const H = rect.height;

        ctx.clearRect(0, 0, W, H);

        const padding = { top: 20, right: 60, bottom: 30, left: 50 };
        const plotW = W - padding.left - padding.right;
        const plotH = H - padding.top - padding.bottom;

        const data = this.historyData;
        if (data.length < 2) {
            ctx.fillStyle = '#6868a0';
            ctx.font = '13px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('Waiting for data...', W / 2, H / 2);
            return;
        }

        // Find Y range
        let minY = Infinity, maxY = -Infinity;
        for (const d of data) {
            minY = Math.min(minY, d.currentTemp, d.setpoint);
            maxY = Math.max(maxY, d.currentTemp, d.setpoint);
        }
        const yPad = Math.max((maxY - minY) * 0.15, 2);
        minY -= yPad;
        maxY += yPad;

        const mapX = (i) => padding.left + (i / (data.length - 1)) * plotW;
        const mapY = (v) => padding.top + ((maxY - v) / (maxY - minY)) * plotH;

        // Grid
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.06)';
        ctx.lineWidth = 1;
        const yGridCount = 5;
        for (let i = 0; i <= yGridCount; i++) {
            const y = minY + (i / yGridCount) * (maxY - minY);
            ctx.beginPath();
            ctx.moveTo(padding.left, mapY(y));
            ctx.lineTo(W - padding.right, mapY(y));
            ctx.stroke();

            ctx.fillStyle = '#6868a0';
            ctx.font = '10px "JetBrains Mono"';
            ctx.textAlign = 'right';
            ctx.fillText(y.toFixed(1) + '°', padding.left - 6, mapY(y) + 4);
        }

        // Setpoint line
        ctx.beginPath();
        for (let i = 0; i < data.length; i++) {
            const x = mapX(i);
            const y = mapY(data[i].setpoint);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#34d39980';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Current temperature line with gradient fill
        ctx.beginPath();
        ctx.moveTo(mapX(0), mapY(data[0].currentTemp));
        for (let i = 1; i < data.length; i++) {
            ctx.lineTo(mapX(i), mapY(data[i].currentTemp));
        }
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Fill under curve
        const lastI = data.length - 1;
        ctx.lineTo(mapX(lastI), mapY(minY));
        ctx.lineTo(mapX(0), mapY(minY));
        ctx.closePath();
        const gradient = ctx.createLinearGradient(0, padding.top, 0, H - padding.bottom);
        gradient.addColorStop(0, 'rgba(99, 102, 241, 0.15)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = gradient;
        ctx.fill();

        // Output bars (thin, at the bottom)
        const barHeight = 3;
        for (let i = 0; i < data.length; i++) {
            const x = mapX(i);
            const output = data[i].output;
            const barColor = output >= 0 ? `rgba(245, 158, 11, ${Math.abs(output) / 150})` : `rgba(34, 211, 238, ${Math.abs(output) / 150})`;
            ctx.fillStyle = barColor;
            ctx.fillRect(x - 1, H - padding.bottom - barHeight, 2, barHeight);
        }

        // Legend
        const legendX = W - padding.right + 8;
        ctx.font = '10px Inter';
        
        ctx.fillStyle = '#6366f1';
        ctx.fillRect(legendX, 20, 14, 3);
        ctx.fillStyle = '#9898b8';
        ctx.textAlign = 'left';
        ctx.fillText('Temp', legendX + 20, 24);

        ctx.fillStyle = '#34d399';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(legendX, 38);
        ctx.lineTo(legendX + 14, 38);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#9898b8';
        ctx.fillText('Set', legendX + 20, 42);
    }
}

window.ChartRenderer = ChartRenderer;
