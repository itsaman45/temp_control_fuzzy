# Fuzzy Temperature Controller

An interactive Soft Computing mini project that demonstrates temperature control using Fuzzy Logic (Mamdani inference + Centroid defuzzification).

## Overview

This project simulates a temperature control system where:
- Input 1: Temperature error = setpoint - current temperature
- Input 2: Rate of temperature change (deg C/min)
- Output: Control effort from -100% (cooling) to +100% (heating)

The interface visualizes:
- Live system status and fuzzy output gauge
- Active fuzzy rules
- Fuzzified input memberships
- Membership function charts
- Rule matrix and theory section

## Current Interaction Flow

1. Set values using sliders:
- Desired Temperature (Setpoint)
- Current Room Temperature
- Rate of Change

2. Click Compute.

3. The app computes and updates:
- Crisp output percentage
- Action label (for example: Heat Strong, Cool Slow)
- Gauge and status text
- Active rules list
- Fuzzified input values
- Temperature history chart

Note: Auto Simulation has been removed. Computation is manual via the Compute button.

## Project Structure

- app.js: Main controller, event handling, UI updates
- fuzzy-engine.js: Fuzzy logic engine (membership functions, rules, inference, defuzzification)
- charts.js: Canvas rendering (gauge, history chart, membership charts)
- index.html: App layout and sections
- styles.css: Theme, layout, and component styles

## Fuzzy Logic Details

### Input Membership Sets

Temperature Error labels:
- NL, NS, ZE, PS, PL

Rate labels:
- NL, NS, ZE, PS, PL

### Output Membership Sets

Output labels:
- CS, CM, CL, NC, HL, HM, HS

Mapped names:
- CS: Cool Strong
- CM: Cool Medium
- CL: Cool Slow
- NC: No Change
- HL: Heat Slow
- HM: Heat Medium
- HS: Heat Strong

### Inference Method

- Rule base: 25 IF-AND-THEN rules (5 x 5)
- AND operator: min
- Aggregation: max
- Defuzzification: centroid

Centroid formula:

z* = sum(mu(z) * z) / sum(mu(z))

## How To Run

This is a static frontend project.

Option 1:
- Open index.html directly in a browser.

Option 2 (recommended):
- Open the folder in VS Code.
- Use Live Server extension or any static server.
- Start the server and open the provided localhost URL.

## Customization Ideas

- Tune membership function ranges in fuzzy-engine.js
- Modify the 25-rule matrix in fuzzy-engine.js
- Change gauge/action thresholds in app.js
- Adjust visual style in styles.css

## Educational Scope

This project is designed for learning and demonstration of fuzzy control concepts in soft computing courses.
