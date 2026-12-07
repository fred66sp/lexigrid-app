import { createApp } from "vue";
import App from "./interfaz/App.vue";
import "./interfaz/tema.css";

createApp(App).mount("#app");

// RF-93: en producción el service worker precarga el shell para uso offline.
// En desarrollo se omite para no interferir con el recambio en caliente.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
