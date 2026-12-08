# RootCause ChromeOS Inspector · modalidad Crostini

## Qué mide y qué no

Mide **el contenedor Linux** de ChromeOS: uso de CPU y de memoria leídos de
`/proc`, y la capacidad del sistema de ficheros del contenedor.

**No mide el ChromeOS anfitrión y no puede medirlo.** Crostini corre aislado
del anfitrión y no existe vía para cruzar ese límite. Por eso cada informe que
produce esta modalidad sale con el hallazgo `container-not-host`, y su alcance
declarado es `crostini-container-procfs`.

Para medir el Chromebook hay que usar la extensión MV3.

## Instalar

En la terminal de Linux del Chromebook:

```sh
sudo apt install -y nodejs
sudo dpkg -i rootcause-chromeos-inspector-crostini-v0.2.0.deb
```

Sin `dpkg`, el `.tar.gz` lleva el mismo contenido:

```sh
sudo tar -xzf rootcause-chromeos-inspector-crostini-v0.2.0.tar.gz -C /
```

## Usar

```sh
rootcause-chromeos capturar --salida informe.json
rootcause-chromeos verificar informe.json
rootcause-chromeos modalidades
rootcause-chromeos --ayuda
```

`verificar` recalcula la huella SHA-256 del informe y la compara con la
declarada. Sirve para informes de **cualquier** modalidad, incluida la
extensión: verificar evidencia no requiere leer el equipo.

Códigos de salida: `0` correcto, `1` error de uso o de lectura, `2` huella
alterada.

## Lo que no hace

- No abre la red. No hay telemetría, ni comprobación de actualizaciones.
- No corre en segundo plano. Una invocación, una captura.
- No lee identificadores de disco, ni procesos, ni el kernel, ni la red.
- No es un antivirus y un veredicto limpio no certifica nada.
