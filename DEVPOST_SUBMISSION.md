# Larpathon 2026 — Devpost Submission Copy (`Broke & Due`)

> **Hackathon URL**: https://larpathon1.devpost.com/  
> **Deadline**: December 22, 2026 at 6:00 PM IST (**20:30 Beijing Time**)  
> **Repo Created**: `2026-12-22T06:24:39Z` (**11:54 AM IST**, strictly after 11:45 AM IST kickoff)

---

### Project Name
`Broke & Due`

### Elevator Pitch / Tagline (Two Crisp Sentences — matches PDF brief!)
`Surviving finals week in a dorm with $42 left, four looming assignments, non-stop notifications, and zero energy feels like a constant tug-of-war between burning out and going broke. Broke & Due turns that real student survival loop into an explorable 2D campus game where an adaptive UCB1 AI Director learns your habits in real time and challenges you to counter distractions with Focus Shields, budget meal prep, and smart routing.`

### Try It Out Links
- **Playable Live Game**: `https://knight9lin.github.io/broke-and-due/`
- **Public GitHub Repo**: `https://github.com/knight9lin/broke-and-due`

### Built With (Tags)
`javascript`, `html5-canvas`, `reinforcement-learning`, `multi-armed-bandit`, `web-audio`, `game-dev`, `css3`, `nodejs`, `byok-llm`

---

### Project Story (Copy into Devpost "About the project")

Surviving finals week in a dorm with $42 left, four looming assignments, non-stop notifications, and zero energy feels like a constant tug-of-war between burning out and going broke. **Broke & Due** turns that real student survival loop into an explorable 2D campus game where an adaptive UCB1 AI Director learns your habits in real time and challenges you to counter distractions with Focus Shields, budget meal prep, power naps, and smart routing.

## How the Game Works
- **5 Explorable Campus Zones + Quad Shortcut**: Navigate between **Dorm Room 402** (power naps / $2.50 ramen), **Quiet Library** (2.3× study speed + Flow Combo), **Budget Canteen** ($4 meal prep), **Freelance Bounty Cafe** (+$16 cash gigs), and **Exam Hall Gate** (deliver 100% assignments), or cut across the **Quad Shortcut** (+32% speed) while dodging obstacles and steering Hallway NPCs.
- **Adaptive UCB1 Multi-Armed Bandit AI at the Heart of Gameplay (`engine/aiDirector.js`)**: Instead of static waves, a live reinforcement-learning AI profiles your movement, shield blocks, impulse clicks, wallet, and energy across 6 real-life chaos tactics (Notification Swarms, $11 Flash Delivery Baits, Dorm Noise Waves, Chatty Hallway NPCs, Group Project Flakes, and Surprise Micro-Bills). Every time you deflect a ping or dodge a bait, the AI updates its Q-values online—displayed transparently in the **Live AI Adversary Brain** HUD—and pivots to your actual weak spot.
- **3 Playable Modes & Post-Run AI Behavioral Debrief**: Play **Finals Week Survival**, deterministic **Daily Seed Challenge**, or frantic **90s Exam-Eve Crunch**—plus an optional **BYOK Live LLM Twist** panel (Groq / OpenAI / local Ollama straight from browser memory) and synthesized **Web Audio SFX**.
- **Built 100% from a Blank Repo After 11:45 AM IST**: Verified with `8/8` automated unit tests (`node --test`) and zero-dependency static deployment on GitHub Pages.
