import { defineConfig } from 'vite'

// Base path pour GitHub Pages
// Détection automatique du nom du repo depuis GitHub Actions, sinon utilisez 'Labyrinthe-Infini'
const REPO_NAME = process.env.REPO_NAME || 'Labyrinthe-Infini'
const base = process.env.GITHUB_PAGES === 'true' ? `/${REPO_NAME}/` : '/'

export default defineConfig({
  base,
  // Configuration pour le rendu pixelisé
  css: {
    modules: {
      localsConvention: 'camelCase'
    }
  }
})

