# Homeintosh recipes

Repositorio base de recetas para [Homeintosh](https://github.com/TheCastleDev/homeintosh),
el gestor de paquetes para Mac Intel.

Aquí cualquiera puede añadir una receta mediante un pull request. No hace falta tocar
el código de Homeintosh: una receta es un archivo Markdown con front matter.

## Añadir este repositorio a Homeintosh

```bash
homeintosh repo add homeintosh-repo https://github.com/TheCastleDev/homeintosh-repo
homeintosh sync
homeintosh list
```

Homeintosh busca los archivos `.md` dentro de `recipes/`.

## Variantes

Cada receta declara **una o varias** de estas variantes:

### `bin`: un único enlace de descarga

```yaml
bin: https://example.com/tool-1.2.3-x86_64-apple-darwin.tar.gz
```

Solo se admite el enlace. Homeintosh descomprime `.tar.gz`, `.tgz` o `.zip` y detecta
el ejecutable. Si es un binario suelto, se instala con el `id` de la receta.

### `app`: una aplicación de macOS

```yaml
app: https://example.com/MyApp.dmg
```

El archivo (`.dmg`, `.zip` o `.tar.gz`) debe contener un `.app`. Homeintosh lo copia a
`/Applications`.

### `git`: repositorio y lista de comandos

```yaml
git:
  url: https://github.com/owner/repo
  rev: v1.2.3
  commands:
    - make
    - make install PREFIX=$PREFIX
```

Los comandos se ejecutan en orden dentro del repositorio. Reciben `PREFIX`,
`HOMEINTOSH_PREFIX` y `HOMEINTOSH_ID`. El binario se busca por el `id` de la receta.

## Estructura de una receta

```markdown
---
id: mi-herramienta
name: Mi herramienta
version: 1.2.3
creator: tu-usuario
description: Una frase corta que explique qué hace.
homepage: https://example.com
license: MIT
tags: [cli, utilidad]
bin: https://example.com/mi-herramienta-1.2.3-x86_64-apple-darwin.tar.gz
---
# Mi herramienta

Aquí va el README: uso, ejemplos, notas de instalación…
```

Reglas:

- El archivo debe llamarse `recipes/<id>.md`.
- `id` en minúsculas, con guiones: `mi-herramienta`.
- `version` debe cambiar cuando cambie el binario o la app.
- Los enlaces deben ser directos y HTTPS (GitHub Releases vale).
- Nada de hashes ni rutas de binario en `bin` o `app`.
- En `git`, `commands` es obligatorio.
- No incluyas tokens, contraseñas ni enlaces privados.

## Validar antes del pull request

```bash
node scripts/validate.mjs
```

El mismo script se ejecuta en cada push y pull request con GitHub Actions.

## Compilar recetas `git` gratis

El repositorio incluye `.github/workflows/build.yml`, que usa un runner **macOS 13
Intel** de GitHub Actions. Los repositorios públicos tienen minutos gratis.

1. Abre **Actions → Build recipe → Run workflow**.
2. Escribe el `id` de la receta y, si quieres, un tag de release.
3. El workflow clona el repositorio, ejecuta los comandos y publica
   `id-version-x86_64-apple-darwin.tar.gz` como artefacto o asset del release.
4. Añade ese enlace como `bin:` en la receta.

También puedes compilar en local:

```bash
node scripts/build-recipe.mjs mi-herramienta dist
```

## Licencia

MIT. Cada receta mantiene la licencia de su proyecto original.
