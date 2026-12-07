---
id: jq
name: jq
version: 1.7.1
creator: jqlang
description: Procesador de JSON para la línea de comandos.
homepage: https://jqlang.github.io/jq/
license: MIT
tags: [cli, json]
bin: https://github.com/jqlang/jq/releases/download/jq-1.7.1/jq-macos-amd64
---

# jq

Filtra, transforma y formatea JSON desde la terminal.

```bash
curl -s https://homeintosh.thecastledev.es/api/health | jq .
jq '.recipes[] | .id' repo.json
```

El archivo publicado es un ejecutable suelto; Homeintosh lo instala como `jq`.
