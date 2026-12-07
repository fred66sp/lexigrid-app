/**
 * PWA y despliegue (RF-91, RF-93, RF-94): manifiesto válido, service worker
 * cache-first sin recursos externos e índice que enlaza el manifiesto. La
 * presencia de estos ficheros en `dist/` se comprueba tras `npm run build`.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Manifest {
  readonly name: string;
  readonly start_url: string;
  readonly display: string;
  readonly background_color: string;
  readonly theme_color: string;
  readonly icons: ReadonlyArray<{ readonly src: string; readonly type: string; readonly sizes: string }>;
}

const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as Manifest;
const serviceWorker = readFileSync("public/sw.js", "utf8");
const indice = readFileSync("index.html", "utf8");

describe("manifiesto de la aplicación (RF-93)", () => {
  it("declara identidad, arranque, colores e icono del logotipo", () => {
    expect(manifest.name).toBe("LEXIGRID");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#fbf7f0");
    expect(manifest.theme_color).toBe("#1d2b24");
    expect(manifest.icons).toEqual([
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ]);
  });

  it("el índice enlaza el manifiesto y declara el color de tema", () => {
    expect(indice).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(indice).toContain('<meta name="theme-color" content="#1d2b24">');
  });
});

describe("service worker (RF-93)", () => {
  it("precarga el shell, los assets construidos y aplica cache-first", () => {
    expect(serviceWorker).toContain('addEventListener("install"');
    expect(serviceWorker).toContain('"/index.html"');
    expect(serviceWorker).toContain("html.match");
    expect(serviceWorker).toContain("cache.add(url)");
    expect(serviceWorker).toContain("cache.match(request)");
    expect(serviceWorker).toContain("cache.put(request");
    expect(serviceWorker).toContain("skipWaiting");
    expect(serviceWorker).toContain("clients.claim");
  });

  it("responde sin red a las navegaciones con el índice cacheado", () => {
    expect(serviceWorker).toMatch(/request\.mode === "navigate"/);
    expect(serviceWorker).toContain('cache.put("/index.html"');
    expect(serviceWorker).toContain('cache.match("/index.html")');
  });

  it("no depende de servicios externos (RF-92)", () => {
    expect(serviceWorker).not.toMatch(/https?:\/\//);
  });
});
