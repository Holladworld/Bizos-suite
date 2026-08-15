import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  
  // ✅ Build optimization
  build: {
    // ✅ Combine rollupOptions into ONE block
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['lucide-react'],
          supabase: ['@supabase/supabase-js'],
        },
        // ✅ Ensure JS files have proper extensions
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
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
    // ✅ Don't inline assets
    assetsInlineLimit: 0,
  },

  // Development server
  server: {
    port: 5173,
    open: true,
  },

  // Preview server
  preview: {
    port: 5173,
  },

  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react', '@supabase/supabase-js'],
  },

  // ✅ Ensure proper MIME types
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },
})