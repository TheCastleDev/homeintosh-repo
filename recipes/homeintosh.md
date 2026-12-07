---
id: homeintosh
name: Homeintosh
version: 0.1.0
creator: TheCastleDev
description: Gestor de paquetes para Mac Intel, compilado desde su propio repositorio.
homepage: https://github.com/TheCastleDev/homeintosh
license: MIT
tags: [cli, gestor, paquetes]
git:
  url: https://github.com/TheCastleDev/homeintosh
  rev: main
  commands:
    - cargo build --release
---

# Homeintosh

Receta de ejemplo de la variante `git`: clona este repositorio, compila con Cargo y
copia el binario resultante a `~/.homeintosh/bin/homeintosh`.

Requiere Rust instalado (`rustup` o Homebrew). Los comandos se ejecutan en orden
dentro del repositorio y reciben `PREFIX`, `HOMEINTOSH_PREFIX` y `HOMEINTOSH_ID`.

También se puede compilar en los runners Intel de GitHub Actions con
**Actions → Build recipe → Run workflow**.
