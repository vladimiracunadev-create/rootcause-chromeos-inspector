# Heurísticas

Cuatro familias de regla. Cada hallazgo lleva **id neutral al idioma**,
**severidad**, **evidencia concreta** y **recomendación**. El veredicto global
es el máximo de severidad; el puntaje es acumulativo.

| Id | Superficie | Dispara cuando | Severidad |
|---|---|---|---|
| `cpu-pressure` | cpu | Uso de CPU ≥ umbral de advertencia | advertencia, o crítico ≥ umbral crítico |
| `memory-pressure` | memory | Memoria usada ≥ umbral de advertencia | advertencia, o crítico ≥ umbral crítico |
| `platform-unverified` | platform | La plataforma informada no es `cros` | advertencia |
| `surface-unavailable` | coverage | Una superficie que debería leerse falló | advertencia |

## Umbrales

Por defecto **80 %** para advertencia y **95 %** para crítico, editables en
Configuración. Se validan con `1 ≤ advertencia < crítico ≤ 100`; un par inválido
se rechaza con `thresholds-invalid` y no se guarda.

## Puntaje

| Severidad | Peso |
|---|---|
| advertencia | 15 |
| crítico | 35 |

Suma acumulativa de los hallazgos, acotada a 100. El puntaje ordena, no
sentencia: 100 no significa «equipo comprometido», significa «varias cosas
pasaron el umbral o no se pudieron mirar».

## La regla que audita al propio diagnóstico

`surface-unavailable` no detecta ninguna amenaza: detecta **a RootCause
diagnosticando a medias**. Si en un ChromeOS verificado alguna de las
superficies esperadas (`cpu`, `memory`, `storage`) no se pudo leer, se emite un
hallazgo por cada una y el informe queda **PARCIAL**.

Las superficies que esta edición **nunca** puede observar —procesos, kernel,
red, batería, Android y Crostini— no generan hallazgo: no son un fallo, son el
alcance declarado. Aparecen siempre en la pestaña Cobertura con su motivo.

## Cómo medimos la CPU

El uso de CPU se calcula **entre dos muestras** separadas por 250 ms, sumando
los contadores de todos los procesadores lógicos:

```text
uso % = 100 × (Δtotal − Δinactivo) / Δtotal
```

Un intervalo vacío, una topología que cambió entre muestras o un contador
inconsistente **lanzan un error** y la superficie queda como no disponible. Lo
que no se puede medir no se reporta como 0 %.
