import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base: './' 让打包后的资源用相对路径，部署到 GitHub Pages 的子路径
// (https://<user>.github.io/react-resume-builder/) 时不需要再改配置。
export default defineConfig({
  plugins: [react()],
  base: './',
})
