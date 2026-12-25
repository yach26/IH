# AgroTwin AI — Frontend Implementation Context

> This document is the frontend-specific source of truth.
> Before implementing, modifying, or restructuring frontend code, read this file
> together with the relevant project documentation in `docs/`.

---

# 1. PROJECT

## Name

AgroTwin AI

## Problem Statement

PSAI01 — Sustainable Fertilizer Usage Optimizer for Higher Yield

## Product

AgroTwin AI is an Agentic, Evidence-Grounded Digital Twin for Continuous Farm
Nutrient Monitoring and Sustainable Fertilizer Optimization.

The frontend represents a decision-support platform for farmers, agronomists,
and administrators.

AgroTwin is NOT a generic AI chatbot and NOT simply a fertilizer prediction UI.

The central product loop is:

OBSERVE
→ UNDERSTAND
→ PREDICT
→ OPTIMIZE
→ VALIDATE
→ RECOMMEND
→ MONITOR
→ DETECT CHANGE
→ RE-PLAN

The frontend should make this loop understandable through the product experience.

---

# 2. PRIMARY PRODUCT INNOVATIONS

The frontend must consistently reinforce the three primary USPs.

## USP 1 — Living Farm Digital Twin + Nutrient Ledger

Every field has a persistent digital representation containing:

- field identity
- farmer
- region
- area
- soil type
- crop
- variety
- sowing date
- growth stage
- target yield
- soil N/P/K
- pH
- organic carbon
- EC
- moisture
- environmental state
- weather
- historical fertilizer usage
- previous crops
- soil tests
- yield history
- current fertilizer plan
- nutrient requirement
- nutrient deficit
- fertilizer quantities
- application windows
- cost
- confidence

The UI should make the Digital Twin feel like a living representation of
the field rather than a static profile.

---

## USP 2 — Agentic Continuous Monitoring + Event-Driven Replanning

AgroTwin does not stop after generating a recommendation.

The system monitors conditions that affected the recommendation.

Example:

Recommendation
→ weather changes
→ monitoring agent detects change
→ existing plan may no longer be valid
→ event generated
→ orchestrator re-evaluates
→ optimizer runs again
→ validation
→ revised recommendation

The frontend should make this behavior visible.

This is one of the most important product stories.

---

## USP 3 — Evidence-Grounded Multi-Objective Optimization

The fertilizer plan is produced by the appropriate backend layers:

- agronomic rules
- soil state
- crop requirement
- weather
- historical data
- optimization
- validation

The LLM must NOT generate fertilizer quantities.

The frontend only displays the calculated result returned by the backend.

---

# 3. CRITICAL FRONTEND RULE

The frontend is a visualization and interaction layer.

It is NOT an agronomic calculation engine.

Never calculate or invent:

- fertilizer quantities
- crop nutrient requirements
- yield improvements
- soil health improvements
- nutrient efficiency
- agronomic thresholds
- fertilizer dosage
- weather risk thresholds

inside React components.

These must come from the backend/model/rule/optimizer layer.

The frontend may calculate purely visual/UI values such as:

- chart dimensions
- percentages for a progress bar when the backend explicitly supplies
  the corresponding normalized value
- layout
- animation state
- interpolation for visual rendering where it does not imply a new
  agronomic prediction

When backend data is unavailable, use clearly isolated demo/mock data.

Never present fabricated demo values as real model predictions.

---

# 4. SOURCE OF TRUTH

Before making architectural decisions, inspect:

- docs/00_CONTEXT.md
- docs/01_PROJECT_OVERVIEW.md
- docs/02_DIGITAL_TWIN_AND_LEDGER.md
- docs/03_DATABASE_SCHEMA.md
- docs/04_MULTI_AGENT_ARCHITECTURE.md
- docs/05_RECOMMENDATIONS_PIPELINE.md
- docs/06_AGENTIC_RAG.md
- docs/07_OPTIMIZATION_AND_RULES.md
- docs/08_MONITORING_AND_EVENT_*.md
- docs/09_API_BACKEND.md
- docs/10_FRONTEND_AND_UX.md
- docs/11_OCR_PIPELINE.md
- docs/12_WEATHER_INTEGRATION.md
- docs/13_WHAT_IF_AND_VISUALIZER*.md
- docs/14_SAFETY_CONFIDENCE_*.md
- docs/15_DEPLOYMENT_*.md
- docs/IMPLEMENTATION_ORDER.md

If a filename differs slightly, locate the corresponding numbered document.

