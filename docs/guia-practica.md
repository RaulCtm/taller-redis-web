# Guía práctica · De los datos a los eventos

En los ejemplos usamos `P01`. La web emplea el código de vuestra propia pareja.

## 1. Crear e imprimir dos conjuntos

Una **clave** es el nombre con el que Redis encuentra un dato. Un **Set** guarda miembros únicos. Una web puede usarlo para saber quién entró en un día concreto, aunque algunas personas entren varias veces.

1. En el portátil **A**, elige lunes y añade `ana, luis, marta`.
2. En el portátil **B**, elige martes y añade `ana, diego`.
3. Imprime cada conjunto. Vuelve a añadir `ana` al lunes y comprueba el resultado de la escritura.
4. Comprueba si `ana` pertenece al martes. Prueba luego con `marta`.
5. Antes de pulsar **Ver quién volvió**, decid qué nombres esperáis encontrar.

| Operación | Comando de ejemplo | Resultado orientativo |
| --- | --- | --- |
| Guardar el lunes | `SADD lab:P01:visitantes:lunes ana luis marta` | `3` miembros nuevos |
| Guardar el martes | `SADD lab:P01:visitantes:martes ana diego` | `2` miembros nuevos |
| Repetir un miembro | `SADD lab:P01:visitantes:lunes ana` | `0` miembros nuevos |
| Imprimir el martes | `SMEMBERS lab:P01:visitantes:martes` | `ana`, `diego` |
| Comprobar pertenencia | `SISMEMBER lab:P01:visitantes:martes ana` | `1` significa que sí aparece |
| Cruzar días | `SINTER lab:P01:visitantes:lunes lab:P01:visitantes:martes` | `ana` |

La web ordena alfabéticamente los miembros antes de mostrarlos. Redis no garantiza el orden de un Set.

### Opcional · Guardar y modificar otros datos

**String.** Guarda `10` en el contador y léelo. Luego una persona pulsa **Sumar 1** dos veces y la otra lee. ¿Por qué se ve `12` desde los dos portátiles? El contador se comparte porque la clave de la pareja es la misma. `INCR` opera sobre un número entero guardado en un String.

**Hash.** Un perfil tiene varios campos. Guarda `pais ES` y `plan basico` y pulsa **Imprimir perfil**. Cámbialo a `plan pro` y vuelve a imprimir. `HSET` añade o cambia un campo. `HGETALL` lee el perfil completo. Si al cambiar el plan ves un `0`, significa que Redis no creó un campo nuevo. El campo ya existía y su valor se actualizó si era distinto.

## 2. Publicar avisos con Pub/Sub

**Pub/Sub** significa *publish/subscribe*, publicar y suscribirse. El emisor B publica un aviso en un canal y Redis lo entrega a los clientes que escuchan en ese momento. Un canal es el nombre compartido por el que se envía el aviso, como `lab:P01:panel`.

| En ese momento… | A, receptor | B, emisor | Qué buscar |
| --- | --- | --- | --- |
| Primera visita | Pulsa **Suscribirme** y espera «Escuchando». | Pulsa **Enviar visita-1**. | A ve la visita y B ve un receptor. |
| Segunda visita | Pulsa **Desconectarme** y espera «Fuera». | Pulsa **Enviar visita-2**. | B ve cero receptores. |
| Tercera visita | Pulsa **Suscribirme** de nuevo. | Pulsa **Enviar visita-3**. | A ve la tercera. La segunda sigue sin aparecer. |

Si aparece un receptor cuando A está fuera, comprobad que ninguna otra pestaña está suscrita al canal de esa pareja. Después volved a publicar.

**Pregunta para el grupo.** Si el aviso solo indica «hay novedades en el panel», ¿qué puede hacer el navegador al volver? Puede consultar el estado actual y mostrarlo.

## 3. Guardar eventos con Streams

Un **Stream** es un historial de eventos identificado por una clave. Cada entrada tiene un identificador. Aquí B guarda la segunda visita con `XADD` y A recupera lo que sigue en el historial con `XRANGE`.

1. A deja de escuchar Pub/Sub. Si queréis, A puede cerrar su pestaña.
2. B pulsa **Guardar visita-2** y anota el ID devuelto.
3. A vuelve a la web con el mismo código y pulsa **Leer el historial**.
4. Comprobad que los dos veis el mismo ID.

El `*` de `XADD` pide a Redis que genere el ID. En `XRANGE`, `-` y `+` son los límites de inicio y fin. Si hay varias entradas por haber repetido la práctica, buscad la que tenga el ID que acaba de mostrar B. En esta actividad Redis sigue encendido mientras se desconecta el receptor. Recuperar eventos después de reiniciar Redis requiere configurar persistencia y aplicar una política de retención adecuada.

## Para repasar después

- [Sets](https://redis.io/docs/latest/develop/data-types/sets/) y [Hashes](https://redis.io/docs/latest/develop/data-types/hashes/)
- [Pub/Sub](https://redis.io/docs/latest/develop/pubsub/)
- [Streams](https://redis.io/docs/latest/develop/data-types/streams/)
