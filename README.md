# Taller Redis · De los datos a los eventos

Práctica de 15 minutos con Redis real. Dos personas usan la misma web desde sus portátiles: primero guardan datos de visitas y consultan qué usuarios se repiten, luego prueban qué ocurre cuando un aviso llega con el receptor desconectado. Cada acción muestra el comando y su resultado en una consola.

## Qué vamos a hacer

| Tiempo | Actividad | Qué debería ocurrir |
| --- | --- | --- |
| 0–2 min | Abrir el enlace y entrar en pareja. | Los dos portátiles muestran el mismo código, por ejemplo `P01`. |
| 2–6 min | Crear los conjuntos del lunes y martes, imprimirlos y cruzarlos. | Una visita repetida no duplica al usuario. En los datos de ejemplo, `ana` aparece en los dos días. |
| 6–11 min | Suscribirse, publicar, desconectarse y volver a escuchar. | A recibe `visita-1` y `visita-3`. Cuando B envía `visita-2`, Redis devuelve cero receptores. |
| 11–15 min | Guardar `visita-2` en un Stream y leerlo desde el otro portátil. | A ve la entrada guardada y puede comparar su ID con el que recibió B. |

**Ampliación opcional.** En la primera pantalla podéis guardar e incrementar un contador (`SET`, `GET`, `INCR`) y crear un perfil con país y plan (`HSET`, `HGETALL`). Dejadla para después de Streams si vais justos de tiempo.

- [Guía de los ejercicios y resultados esperados](docs/guia-practica.md)
- [Preparación, actualización y comprobación en Render](docs/render.md)

## Para participar

Entra con la URL y la clave que te dé el ponente. Usad el mismo código de pareja en ambos portátiles. En la primera actividad cada persona carga un día. En las dos siguientes elegid quién será A (receptor) y quién B (emisor). Para empezar de cero podéis entrar con otro código que nadie esté usando.

## Sobre los datos de práctica

La web ejecuta operaciones concretas contra Redis en el servidor. Las claves y los canales llevan el prefijo de la pareja para que los ejercicios de la clase no se mezclen. Los conjuntos conservan hasta 24 miembros cada uno. Cada Stream conserva hasta 20 entradas. Las claves de práctica caducan una hora después de la última escritura y el contenido de este Redis en memoria se pierde al reiniciar o redesplegar.

## Arranque local para desarrollar

Con Docker instalado en el equipo de desarrollo y desde la raíz del proyecto:

```bash
docker build -t taller-redis .
docker run --rm -p 127.0.0.1:10000:10000 -e LAB_KEY=clave-local taller-redis
```

Abre `http://127.0.0.1:10000` en dos pestañas y entra con `clave-local`. En Render, la plataforma construye y ejecuta la misma imagen. Para participar desde el navegador basta el enlace, la clave de clase y el código de pareja.
