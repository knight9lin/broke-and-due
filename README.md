# Broke & Due — Survive Finals Week on $42

> Built from scratch during **Larpathon (Dec 22, 2026)** · Live Browser Game: https://knight9lin.github.io/broke-and-due/

## The Real Problem
Surviving college finals week on a tight budget ($42 left until month-end) means fighting four overlapping pressures at once: four looming assignments, endless group-chat/doomscroll notifications, tempting late-night takeout vs. cheap cooking, and burnout from skipping sleep.

## How Broke & Due Turns It Into a Playable AI Game
Instead of scripted static levels, **Broke & Due** puts an **online Contextual UCB1 Multi-Armed Bandit AI Director** at the core of a 60fps explorable 2D campus world:

| Game Element | The Real-Life Problem | How You Solve It |
| :--- | :--- | :--- |
| **5 Explorable Campus Zones** | Juggling rest, studying, food, cash, and deadlines across a busy week. | Navigate between **Dorm 402**, **Quiet Library**, **Budget Canteen**, **Bounty Cafe**, and **Exam Hall**—or take the high-speed **Quad Shortcut** (+32% speed). |
| **Adaptive UCB1 AI Director** | Distractions and impulse traps always hit when you are most vulnerable. | The AI tracks your live habits (shield blocks, impulse clicks, zone camping, energy/wallet) and updates tactic Q-values in real time—exposed transparently in the **Live AI Brain HUD**. |
| **Focus Shield (`SPACE`) + Mute (`F`)** | 20+ notifications ambush your study sessions. | Trigger Do-Not-Disturb Focus Shield to deflect homing red-dot pings into **Flow Combo** multipliers (`2.6×`) and free assignment progress. |
| **Wallet (`$42`) vs. Impulse Traps** | Convenience takeout drains a tight monthly budget fast. | Dodge `$11` flash-delivery traps, prep `$4` meals at **Budget Canteen**, or code a quick `+$16` gig at **Bounty Cafe** when cash runs low. |
| **3 Modes + Coping Debrief** | Every finals week feels different. | Play **Finals Survival**, deterministic **Daily Seed Challenge**, or **90s Exam-Eve Crunch**, then read your AI Behavioral Coping Debrief. |

## Quick Start & Tests
```bash
npm test      # Runs 8/8 automated unit tests (world map, UCB1 AI adaptation, economy, shield, daily seed)
npx serve .   # Play locally in browser
```

## Optional BYOK Live LLM Mode
Open the **Optional BYOK Live LLM Twist** drawer in the right-hand AI Brain panel to connect a free Groq, OpenAI, OpenRouter, or local Ollama endpoint directly from browser memory (zero backend, zero API key storage) and inject bespoke live campus events mid-run.

## License
MIT License — see [LICENSE](./LICENSE).
