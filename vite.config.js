import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  
  // ✅ NEW - Build optimization
  build: {
    // Code splitting
    rollupOptions: {
      output: {
        manualChunks: {
          // Split vendor chunks
          vendor: ['react', 'react-dom'],
          ui: ['lucide-react'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
    // Minify with terser
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    // Target modern browsers
    target: 'es2020',
    // Generate sourcemaps for production
    sourcemap: true,
    // Chunk size warning limit
    chunkSizeWarningLimit: 1000,
  },

  // ✅ NEW - Development server
  server: {
    port: 5173,
    open: true,
  },

  // ✅ NEW - Preview server
  preview: {
    port: 5173,
  },

  // ✅ NEW - Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react', '@supabase/supabase-js'],
  },
})