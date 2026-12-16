# Kit de lanzamiento: textos y capturas

> Ticket: FRESCO-889 (epic FRESCO-884). Texto reutilizable para fichas de directorios, publicaciones y comunidades.
> Todos los datos salen de la landing, de `metadata.description` y del FAQ ya aprobado. Si cambia un plan, un precio o una función, se actualiza aquí en el mismo cambio.
> El precio no lleva cifra a propósito: el importe sale de Stripe y se ve antes de confirmar.

## Descripción corta

Fresco genera tu menú semanal y tu lista de la compra en menos de 30 segundos. Con filtros de alergias y dieta, y gratis para empezar.

## Descripción larga

Fresco es un planificador de menús semanales. Le cuentas tu dieta, tus alergias, cuántos sois en casa y cuánto quieres gastar, y en menos de 30 segundos tienes el menú de lunes a domingo y la lista de la compra ordenada por pasillos, con las cantidades ajustadas a tu hogar.

Los filtros de alergias y de dieta se aplican antes de generar nada: un alérgeno declarado no entra en tu menú. Puedes sustituir un plato por otra receta de la biblioteca, intercambiar dos platos en el calendario o cambiar un ingrediente de una receta.

El plan Free es gratis para siempre y no pide tarjeta. El plan Pro tiene 7 días de prueba y añade el aprendizaje: Fresco aprende de lo que cocinas y descartas, no repite lo que cocinaste hace poco y te explica por qué eligió cada receta. Se cancela cuando quieras desde el perfil.

Lo que no hace todavía: no hace el pedido en el supermercado por ti. La lista incluye enlaces y precios orientativos de algunas cadenas, que pueden haber cambiado.

## Primer comentario del autor

Hola. Soy quien ha hecho Fresco y os cuento por qué.

El problema de fondo es el tiempo. Llegas a casa, abres la nevera y no tienes ni idea de qué comer. Y entre lo que improvisas, lo que se estropea y las tres vueltas al súper de la semana, se va dinero y se tira comida.

Lo que yo quería era tener organizado de antemano qué voy a comer: el lunes puchero y hamburguesas, el martes pasta y sopa, y así toda la semana. Y que además me saliera la lista de la compra de ese menú, para ir una vez y comprar lo que toca.

Eso es Fresco: te genera el menú semanal y la lista de la compra en menos de 30 segundos, respetando tu dieta y tus alergias. Es gratis para empezar y no pide tarjeta.

Acaba de salir, así que me ayuda mucho que lo probéis y me contéis qué os falta o qué no funciona. Os leo y respondo a todos.

## Capturas

Cinco capturas de 1184 x 740 px, tomadas de la app real, sin correo. Las cinco se rehicieron el 16-12-2026 (FRESCO-1410) en la app local con el menú lateral contraído, así que no sale ningún correo. `01`, `02`, `03` y `05` son de una cuenta de pruebas del plan Free; `04` es de una cuenta de pruebas del plan Pro y su saludo no lleva nombre.

| Fichero | Pantalla | Qué enseña | Texto alternativo |
|---|---|---|---|
| `screenshots/01-menu-semanal.png` | Menú | Desayuno, comida y cena del día, recetas disponibles y gasto semanal estimado | Pantalla de menú de Fresco con las tres comidas del día y el gasto semanal estimado |
| `screenshots/02-calendario.png` | Calendario | La semana por días y comidas, con "Cocinado" y "Descartar" en cada plato | Calendario semanal de Fresco con los platos de cada día |
| `screenshots/03-biblioteca.png` | Biblioteca | Catálogo de recetas con buscador, filtros y etiquetas de dieta, con iconos de arcilla 3D | Biblioteca de recetas de Fresco con iconos de arcilla 3D y etiquetas de dieta |
| `screenshots/04-aprendizaje-pro.png` | Menú (Pro) | El aviso de aprendizaje con cifras propias: evita las recetas ya cocinadas y deja fuera las descartadas | Menú de Fresco con el aviso de que evita 12 recetas ya cocinadas y deja fuera 3 descartadas |
| `screenshots/05-lista-compra.png` | Lista de la compra | Resumen de artículos pendientes y de precio total, y la comparación de la compra entre Consum y Mercadona | Lista de la compra de Fresco con el resumen de precios y la comparación entre cadenas |

### Cómo se hicieron

`01`, `02`, `03` y `05`: pila local de Supabase con la base reiniciada, usuarios de prueba sembrados y un menú generado desde la propia app. La base local no trae fotos de receta, así que a las recetas que salen en pantalla se les puso en local la URL de su imagen alojada en producción (`recipe-photos/<id>.jpg`); no se tocó ningún dato alojado. Se quitó el indicador de desarrollo de Next.js del navegador antes de capturar.

`04`: la misma pila local con la cuenta de pruebas Pro. Se sembró en la base local la semana anterior con 12 platos cocinados, 3 descartados y 6 pendientes, y el menú de la semana actual se generó desde la propia app con «Generar mi menú». El aviso lo calculó la función `generate-meal-plan` sobre ese historial; no está maquetado.

### Capturas que faltan y por qué

- **Detalle de receta:** descartada. Los pasos de preparación de las recetas de ejemplo son demasiado pobres para una ficha pública.

### Limitación conocida

En `03-biblioteca.png` una receta sale con una letra gris en lugar de imagen, porque su imagen no cargó: es el estado de reserva real de la app. Las recetas de la captura `04` son las que genera la propia app, y alguna foto no encaja del todo con el nombre del plato porque es la imagen alojada de esa receta.
