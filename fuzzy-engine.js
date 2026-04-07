/**
 * Fuzzy Logic Engine for Temperature Control
 * Implements: Membership Functions, Rule Evaluation, Centroid Defuzzification
 */

class FuzzyEngine {
    constructor() {
        // ── Input: Temperature Error (Setpoint - Current) ──
        // Linguistic Variables: NL (Negative Large), NS (Negative Small), ZE (Zero), PS (Positive Small), PL (Positive Large)
        this.errorMFs = {
            NL: { type: 'trap', params: [-30, -30, -15, -5] },
            NS: { type: 'tri',  params: [-10, -5, 0] },
            ZE: { type: 'tri',  params: [-3, 0, 3] },
            PS: { type: 'tri',  params: [0, 5, 10] },
            PL: { type: 'trap', params: [5, 15, 30, 30] }
        };

        // ── Input: Rate of Change (°C/min) ──
        // Linguistic Variables: NL, NS, ZE, PS, PL
        this.rateMFs = {
            NL: { type: 'trap', params: [-5, -5, -3, -1] },
            NS: { type: 'tri',  params: [-2.5, -1, 0] },
            ZE: { type: 'tri',  params: [-0.8, 0, 0.8] },
            PS: { type: 'tri',  params: [0, 1, 2.5] },
            PL: { type: 'trap', params: [1, 3, 5, 5] }
        };

        // ── Output: Heater/Cooler Power ──
        // CS (Cool Strong), CM (Cool Medium), CL (Cool Low), NC (No Change), HL (Heat Low), HM (Heat Medium), HS (Heat Strong)
        this.outputMFs = {
            CS: { type: 'trap', params: [-100, -100, -80, -50] },
            CM: { type: 'tri',  params: [-70, -50, -25] },
            CL: { type: 'tri',  params: [-40, -20, 0] },
            NC: { type: 'tri',  params: [-15, 0, 15] },
            HL: { type: 'tri',  params: [0, 20, 40] },
            HM: { type: 'tri',  params: [25, 50, 70] },
            HS: { type: 'trap', params: [50, 80, 100, 100] }
        };

        // ── Rule Base (25 Rules) ──
        // rules[rateIndex][errorIndex] = output linguistic variable
        // Rows: Rate (NL, NS, ZE, PS, PL)
        // Cols: Error (NL, NS, ZE, PS, PL)
        this.ruleBase = [
            // Rate=NL (temp decreasing fast)
            ['CS', 'CM', 'CL', 'NC', 'HL'],
            // Rate=NS (temp decreasing slowly)
            ['CS', 'CM', 'NC', 'HL', 'HM'],
            // Rate=ZE (temp stable)
            ['CS', 'CL', 'NC', 'HL', 'HS'],
            // Rate=PS (temp increasing slowly)
            ['CM', 'CL', 'NC', 'HM', 'HS'],
            // Rate=PL (temp increasing fast)
            ['CL', 'NC', 'HL', 'HM', 'HS']
        ];

        this.errorLabels = ['NL', 'NS', 'ZE', 'PS', 'PL'];
        this.rateLabels = ['NL', 'NS', 'ZE', 'PS', 'PL'];
        this.outputLabels = ['CS', 'CM', 'CL', 'NC', 'HL', 'HM', 'HS'];

        // Human-readable names
        this.outputNames = {
            CS: 'Cool Strong',
            CM: 'Cool Medium',
            CL: 'Cool Low',
            NC: 'No Change',
            HL: 'Heat Low',
            HM: 'Heat Medium',
            HS: 'Heat Strong'
        };

        this.errorNames = {
            NL: 'Neg Large',
            NS: 'Neg Small',
            ZE: 'Zero',
            PS: 'Pos Small',
            PL: 'Pos Large'
        };

        this.rateNames = {
            NL: 'Neg Large',
            NS: 'Neg Small',
            ZE: 'Zero',
            PS: 'Pos Small',
            PL: 'Pos Large'
        };
    }

