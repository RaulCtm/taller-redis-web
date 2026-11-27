# Publicar o actualizar el taller en Render

## Si ya tienes un servicio funcionando

1. Abre el repositorio enlazado al servicio. Actualiza los archivos versionados con los de esta versión. Si trabajas desde GitHub en el navegador, comprueba que `app.py` y `public/` queden donde estaban en el repositorio, sin una carpeta adicional encima.
2. Confirma los cambios en la rama que aparece conectada en Render, habitualmente `main`.
3. En Render, abre el mismo servicio y revisa **Deploys**. Con despliegue automático activo, verás una compilación del commit. Con el automático desactivado, elige **Manual Deploy → Deploy latest commit**.
4. Cuando el servicio vuelva a **Live**, abre su URL. Si aparece **De los datos a los eventos** y podéis entrar con la misma clave, ya está sirviendo la versión nueva.

El servicio mantiene su URL, su plan y su variable `LAB_KEY`. Tras el redeploy, los datos de la práctica anterior se pierden porque Redis está en memoria. Haz el cambio antes de la sesión, no durante la actividad.

## Si vas a crearlo por primera vez

Puedes usar **New → Blueprint** con el `render.yaml` incluido. También puedes crear un **Web Service** con **Language: Docker**, plan **Free** y **Health Check Path: /healthz**. Si lo creas manualmente, define `LAB_KEY` en **Environment**. `render.yaml` genera esa clave cuando se aplica como Blueprint.

El servicio abre el puerto público de la web. Redis escucha solo dentro del contenedor. Compárteles a tus compañeros el enlace y la clave de clase, y asigna un código distinto a cada pareja.

## Ensayo en dos portátiles o dos pestañas

- Entra dos veces con el código `DEMO`. Añade conjuntos en un navegador e imprímelos en el otro.
- Suscribe A, desconéctalo y publica desde B. Revisa que la consola muestre cero receptores.
- Guarda una entrada de Stream desde B y comprueba que A puede leer su ID.
- Abre el enlace poco antes del taller. El servicio Free puede tardar en despertar tras un periodo sin uso.

[Despliegues de Render](https://render.com/docs/deploys) · [Servicios gratuitos](https://render.com/docs/free)
