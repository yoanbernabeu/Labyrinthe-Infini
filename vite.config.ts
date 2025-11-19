import { defineConfig } from 'vite'

export default defineConfig({
  // Configuration pour le rendu pixelisé
  css: {
    modules: {
      localsConvention: 'camelCase'
    }
  },
  // Base path pour GitHub Pages (utilisez le nom de votre repo)
  // Si votre repo est à la racine de votre compte GitHub, laissez vide
  // Sinon, utilisez '/nom-du-repo/'
  base: process.env.NODE_ENV === 'production' ? '/InfinitWolfenstein/' : '/',
})

