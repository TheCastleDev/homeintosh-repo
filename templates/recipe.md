# Plantilla de receta. Copia este archivo a recipes/<id>.md y elige una variante.

---
id: mi-herramienta
name: Mi herramienta
version: 1.2.3
creator: tu-usuario
description: Una frase corta que explique qué hace.
homepage: https://example.com
license: MIT
tags: [cli, utilidad]

# Variante 1: binario ya compilado. Un solo enlace, sin hashes ni rutas.
bin: https://example.com/mi-herramienta-1.2.3-x86_64-apple-darwin.tar.gz

# Variante 2: aplicación macOS. El archivo debe contener un .app.
# app: https://example.com/MiApp.dmg

# Variante 3: compilar desde fuente. La lista de comandos es obligatoria.
# git:
#   url: https://github.com/owner/repo
#   rev: v1.2.3
#   commands:
#     - make
#     - make install PREFIX=$PREFIX
---

# Mi herramienta

Explica qué hace, cómo se usa y cualquier nota relevante para Mac Intel.

```bash
mi-herramienta --help
```
