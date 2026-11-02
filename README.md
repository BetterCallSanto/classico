# Classico — Technical Trainer Reference Video Hub

A mobile-first system built with **React**, **Vite**, **Tailwind CSS**, and **InsForge** (PostgreSQL, Storage, & Auth) designed for technical trainers to manage subjects, topics, and multi-tier YouTube recordings tagged with specific trainers.

---

## Features

- 📱 **90% Mobile-First Experience**: Designed with native-app feel, bottom navigation bar, swipeable pills, and touch ergonomics.
- 🎯 **3-Tier Reference Recordings**: For every class topic, attach **Primary (Main)**, **Secondary (Alternative)**, and **Tertiary (Deep Dive / Practice)** reference YouTube recordings.
- 👨‍🏫 **Trainer Tagging & Directory**: Tag class recordings with trainers (**Harshit**, **Rohit**, **Sharath**, **Shitij**, **Somanna**). Filter classes by trainer in a single tap.
- 🎬 **Smart YouTube Integration**: Automatic video ID parsing, live thumbnail preview, timestamp bookmarks, embedded modal player, and direct mobile deep linking (`Open in YouTube App`).
- ⚡ **InsForge Backend**: Realtime PostgreSQL database, Storage bucket for avatars, and InsForge Auth (Google/Gmail OAuth + Email).
- 🚀 **Netlify Ready**: Includes `_redirects` and `netlify.toml` for 1-click deployment.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Build for production
npm run build
```

---

## Netlify Deployment

1. Connect your GitHub repository to [Netlify](https://www.netlify.com).
2. Set the build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
3. Add the following Environment Variables in Netlify:
   - `VITE_INSFORGE_BASE_URL` = `https://8vtxixz6.ap-southeast.insforge.app`
   - `VITE_INSFORGE_ANON_KEY` = `anon_ec0efcd06be7df12285366e32bc39d9747ee94eb80c9e6a6369d461fbc1d119c`
