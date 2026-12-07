# Contribuir una receta

Gracias por añadir software a Homeintosh. El proceso es corto.

## 1. Crea el archivo

```bash
cp templates/recipe.md recipes/mi-herramienta.md
```

Edita el front matter y el README. El nombre del archivo debe coincidir con el `id`.

## 2. Elige la variante

### Binario ya compilado

Usa `bin:` con un enlace directo al `.tar.gz`, `.tgz`, `.zip` o ejecutable. Debe ser un
enlace de descarga real, no una página web.

```yaml
bin: https://github.com/owner/repo/releases/download/v1.2.3/repo-1.2.3-x86_64-apple-darwin.tar.gz
```

### Aplicación macOS

Usa `app:` con un enlace directo a un `.dmg`, `.zip` o `.tar.gz` que contenga el `.app`.

```yaml
app: https://github.com/owner/repo/releases/download/v1.2.3/MyApp.dmg
```

### Compilar desde fuente

Usa `git:` con el repositorio y la lista ordenada de comandos:

```yaml
git:
  url: https://github.com/owner/repo
  rev: v1.2.3
  commands:
    - command -v cmake >/dev/null || brew install cmake
    - cmake -B build -DCMAKE_BUILD_TYPE=Release
    - cmake --build build
```

Los comandos se ejecutan en la Mac del usuario. Mantenlos legibles, sin `sudo` y sin
descargar scripts opacos. Si necesitas dependencias de Homebrew, instálalas de forma
explícita en un comando.

## 3. Valida

```bash
node scripts/validate.mjs
```

## 4. Abre el pull request

Incluye:

- Qué software añades y para qué sirve.
- Enlace al proyecto original.
- Si es `git`, en qué runner lo has probado.
- Si publicas un binario, de dónde sale el enlace.

## Convenciones

- `id`: minúsculas, números y guiones (`my-tool`).
- `version`: la del binario o la etiqueta del repositorio.
- `creator`: persona u organización que mantiene el software.
- `description`: una frase, sin marketing.
- `tags`: pocas y útiles (`cli`, `json`, `editor`, `app`…).

## Seguridad

Las recetas `git` ejecutan comandos en la Mac de quien instala. Un pull request que
añada comandos destructivos, `curl | sh`, `sudo` o exfiltración de datos será rechazado.
Los binarios y apps deben venir del proyecto original o de un release reproducible.

## Compilar sin Mac Intel

El workflow **Build recipe** compila en `macos-13` (Intel) y deja el `.tar.gz` listo
para usarlo como `bin:`. No necesitas mantener una máquina de build propia.

## Licencia

Al contribuir aceptas que la receta se publique bajo MIT. El software instalado
conserva su propia licencia.
