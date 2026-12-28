# Cybernetic Overgrowth Portfolio (Three.js + Vite)

An interactive 3D portfolio website built with **Three.js** and **Vite**, themed in **obsidian dark, neon crimson, and living botanical green**.

## Features
- **3D Cybernetic Bust Hero**: Custom-sculpted glossy obsidian dome helmet, glowing crimson temple light curve, translucent red-tinted visor, circular mechanical ear turbines, and rear hydraulic cables.
- **Minimalist Top Navigation**: Ultra-light wide-tracked navigation bar with a full-screen overlay menu and live `BIO %` indicator.
- **Scroll Circular Arc + Red & Black Text Spill**: Scrolling curves the robot downward in a circular trajectory while erupting kinetic red-and-black typography directly from its live 3D position.
- **Bottom-Right Small Companion + Idle 3D Overgrowth**: After dipping at the end of the arc, the robot pops up at the bottom-right corner as a miniature 3D companion. Stop moving your mouse and procedural 3D trees, branches, climbing vines, moss, and 500+ instanced green leaves grow over the robot.
- **Mouse-Move Clearing**: Sweeping your cursor shakes loose fluttering 3D green leaves and restores the robot's crimson visor glow.

## Local Development
```bash
npm install
npm run dev
```

## Customize Your Portfolio
Edit `src/data/portfolio.js` to change your name, role, bio, projects, links, email, and the red/black words spilled during scroll.

## Deploy to Vercel
1. Push this repository to GitHub (or GitLab / Bitbucket).
2. Go to [vercel.com/new](https://vercel.com/new), import your repository, and click **Deploy** (`vercel.json` is already preconfigured for Vite).
3. Or deploy directly from the terminal with:
   ```bash
   npx vercel
   ```
   and `npx vercel --prod` when ready for production.