    /**
     * Evaluate a single membership function at a given value
     */
    evaluateMF(mf, x) {
        if (mf.type === 'tri') {
            const [a, b, c] = mf.params;
            if (x <= a || x >= c) return 0;
            if (x <= b) return (x - a) / (b - a);
            return (c - x) / (c - b);
        } else if (mf.type === 'trap') {
            const [a, b, c, d] = mf.params;
            if (x <= a || x >= d) return 0;
            if (x >= b && x <= c) return 1;
            if (x < b) return (x - a) / (b - a);
            return (d - x) / (d - c);
        }
        return 0;
    }

    /**
     * Fuzzify a crisp value using a set of membership functions
     */
    fuzzify(value, mfSet) {
        const result = {};
        for (const [label, mf] of Object.entries(mfSet)) {
            result[label] = this.evaluateMF(mf, value);
        }
        return result;
    }

    /**
     * Evaluate all rules and return active rules with their strengths
     */
    evaluateRules(errorFuzzy, rateFuzzy) {
        const activeRules = [];

        for (let ri = 0; ri < this.rateLabels.length; ri++) {
            const rateLabel = this.rateLabels[ri];
            const rateDegree = rateFuzzy[rateLabel];

            for (let ei = 0; ei < this.errorLabels.length; ei++) {
                const errorLabel = this.errorLabels[ei];
                const errorDegree = errorFuzzy[errorLabel];

                // AND = minimum
                const strength = Math.min(errorDegree, rateDegree);

                if (strength > 0.001) {
                    const outputLabel = this.ruleBase[ri][ei];
                    activeRules.push({
                        errorLabel,
                        rateLabel,
                        outputLabel,
                        strength,
                        description: `IF Error=${this.errorNames[errorLabel]} AND Rate=${this.rateNames[rateLabel]} THEN ${this.outputNames[outputLabel]} (${(strength * 100).toFixed(1)}%)`
                    });
                }
            }
        }

        return activeRules;
    }

    /**
     * Defuzzify using Centroid (Center of Gravity) method
     */
    defuzzify(activeRules) {
        if (activeRules.length === 0) return 0;

        const resolution = 201; // number of sample points
        const min = -100;
        const max = 100;
        const step = (max - min) / (resolution - 1);

        let numerator = 0;
        let denominator = 0;

        for (let i = 0; i < resolution; i++) {
            const z = min + i * step;

            // Find maximum membership for this output value across all active rules (MAX aggregation)
            let maxMembership = 0;
            for (const rule of activeRules) {
                const mf = this.outputMFs[rule.outputLabel];
                const rawMembership = this.evaluateMF(mf, z);
                // Clip by rule strength (Mamdani implication)
                const clippedMembership = Math.min(rawMembership, rule.strength);
                maxMembership = Math.max(maxMembership, clippedMembership);
            }

            numerator += z * maxMembership;
            denominator += maxMembership;
        }

        if (denominator === 0) return 0;
        return numerator / denominator;
    }

    /**
     * Run the complete fuzzy inference cycle
     * @param {number} error - Temperature error (setpoint - current), range approx [-30, 30]
     * @param {number} rate - Rate of change (°C/min), range approx [-5, 5]
     * @returns {Object} Full result with fuzzified inputs, active rules, and crisp output
     */
    compute(error, rate) {
        // Clamp inputs
        error = Math.max(-30, Math.min(30, error));
        rate = Math.max(-5, Math.min(5, rate));

        // Step 1: Fuzzification
        const errorFuzzy = this.fuzzify(error, this.errorMFs);
        const rateFuzzy = this.fuzzify(rate, this.rateMFs);

        // Step 2: Rule Evaluation
        const activeRules = this.evaluateRules(errorFuzzy, rateFuzzy);

        // Step 3: Defuzzification (Centroid)
        const crispOutput = this.defuzzify(activeRules);

        return {
            error,
            rate,
            errorFuzzy,
            rateFuzzy,
            activeRules,
            crispOutput: Math.max(-100, Math.min(100, crispOutput))
        };
    }
}

// Export as global
window.FuzzyEngine = FuzzyEngine;
