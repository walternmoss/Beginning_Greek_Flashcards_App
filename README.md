# Beginning Ancient Greek — Flashcards & Lookup

A lightweight, offline-capable Progressive Web App (PWA) built around the **1,015-word Beginning Ancient Greek vocabulary list**. Designed for fast, low-friction daily review on desktop, iPad, or iPhone without heavy philological machinery.

## Features
- **3D Flip Flashcards:** Study Greek → English, English → Greek, or Greek → Forms & Meaning (`Space` to flip, `←`/`→` or swipe to navigate, `1`/`2`/`3` to rate recall).
- **Beginner-Tailored Study Helpers:**
  - **Noun Articles Toggle (`ὁ / ἡ / τό`):** Automatically prepends the definite article to nouns based on grammatical gender so you internalize gender alongside the lemma.
  - **Forms & Principal Parts Toggle:** Show or hide genitive endings, adjective terminations, and verb principal parts on the card front.
  - **Focus Mode:** Hides the filter bar for distraction-free review.
- **Smart Beginner Filters:**
  - **Part of Speech:** Nouns (405), Verbs (285), Adjectives (173), Adverbs/Particles (64), Numbers/Quantifiers (49), Conjunctions/Particles (18), Pronouns/Determiners (18), Prepositions (3).
  - **Grammar / Declension / Gender:** Dynamically filters by 1st/2nd/3rd Declension, gender `(m.)`/`(f.)`/`(n.)`, Regular `-ω`, Contract `-ω`, Deponent/Middle, `-μι`/Irregular verbs, and 2-ending, 3-ending, Comparative, or Superlative adjectives.
  - **Alphabetical (`Α–Ω`) & Session Cap (`15 / 25 / 50` cards):** Drill targeted letter ranges or bite-sized sets.
- **Accent-Insensitive Search & Word List View:** Switch to the searchable Word List anytime to look up Greek words (with or without diacritics) or English glosses.
- **Offline PWA & Local Progress:** Saves mastery states locally in `localStorage` and caches all assets via `sw.js` for GitHub Pages deployment.

## Deployment (GitHub Pages)
Push the contents of this folder to a new GitHub repository (e.g., `walternmoss/Beginning-Greek-Flashcards`) and enable **Settings → Pages → Deploy from branch (`main` / root)**.
