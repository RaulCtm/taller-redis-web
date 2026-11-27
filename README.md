# Taller Redis · Pub/Sub y Streams

Una web para hacer en parejas el taller de la presentación. El navegador solo necesita el enlace y una clave de clase. El servicio ejecuta Redis 8 y recibe las peticiones del navegador en el mismo contenedor.

## Publicarlo desde el navegador

1. Descomprime el ZIP. En GitHub, crea un repositorio para el taller y sube los archivos que ves dentro de `taller-redis-web`, incluida la carpeta `public`. Deja `render.yaml` y `Dockerfile` en la raíz.
2. En [Render](https://dashboard.render.com/), elige **New → Blueprint**, conecta ese repositorio y aplica la configuración. Render construye la imagen desde el Dockerfile. El plan indicado en `render.yaml` es **Free**.
3. Cuando el servicio esté activo, abre su URL `onrender.com`. En **Environment** del servicio, consulta el valor de `LAB_KEY`. Esa es la clave de clase.
4. Comparte el enlace y la clave con tus compañeros. También puedes mandar un solo enlace con la clave rellenada, como `https://TU-APP.onrender.com/#clave=TU_CLAVE`. Cada pareja escribe su propio código, como `P01`, `P02` o `P03`. Ambos miembros usan el mismo.

Render puede suspender un servicio gratuito tras 15 minutos sin tráfico. Abre el enlace y haz una prueba justo antes del taller. El historial vive en el Redis del servicio, caduca al cabo de una hora y se borra si el servicio se reinicia.

Documentación de Render · [Blueprints](https://render.com/docs/infrastructure-as-code) · [Plan gratuito](https://render.com/docs/free)

## Ensayo y clase

Ensaya el día anterior en dos navegadores, o dos pestañas, con un código de pareja aparte como `DEMO`. En clase reserva dos minutos para abrir el enlace y siete u ocho para las dos pruebas. El resto queda para volver a probar, comparar resultados y responder preguntas.

| Paso | Receptor A | Emisor B |
| --- | --- | --- |
| Pub/Sub 1 | Pulsa **Suscribirme** y espera a ver «Escuchando». | Pulsa **Enviar visita-1**. Deberías ver un receptor. |
| Pub/Sub 2 | Pulsa **Desconectarme** y espera a ver «Fuera». | Pulsa **Enviar visita-2**. Deberías ver cero receptores. |
| Pub/Sub 3 | Pulsa **Suscribirme** de nuevo. Llegará la visita 3. | Pulsa **Enviar visita-3** cuando A esté escuchando. |
| Streams | Tras desconectarte de Pub/Sub, espera a que B escriba y pulsa **Leer el historial**. | Pulsa **Guardar visita-2**. Redis devuelve el ID de la entrada. |

Pregunta de cierre · «¿En cuál de los dos casos pudiste recuperar `visita-2`?». Los botones muestran en las consolas los comandos y la respuesta de Redis. Para repetir desde un historial vacío, la pareja puede cambiar su código.

## Uso del servicio

Redis escucha en la interfaz interna del contenedor. La web solo permite suscribirse, publicar las tres visitas del ejercicio y escribir o leer el Stream de una pareja. `MAXLEN 20` limita el historial de práctica. La clave de clase está en el servidor y se valida tanto en HTTP como al abrir la suscripción. Usa una clave dedicada a esta sesión y evita introducir datos personales.
