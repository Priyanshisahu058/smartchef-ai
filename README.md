# 🍳 SmartChef AI

> **AI-powered personalized daily cooking & meal planning assistant** — built with pure HTML, CSS & JavaScript, powered by **Google Gemini AI**.

[![Live Demo](https://img.shields.io/badge/Live-Demo-FF6B6B?style=for-the-badge)](https://priyanshisahu058.github.io/smartchef-ai/)
[![Made with Gemini](https://img.shields.io/badge/Powered%20by-Gemini%20AI-4285F4?style=for-the-badge&logo=google)](https://aistudio.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🍽️ **Daily Meal Plans** | AI-generated Breakfast, Lunch & Dinner tailored to you |
| 💰 **Budget Analysis** | Visual breakdown of spending within your INR budget |
| 🛒 **Grocery List** | Auto-generated shopping list with quantities & prices |
| 💪 **Nutrition Score** | Calorie, protein, carbs, fiber & iron tracking |
| 🔄 **Substitutions** | Smart ingredient swaps to save money |
| ♻️ **Leftover Optimization** | Clever tips to reduce food waste |
| ⏱️ **Cook Time Estimates** | Per-meal timing that fits your schedule |
| 📱 **Fully Responsive** | Works perfectly on mobile, tablet & desktop |

---

## 🚀 Getting Started

### Option 1 — Open directly (no install needed)
```
1. Clone or download this repository
2. Open index.html in any modern browser
3. Click the ⚙️ gear icon and enter your Gemini API key
4. Fill in your preferences and click "Generate My Meal Plan"
```

### Option 2 — Serve locally
```bash
# Using Python
python -m http.server 8080

# Using Node.js
npx serve .

# Then visit: http://localhost:8080
```

### Get a Free Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy and paste it into SmartChef AI's API config modal

---

## 📁 Project Structure

```
smartchef-ai/
├── index.html      # Main HTML — full UI structure
├── styles.css      # Complete dark-theme design system
├── app.js          # Gemini AI integration & all logic
├── .gitignore
└── README.md
```

---

## 🎯 User Inputs

- **Budget** — Daily food budget in INR (₹100 – ₹5000)
- **People** — Number of people to cook for (1–20)
- **Diet** — Vegetarian / Non-Vegetarian / Vegan
- **Ingredients** — What you already have at home
- **Cooking Time** — 30 min / 1 hour / 2 hours
- **Preferences** — Diabetic-friendly, Jain, Low-carb, etc.

---

## 🖥️ Tech Stack

| Layer | Technology |
|---|---|
| Structure | HTML5 (semantic) |
| Styling | Vanilla CSS (glassmorphism, animations) |
| Logic | Vanilla JavaScript (ES2020) |
| AI Engine | Google Gemini 2.0 Flash / 1.5 Flash |
| Fonts | Inter + Playfair Display (Google Fonts) |

---

## 📸 Screenshots

> _Open `index.html` and generate a plan to see the full dashboard!_

---

## 🏆 Hackathon

This project was built for a cooking challenge hackathon. Key highlights:
- **Zero dependencies** — no npm, no build step, open `index.html` and go
- **Production-ready** — model fallback chain, error handling, HTML escaping
- **Accessible** — semantic HTML, keyboard-navigable, ARIA-friendly

---

## 📄 License

MIT © [Priyanshi Sahu](https://github.com/Priyanshisahu058)

---

<p align="center">🍽️ Made with ❤️ and Google Gemini AI</p>
