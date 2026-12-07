---
id: ripgrep
name: ripgrep
version: 14.1.1
creator: BurntSushi
description: Buscador recursivo de texto más rápido que grep, respetando .gitignore.
homepage: https://github.com/BurntSushi/ripgrep
license: MIT
tags: [cli, búsqueda, texto]
bin: https://github.com/BurntSushi/ripgrep/releases/download/14.1.1/ripgrep-14.1.1-x86_64-apple-darwin.tar.gz
---

# ripgrep

`rg` busca patrones dentro de archivos de forma recursiva y entiende `.gitignore`,
así que no pierde tiempo en `node_modules` ni en `target/`.

```bash
rg "TODO" --type rust
rg -l "homeintosh" .
rg --files | head
```

Se instala como `rg` en `~/.homeintosh/bin`.
