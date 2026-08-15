import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  
  // ✅ Build optimization (KEEP YOUR EXISTING SETTINGS)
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
    
    // ✅ ADD THIS - Fix MIME type issues on Cloudflare
    assetsInlineLimit: 0, // Don't inline assets
    rollupOptions: {
      output: {
        // ✅ Ensure JS files have proper extensions
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
      },
    },
  },

  // ✅ Development server
  server: {
    port: 5173,
    open: true,
  },

  // ✅ Preview server
  preview: {
    port: 5173,
  },

  // ✅ Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react', '@supabase/supabase-js'],
  },

  // ✅ ADD THIS - Ensure proper MIME types
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },
})