Do not invent architecture that conflicts with these documents.

If documentation and an existing implementation conflict:

1. inspect the implementation
2. inspect the relevant documentation
3. do not silently rewrite backend behavior
4. preserve existing working functionality
5. flag the conflict clearly before making architectural changes

---

# 5. FRONTEND PAGES

The frontend consists of five primary experiences.

## PAGE 1 — LANDING PAGE

Purpose:

Explain AgroTwin and its core architecture to judges and users.

The landing page should communicate:

Farm conditions change.
AgroTwin remembers.
AgroTwin monitors.
AgroTwin detects.
AgroTwin re-evaluates.

It should introduce:

- Digital Twin
- Nutrient Ledger
- Continuous Monitoring
- Evidence-Grounded Optimization
- Proof-Carrying Recommendations
- What-If Simulation
- Pilot regions

It should NOT become a generic AI startup landing page.

---

# PAGE 2 — FARMER DASHBOARD / LIVING DIGITAL TWIN

Purpose:

Answer:

"What is happening on my field right now?"

The dashboard should expose:

- field identity
- crop
- growth stage
- soil state
- N/P/K
- soil health indicators
- current recommendation
- fertilizer/application plan
- cost
- confidence
- weather
- environmental context
- historical memory
- nutrient ledger
- active monitoring alerts
- data quality
- latest update

Important actions:

- Why this plan?
- Simulate
- Upload soil report
- View evidence

The dashboard should clearly communicate that the field is continuously monitored.

---

# PAGE 3 — WHAT-IF + VISUAL GROWTH SIMULATOR

Purpose:

Answer:

"What happens if I change the plan?"

The simulator compares:

CURRENT PLAN
vs
WHAT-IF PLAN

Possible supported scenario inputs include:

- fertilizer changes
- application delay
- rainfall scenario
- irrigation changes
- fertilizer substitution
- target yield

Only expose controls actually supported by the backend.

The simulator sends the scenario to the backend and displays returned outputs.

Possible outputs:

- projected yield/outcome band
- cost
- soil-health signal
- nutrient-use signal
- risk
- confidence

Do not fabricate unsupported outputs.

---

# 6. CROP VISUALIZER

Pilot regions and crops:

## Jalgaon

- Banana
- Cotton

## Kolhapur

- Sugarcane
- Rice

The visualizer must be crop-agnostic at the architecture level.

Do NOT build a separate simulator page for each crop.

Use one reusable visualizer with crop-specific assets/configuration.

Concept:

Crop
→ Crop Model
→ Growth Stage
→ Visual State

The visualizer may respond to backend-supported signals such as:

- growth stage
- vigor
- nutrient sufficiency
- water stress
- outcome band

The visualizer is ONLY a rendering layer.

It must never become an additional prediction engine.

If the underlying model does not support a visual claim,
use a neutral/default visual state.

---

# 7. PAGE 4 — EXPLAINABILITY / PROOF-CARRYING RECOMMENDATION

Purpose:

Answer:

"Why did AgroTwin recommend this?"

Every recommendation should make it possible to understand:

WHAT?
HOW MUCH?
WHEN?
WHY?
BASED ON WHAT?
HOW SURE ARE WE?

The page should expose, where supplied by the backend:

- recommendation
- nutrient gap
- crop requirement
- soil information
- weather context
- historical context
- optimization factors
- agronomic constraints
- RAG evidence
- confidence
- uncertainty
- data quality
- validation state
- model/rule versions
- provenance
- audit information

RAG is an evidence/context layer.

RAG does NOT calculate fertilizer quantities.

The frontend should display retrieved evidence and metadata supplied by
the RAG system.

---

# PAGE 5 — AGRONOMIST / ADMIN COMMAND CENTER

Purpose:

Provide operational and expert oversight.

The page should expose, where supported:

- active farms
- active plans
- alerts
- flagged recommendations
- low-confidence recommendations
- stale data
- weather conflicts
- validation issues
- agent activity
- system health
- RAG retrieval health
- model version
- weather API status
- recent agent actions
- expert overrides
- audit events

The command center should visually communicate:

FIELD CHANGE
↓
MONITORING
↓
EVENT
↓
ORCHESTRATOR
↓
RE-EVALUATION
↓
OPTIMIZER
↓
VALIDATION
↓
UPDATED PLAN

Do not create fake autonomous-agent activity.

---

# 8. DESIGN SYSTEM

The visual language must be:

