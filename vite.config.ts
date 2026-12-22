import { defineConfig, loadEnv } from 'vite';
import { resolve } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function customRoutingPlugin() {
  return {
    name: 'custom-routing',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        const pathname = url.split('?')[0];
        if (pathname === '/multiplayer' || pathname === '/multiplayer/') {
          req.url = '/multiplayer/index.html' + url.slice(pathname.length);
        }
        // console.log("Plugin middleware hit, URL:", url);
        if (url.startsWith('/multi_player/') && !url.endsWith('/multi_player/index.html')) {
          console.log("Rewriting to /multi_player/index.html for:", url);
          req.url = `/multi_player/index.html${url.includes('?') ? url.substring(url.indexOf('?')) : ''}`;
        }
        if (url.startsWith('/multi_player_refactor/') && !url.endsWith('/multi_player_refactor/index.html')) {
          console.log("Rewriting to /multi_player_refactor/index.html for:", url);
          req.url = `/multi_player_refactor/index.html${url.includes('?') ? url.substring(url.indexOf('?')) : ''}`;
        }
        if (pathname === '/versus_refactor/') {
          req.url = '/versus_refactor/index.html' + url.slice(pathname.length);
        }
        next();
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    base: './',
    server: {
      port: 5173,
      open: true,
      proxy: {
        '/api': 'http://localhost:1985',
        '/wordoftheday': 'http://localhost:1985',
        '/newgameword': 'http://localhost:1985',
        '/ws': {
          target: 'ws://localhost:1985',
          ws: true,
        },
      },
    },
    plugins: [customRoutingPlugin()],
    build: {
      outDir: mode === "production"
        ? resolve(__dirname, "./server_refactor/src/main/resources/static")
        : "dist",
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          multiplayer: resolve(__dirname, 'multiplayer/index.html'),
          multi_player: resolve(__dirname, 'multi_player/index.html'),
          single_player_refactor: resolve(__dirname, 'single_player_refactor/index.html'),
          multi_player_refactor: resolve(__dirname, 'multi_player_refactor/index.html'),
          versus_refactor: resolve(__dirname, 'versus_refactor/index.html'),
        }
      },
      define: {
        'window.API_URL': JSON.stringify(env.VITE_API_URL)
      }


    },
    // plugins: [
    //   createHtmlPlugin({
    //     entry: {
    //       main: resolve(__dirname, "index.html"),
    //       multi_player: resolve(__dirname, 'multi_player/index.html')
    //     },
    //   }),
    // ],
  }
});
