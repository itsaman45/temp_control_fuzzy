/**
 * Main Application Controller
 * Wires up UI, fuzzy engine, and chart rendering
 */

document.addEventListener('DOMContentLoaded', () => {
    // ── Initialize Engine & Charts ──
    const engine = new FuzzyEngine();
    const charts = new ChartRenderer(engine);

    // ── DOM Elements ──
    const setpointSlider = document.getElementById('setpoint-slider');
    const currentTempSlider = document.getElementById('current-temp-slider');
    const rateSlider = document.getElementById('rate-slider');
    const setpointValue = document.getElementById('setpoint-value');
    const currentTempValue = document.getElementById('current-temp-value');
    const rateValue = document.getElementById('rate-value');
    const computeBtn = document.getElementById('compute-btn');
    const thermoFill = document.getElementById('thermo-fill');
    const thermoSetpointMarker = document.getElementById('thermo-setpoint-marker');
    const displayTemp = document.getElementById('display-temp');
    const tempStatus = document.getElementById('temp-status');
    const errorDisplay = document.getElementById('error-display');
    const rateDisplay = document.getElementById('rate-display');
    const outputDisplay = document.getElementById('output-display');
    const gaugeValueText = document.getElementById('gauge-value-text');
    const gaugeLabelText = document.getElementById('gauge-label-text');
    const outputActionName = document.getElementById('output-action-name');
    const activeRulesList = document.getElementById('active-rules-list');
    const fuzzInputs = document.getElementById('fuzz-inputs');

    // ── Navigation ──
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('data-section');
            
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            const section = document.getElementById(target);
            if (section) {
                section.classList.add('active');
                // Redraw charts when section becomes visible
                setTimeout(() => {
                    if (target === 'membership') drawAllMembershipCharts();
                    if (target === 'simulation') {
                        updateSimulation();
                        charts.drawHistory('history-chart');
                    }
                }, 50);
            }
        });
    });

    // ── Build Rules Table ──
    buildRulesTable();

    // ── Simulation State ──
    let simTime = 0;

    // ── Slider Event Handlers ──
    setpointSlider.addEventListener('input', () => {
        setpointValue.textContent = parseFloat(setpointSlider.value).toFixed(1) + '°C';
    });

    currentTempSlider.addEventListener('input', () => {
        currentTempValue.textContent = parseFloat(currentTempSlider.value).toFixed(1) + '°C';
    });

    rateSlider.addEventListener('input', () => {
        rateValue.textContent = parseFloat(rateSlider.value).toFixed(1);
    });

    if (computeBtn) {
        computeBtn.addEventListener('click', () => {
            updateSimulation();
        });
    }

    // ── Core Simulation Update ──
    function updateSimulation() {
        const setpoint = parseFloat(setpointSlider.value);
        const currentTemp = parseFloat(currentTempSlider.value);
        const rate = parseFloat(rateSlider.value);
        const error = setpoint - currentTemp;

        // Run fuzzy engine
        const result = engine.compute(error, rate);

        // Update thermometer
        const thermoPercent = Math.max(0, Math.min(100, (currentTemp / 50) * 100));
        thermoFill.style.height = thermoPercent + '%';
        
        // Color based on temperature
        if (currentTemp < 15) {
            thermoFill.style.background = 'linear-gradient(to top, #22d3ee, #6366f1)';
        } else if (currentTemp < 30) {
            thermoFill.style.background = 'linear-gradient(to top, #f59e0b, #ef4444)';
        } else {
            thermoFill.style.background = 'linear-gradient(to top, #ef4444, #dc2626)';
        }

        // Setpoint marker
        const markerPercent = Math.max(0, Math.min(100, (setpoint / 50) * 100));
        thermoSetpointMarker.style.bottom = markerPercent + '%';

        // Display values
        displayTemp.textContent = currentTemp.toFixed(1);
        
        // Status
        if (Math.abs(error) < 1) {
            tempStatus.textContent = '✓ At setpoint';
            tempStatus.style.color = '#34d399';
        } else if (error > 0) {
            tempStatus.textContent = '↑ Heating needed';
            tempStatus.style.color = '#f59e0b';
        } else {
            tempStatus.textContent = '↓ Cooling needed';
            tempStatus.style.color = '#22d3ee';
        }

        // Metrics
        const errorSign = error >= 0 ? '+' : '';
        errorDisplay.textContent = errorSign + error.toFixed(1) + '°C';
        rateDisplay.textContent = rate.toFixed(1) + '°/min';
        outputDisplay.textContent = result.crispOutput.toFixed(1) + '%';

        // Gauge
        charts.drawOutputGauge('output-gauge-canvas', result.crispOutput);
        gaugeValueText.textContent = result.crispOutput.toFixed(1) + '%';

        const outputDisplayNames = {
            CS: 'Cool Strong',
            CM: 'Cool Medium',
            CL: 'Cool Slow',
            NC: 'No Change',
            HL: 'Heat Slow',
            HM: 'Heat Medium',
            HS: 'Heat Strong'
        };

        if (result.activeRules.length > 0) {
            const dominantRule = result.activeRules.reduce((best, rule) => {
                if (!best || rule.strength > best.strength) return rule;
                return best;
            }, null);
            const dominantName = outputDisplayNames[dominantRule.outputLabel] || engine.outputNames[dominantRule.outputLabel] || 'No Change';
            if (outputActionName) outputActionName.textContent = dominantName;
        } else if (outputActionName) {
            outputActionName.textContent = 'No Change';
        }
        
        if (result.crispOutput > 30) gaugeLabelText.textContent = 'Heating';
        else if (result.crispOutput > 5) gaugeLabelText.textContent = 'Mild Heating';
        else if (result.crispOutput > -5) gaugeLabelText.textContent = 'No Action';
        else if (result.crispOutput > -30) gaugeLabelText.textContent = 'Mild Cooling';
        else gaugeLabelText.textContent = 'Cooling';

        // Active rules
        if (result.activeRules.length === 0) {
            activeRulesList.innerHTML = '<div class="rule-item">No rules active</div>';
        } else {
            activeRulesList.innerHTML = result.activeRules
                .sort((a, b) => b.strength - a.strength)
                .slice(0, 8)
                .map(r => `<div class="rule-item active">${r.description}</div>`)
                .join('');
        }

        // Fuzzified inputs
        let fuzzHTML = '<div style="font-size:0.68rem;color:#6868a0;margin-bottom:4px;font-weight:600;">Error:</div>';
        for (const [label, val] of Object.entries(result.errorFuzzy)) {
            if (val > 0.001) {
                fuzzHTML += `<div class="fuzz-input-item">
                    <span class="fuzz-label">${label} (${engine.errorNames[label]})</span>
                    <span class="fuzz-val">${val.toFixed(3)}</span>
                </div>`;
            }
        }
        fuzzHTML += '<div style="font-size:0.68rem;color:#6868a0;margin-bottom:4px;margin-top:6px;font-weight:600;">Rate:</div>';
        for (const [label, val] of Object.entries(result.rateFuzzy)) {
            if (val > 0.001) {
                fuzzHTML += `<div class="fuzz-input-item">
                    <span class="fuzz-label">${label} (${engine.rateNames[label]})</span>
                    <span class="fuzz-val">${val.toFixed(3)}</span>
                </div>`;
            }
        }
        fuzzInputs.innerHTML = fuzzHTML;

        // Add to history
        simTime++;
        charts.addHistoryPoint(simTime, currentTemp, setpoint, result.crispOutput);
        charts.drawHistory('history-chart');

        return result;
    }

    // ── Membership Function Charts ──
    function drawAllMembershipCharts() {
        const setpoint = parseFloat(setpointSlider.value);
        const currentTemp = parseFloat(currentTempSlider.value);
        const rate = parseFloat(rateSlider.value);
        const error = setpoint - currentTemp;

        charts.drawMembershipFunctions('mf-error-canvas', engine.errorMFs, error, [-30, 30], 'mf-error-legend');
        charts.drawMembershipFunctions('mf-rate-canvas', engine.rateMFs, rate, [-5, 5], 'mf-rate-legend');
        
        const result = engine.compute(error, rate);
        charts.drawMembershipFunctions('mf-output-canvas', engine.outputMFs, result.crispOutput, [-100, 100], 'mf-output-legend');
    }

    // ── Rules Table Builder ──
    function buildRulesTable() {
        const tbody = document.getElementById('rules-table-body');
        if (!tbody) return;

        const rateLabelsDisplay = [
            { key: 'NL', name: 'Neg Large' },
            { key: 'NS', name: 'Neg Small' },
            { key: 'ZE', name: 'Zero' },
            { key: 'PS', name: 'Pos Small' },
            { key: 'PL', name: 'Pos Large' }
        ];

        const outputClassMap = {
            CS: 'cool-strong',
            CM: 'cool-med',
            CL: 'cool-low',
            NC: 'no-change',
            HL: 'heat-low',
            HM: 'heat-med',
            HS: 'heat-strong'
        };

        let html = '';
        for (let ri = 0; ri < 5; ri++) {
            html += '<tr>';
            html += `<td class="row-header-cell">${rateLabelsDisplay[ri].key}<small>${rateLabelsDisplay[ri].name}</small></td>`;
            for (let ei = 0; ei < 5; ei++) {
                const output = engine.ruleBase[ri][ei];
                const cls = outputClassMap[output] || '';
                html += `<td class="${cls}">${output}<br><small>${engine.outputNames[output]}</small></td>`;
            }
            html += '</tr>';
        }
        tbody.innerHTML = html;
    }

    // ── Window Resize Handler ──
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            const activeSection = document.querySelector('.section.active');
            if (activeSection) {
                if (activeSection.id === 'membership') drawAllMembershipCharts();
                if (activeSection.id === 'simulation') {
                    updateSimulation();
                }
            }
        }, 150);
    });

    // ── Initial Render ──
    updateSimulation();

    // Draw MF charts once with a delay to ensure proper sizing
    setTimeout(() => {
        drawAllMembershipCharts();
    }, 200);
});
