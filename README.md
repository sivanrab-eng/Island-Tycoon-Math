# 🏝️ Island Tycoon Math

משחק מתמטיקה חינוכי בסגנון Idle Tycoon — בנה את האי שלך על ידי פתרון תרגילי חשבון!

## 🎮 איך משחקים

1. **לחץ על בניין** כדי לבנות או לשדרג אותו
2. **פתור תרגיל מתמטיקה** כדי להשלים את השדרוג
3. **אסוף מטבעות** שהבניינים מייצרים אוטומטית
4. **עלה רמות** וצבור נקודות ניסיון

## 🧮 נושאי לימוד

- **שברים** — כפל שברים
- **אחוזים** — חישוב אחוזים
- **נפח** — חישוב נפח תיבות
- **יחס** — חישוב יחסים

## 🛠️ טכנולוגיה

- React + Vite
- Mobile-first design
- Modular Math Engine

## 🚀 התקנה

```bash
npm install
npm run dev
```

## 📦 Build

```bash
npm run build
```

## 📝 הוספת נושאי לימוד

ניתן להוסיף מודולים חדשים פשוט על ידי הוספת אובייקט ל-`MathModules` ב-`App.jsx`:

```javascript
MathModules.NewTopic = {
  label: "נושא חדש",
  icon: "📐",
  generate: (difficulty) => {
    // Generate question logic
    return { text: "...", correct: 42, category: "NewTopic" };
  },
};
```