- clean
- professional
- modern
- light
- restrained
- spacious
- data-focused
- agricultural without looking rustic
- suitable for a serious SaaS product

Think:

modern fintech
+
healthcare decision-support
+
premium agricultural technology

NOT:

AI dashboard template
cyberpunk
gaming UI
crypto dashboard
developer tool
generic chatbot

---

# 9. COLOR DIRECTION

Primary background:

warm off-white / very light beige

Surfaces:

white

Primary text:

deep slate

Secondary text:

muted slate/gray

Primary accent:

restrained agricultural green / teal

Warning:

muted terracotta/orange

Error:

restrained red

Success:

natural green

Do not use neon colors.

Do not make the entire UI green.

Color should communicate state, not decoration.

---

# 10. ABSOLUTELY AVOID AI-SLOP

Do NOT use:

- neon green
- neon blue
- dark cyberpunk backgrounds
- excessive glassmorphism
- glowing borders
- glowing buttons
- giant gradients
- excessive gradients behind cards
- giant AI brain illustrations
- circuit-board graphics
- random futuristic agriculture imagery
- floating 3D objects everywhere
- excessive badges
- excessive pill-shaped containers
- huge rounded cards
- dozens of tiny KPI cards
- unnecessary charts
- decorative graphs with no meaning
- excessive animations
- excessive particle effects
- fake terminal interfaces
- giant "AI POWERED" labels
- meaningless percentages
- fake confidence numbers
- stock-photo-heavy UI

Avoid visual noise.

Whitespace is a feature.

---

# 11. NAVIGATION

Use a TOP NAVIGATION.

Do NOT use a permanent left sidebar.

Global structure:

AgroTwin AI

Overview
Farm
Simulator
Insights
Command Center

Right side:

Region / Field selector
Notifications
Profile

The exact labels may be adjusted if the existing routing architecture requires it.

The navigation must remain visually consistent across authenticated pages.

---

# 12. INFORMATION HIERARCHY

Every page should have:

1. Page title
2. Short explanation
3. Primary decision/action
4. Supporting information
5. Secondary technical information

Do not show every available piece of data at once.

The farmer should see decisions first.

The agronomist should see evidence and operational state.

The administrator should see system health.

---

# 13. COMPONENT ARCHITECTURE

Build reusable components.

Suggested structure:

src/
  components/
    ui/
    navigation/
    charts/
    farm/
    simulator/
    explainability/
    command/
    landing/

  pages/

  layouts/

  services/

  hooks/

  types/

  data/
    mock/

  lib/

  assets/
    crops/

Avoid duplicated UI implementations.

If two pages need the same component, create one shared component.

---

# 14. DATA ARCHITECTURE

Frontend should consume typed API/domain objects.

Use:

services/
for API calls

types/
for domain/API types

hooks/
for data fetching/state

data/mock/
for temporary mock data

Do NOT put large mock objects directly into page components.

Do NOT couple components directly to fetch/axios calls.

Example conceptual flow:

API
↓
service
↓
hook
↓
typed data
↓
component

---

# 15. MOCK DATA

Mock data is allowed during frontend development.

However:

- isolate it
- label it clearly
- keep the shape aligned with backend contracts
- make it easy to replace
- never imply that fabricated values are real model output

When possible use:

data/mock/farm.ts
data/mock/recommendation.ts
data/mock/simulation.ts
data/mock/events.ts
data/mock/evidence.ts

---

# 16. LOADING / ERROR / EMPTY / LOW-CONFIDENCE STATES

Every important data-driven component should support:

Loading
Empty
Error
Stale
Low Confidence
Needs Review
Unavailable

Do not make every state look successful.

AgroTwin must be able to abstain.

If the backend says:

"No recommendation"

the frontend must be capable of displaying:

"AgroTwin is not issuing a recommendation yet."

along with the reason and next action.

---

# 17. RESPONSIVE DESIGN

Desktop-first because the hackathon demo will primarily use desktop screens.

Still support:

- laptop
- tablet
- mobile

Use:

CSS grid
Flexbox
responsive breakpoints
max-width containers

Avoid:

- fixed-width pages
- horizontal overflow
- hardcoded screen dimensions
- absolute-positioned dashboard layouts

---

# 18. 3D PERFORMANCE

The crop visualizer should:

- lazy-load crop models
- load only the selected crop model
- use GLB/GLTF where possible
- provide a fallback if WebGL/model loading fails
- avoid loading all four models simultaneously
- keep lighting simple
- keep camera controls restrained

The 3D visualizer should enhance understanding, not dominate the page.

