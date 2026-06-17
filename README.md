# BigQuery Release Notes Explorer & Share Utility

A sleek, premium web application built with **Python Flask** and **Vanilla HTML, CSS, and JavaScript** that fetches, structures, and displays the official Google Cloud BigQuery release notes. It comes equipped with a custom **X/Twitter Composer** that generates formatted, character-count validated drafts to easily share updates.

---

## ✨ Features

- **Automated RSS Parser**: Fetches Google Cloud's official BigQuery Atom feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) and parses daily entries into clean, separate update cards.
- **Categorized Badges**: Automatically groups release notes into styled category tags: **Features** (Green), **Issues/Fixes** (Red), **Deprecations** (Yellow), and general **Updates** (Cyan).
- **Server-Side Cache**: Implements an in-memory caching mechanism (10-minute TTL) to minimize redundant requests to Google and maximize page speed.
- **Refresh & Fetch**: A manual refresh button bypasses cache to force-fetch live feed updates directly.
- **Search & Filter**: Real-time JavaScript search filters titles, content text, and categories instantly.
- **Interactive X/Twitter Intent Composer**:
  - Highlights any update, generates a draft containing the update type, truncated text, and source link.
  - Implements a live circular SVG character-count progress ring that alerts the user when approaching or exceeding the 280-character limit.
  - Uses the official Twitter Web Intent URL scheme to securely open the tweet composer page without requiring any API keys.
- **Responsive Dark Theme**: Built with a sleek dark slate background, neon accents, transitions, and mobile-friendly media queries.

---

## 🛠️ Tech Stack

- **Backend**: Python 3, Flask (RESTful APIs & routing)
- **Frontend**: HTML5, Vanilla CSS3 (custom CSS variables & keyframe animations), Vanilla JavaScript (ES6)
- **Icons**: Lucide Icons
- **Fonts**: Inter (Google Fonts)

---

## 📁 File Structure

```text
bq-releases-notes/
├── app.py                  # Flask backend server & RSS parsing logic
├── .gitignore              # Git ignore configuration
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Web page structural layout & modal dialogs
└── static/
    ├── app.js              # Frontend controller, REST client, and filtering
    └── style.css           # Styling, dark mode theme, and transitions
```

---

## 🚀 Getting Started

Follow these steps to run the application locally on your machine.

### Prerequisites
Make sure you have **Python 3** installed on your system.

### 1. Install Dependencies
Install Flask using pip:
```bash
pip3 install Flask
```

### 2. Run the Application
Start the Flask server:
```bash
python3 app.py
```

By default, the server runs on port **`5050`** to prevent AirPlay conflicts on macOS.

### 3. Open in Browser
Visit the application at:
[**http://127.0.0.1:5050**](http://127.0.0.1:5050)

---

## 🌐 Deploying & Sharing

This project is configured to easily connect with Git.

### Add to Git
```bash
git add README.md
git commit -m "docs: Add detailed README file"
git push origin main
```
