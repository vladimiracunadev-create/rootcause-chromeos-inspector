# Requisitos

## Para usarlo

| Requisito | Detalle |
|---|---|
| ChromeOS | Verificado en tiempo de ejecución: la plataforma debe informar `cros` |
| Chrome | 114 o superior (`minimum_chrome_version` del manifiesto) |
| Permiso del dominio | Poder activar el **modo de desarrollador de extensiones** en `chrome://extensions` |
| Node.js | **No hace falta** en el Chromebook |

El «modo de desarrollador de extensiones» de `chrome://extensions` no es el
modo de desarrollador de ChromeOS, que exige borrar el equipo. Aquí **no** se
pide ese segundo.

## Para desarrollarlo

| Requisito | Detalle |
|---|---|
| Node.js | 20.11 o superior; probado en CI sobre 20, 22 y 24 |
| Dependencias | **Ninguna.** No hay `npm install` |
| Sistema | Linux, macOS o Windows, indistintamente |

```sh
node --version        # >= 20.11
sh scripts/ci-local.sh        # Linux / macOS / Git Bash
./scripts/ci-local.ps1        # PowerShell
```