---

# 19. ACCESSIBILITY

Use:

- semantic HTML
- keyboard-accessible controls
- readable contrast
- meaningful labels
- accessible buttons
- alt text where applicable
- visible focus states

Do not rely only on color to communicate status.

---

# 20. ANIMATION

Animation should communicate:

- loading
- state changes
- transitions
- monitoring events
- growth timeline

Avoid decorative animation.

No constant floating elements.

No excessive parallax.

No flashy page transitions.

---

# 21. SECURITY / ROLE MODEL

The project has different user roles.

Conceptually:

Farmer
Agronomist
Administrator

Frontend must respect backend authorization once connected.

Do not treat frontend hiding as actual security.

Never assume that hiding a button is sufficient authorization.

---

# 22. API INTEGRATION

Do not invent endpoints.

Before connecting a page to the backend:

1. inspect docs/09_API_BACKEND.md
2. inspect the actual backend routes
3. use the existing API contract
4. create a frontend service
5. create typed response/request models

If an endpoint does not exist yet:

use a mock service.

Do not create fake network calls just to make a UI look functional.

---

# 23. ROUTING

Create a clean route structure appropriate to the existing frontend architecture.

Conceptually:

/
/dashboard
/simulator
/recommendations/:id
/command-center

Do not break existing routes.

If the project already has a routing system, extend it rather than replacing it.

---

# 24. PRODUCT STORY

The five pages must feel like one continuous product.

The intended user journey is:

LANDING
↓
FIELD
↓
DIGITAL TWIN
↓
CURRENT RECOMMENDATION
↓
WHY THIS PLAN?
↓
WHAT-IF
↓
MONITORING EVENT
↓
RE-EVALUATION
↓
REVISED PLAN

The frontend should make this story easy to demonstrate.

---

# 25. DEMO STORY

The main hackathon demonstration is:

1. Farmer onboarding
2. Soil report upload
3. OCR extracts soil values
4. Farmer confirms values
5. Digital Twin created
6. Crop and growth stage selected
7. Weather context loaded
8. Recommendation generated
9. User opens "Why this plan?"
10. Evidence and confidence shown
11. User opens What-If
12. Scenario changed
13. Simulation runs
14. Crop visualization changes based on supported model outputs
15. Weather forecast changes
16. Monitoring agent detects changed assumptions
17. Existing plan is flagged
18. System re-evaluates
19. Revised recommendation is displayed

The frontend should support this story.

---

# 26. WHAT NOT TO BUILD

Do NOT turn AgroTwin into:

- disease detector
- fertilizer marketplace
- generic weather app
- generic chatbot
- drone dashboard
- irrigation-control system
- random AI assistant
- social media feed
- e-commerce platform

Every feature must reinforce:

continuous nutrient monitoring
+
sustainable fertilizer decision support.

---

# 27. IMPLEMENTATION STRATEGY

Build the frontend in five phases.

PHASE 1:
Landing Page

PHASE 2:
Farmer Dashboard / Living Digital Twin

PHASE 3:
What-If + Visual Growth Simulator

PHASE 4:
Explainability / Proof-Carrying Recommendation

PHASE 5:
Agronomist / Admin Command Center

Do not build all five pages simultaneously.

Complete each phase cleanly before moving to the next.

---

# 28. IMPLEMENTATION RULE

Before writing code for a phase:

1. inspect the existing repository
2. inspect current frontend files
3. inspect relevant docs
4. identify existing reusable components
5. identify existing dependencies
6. identify API contracts
7. make a short implementation plan
8. then implement

Do not blindly overwrite existing code.

Preserve working functionality.

---

# 29. CODE QUALITY

Prefer:

- small components
- typed props
- reusable components
- clear naming
- separation of concerns
- service/API layer
- predictable state management
- minimal dependencies

Avoid:

- giant components
- duplicated markup
- inline massive mock datasets
- magic numbers
- hardcoded API URLs
- frontend business logic mixed into presentation
- unnecessary libraries

---

# 30. FINAL DESIGN PRINCIPLE

The frontend should communicate:

"AgroTwin is a serious decision-support system that continuously understands
the state of a farm and adapts its fertilizer plan when conditions change."

It should NOT communicate:

"Here is an AI dashboard with lots of cards."

Priorities:

CLARITY
>
PRODUCT COHERENCE
>
TRACEABILITY
>
USABILITY
>
VISUAL POLISH
>
DECORATION

When uncertain, choose the simpler interface.