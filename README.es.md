# LED TV

[Français](README.md) · [English](README.en.md) · Español · [Deutsch](README.de.md)

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

Una app web sencilla en francés, inglés, español y alemán para la **HDMI Sync Box de Action / LSC (3225765, chip BK7238)**.
Las LED detrás de la TV siguen los colores del borde de la imagen. La app está dentro de la caja: sin cuenta y sin nube.

![La app: control, posición y ajustes](docs/appli-es.png)

## Funciones

- **Seguimiento de la pantalla**, color fijo, 15 efectos, ambientes y temporizador
- **HDR**: conversión de colores, contraste ajustable, modo Auto, HDR o SDR. El modo Auto lo adivina por la imagen y puede equivocarse
- **Tamaño al centímetro**, cable a la izquierda o a la derecha, guía de montaje y marcas de color
- **Cortes HDMI**: las LED mantienen la última imagen en lugar de parpadear
- **Reposo** cuando se apaga la consola, y vuelta automática
- **Diagnóstico**: Wi-Fi, señal, cortes y aviso si la imagen no coincide con el modo HDR elegido
- **4 idiomas**: se usa el del teléfono y se puede cambiar en Ajustes
- **Ajustes automáticos**: los mejores ajustes vuelven cada vez que pasas al seguimiento, o «Los míos» para conservar los tuyos
- **10 ambientes listos**: Juego, Película, Deporte, Noche, Lectura, Relax, Chimenea, Océano, Estrellas y Fiesta, más 12 tuyos
- **Pintar bloque a bloque**: un color por bloque, con el dedo sobre el dibujo de la TV, y guárdalo como ambiente
- **Dibujos animados**: giran, respiran o brillan a la velocidad que quieras; degradado automático y 8 dibujos listos
- **Aviso de versión nueva**: la app lee un pequeño archivo en GitHub una vez al día (se puede desactivar), nada se instala solo
- **Barra de carga en los LED** durante una actualización: azul, verde al final, rojo si falla
- **Perfiles Juego y Película**: el perfil elegido vuelve cada vez que pasas al seguimiento
- **Ajustar los colores**: blanco, gris, rojo, verde y azul, comparando la pared con el teléfono
- **Potencia automática** y **antiparpadeo**, sin retrasar los grandes cambios
- **Programación**: encender y apagar a una hora fija
- **Potencia del seguimiento**: refuerza los LED del 50 al 300 % sin cambiar los tonos
- **Noche**: luz más suave entre dos horas elegidas
- **Ambientes compartidos** entre todos tus dispositivos
- **Solo la red de casa**: la caja rechaza las visitas desde Internet u otra red
- **Deshacer**, copia de seguridad y restauración, órdenes para Siri (Atajos)

## Probar sin la caja

Solo necesitas Python 3:

```sh
python3 app/simulateur.py 8088
```

Después abre <http://127.0.0.1:8088>.

## Instalar

> [!WARNING]
> Sustituyes el programa original bajo tu responsabilidad. La app de LSC dejará de funcionar y no hay una vuelta atrás sencilla.

1. Copia `secrets.example.yaml` como `secrets.yaml` y rellénalo.
2. Compila con [ESPHome](https://esphome.io): `esphome compile hdmi_syncbox.yaml`
3. Para la primera instalación, sigue las instrucciones del [proyecto original](https://github.com/vevsvevs/action-hdmi-syncbox).
4. Después, `outils/mise-a-jour.sh` compila y envía las nuevas versiones por Wi-Fi (Linux con Podman). Sus mensajes están en francés.

La app estará en <http://hdmi-syncbox.local>. En iPhone: Compartir > Añadir a pantalla de inicio.

**Seguridad:** la página no tiene contraseña. Solo responde a los dispositivos de la misma red (Wi-Fi o cable), así que cualquiera conectado a esa red puede controlar los LED.

La noche usa la hora de París: cambia `timezone` al principio de `hdmi_syncbox.yaml` si vives en otro lugar.

## Pruebas

```sh
tests/lancer.sh
```

Tamaños, orden de los bloques, temporizador, reposo, cortes, potencia, copias y traducciones se comprueban en un PC (g++ y Node.js).

## Pantalla negra en la PS5 al abrir un juego

**El problema:** la pantalla se queda en negro unos segundos, a menudo dos veces, al abrir un juego o una app. Nunca en plena partida, y nunca con la PS5 conectada directamente a la TV.

**Lo que lo arregló aquí:** forzar la PS5 a HDCP 1.4.

1. Apaga la PS5 por completo (no en modo de reposo).
2. Mantén pulsado el botón de encendido hasta el **segundo pitido** (unos 7 segundos): es el modo seguro.
3. Conecta el mando con su cable USB y pulsa el botón PS.
4. Elige cambiar la salida de vídeo (*Change Video Output*), luego el modo HDCP (*Change HDCP Mode*) y por último **solo HDCP 1.4** (*HDCP 1.4 Only*).
5. Reinicia la PS5.

> [!CAUTION]
> En ese menú, no elijas las opciones de restablecer o reinstalar: pueden borrar tus datos.

- **Netflix funciona** en la PS5 con HDCP 1.4 (probado aquí). Las demás apps de streaming no están probadas: [una persona](<https://www.resetera.com/threads/do-you-enable-hdcp-on-your-ps5.1353832/>) cuenta que no se abren. El 4K normalmente no es posible. Si una app no se abre, usa la de la TV o vuelve atrás.
- **Volver atrás:** en el mismo menú, elige **Automático**.
- **Causa probable, sin demostrar:** la caja acepta HDCP 2.2, pero esta TV no, y la protección se renegocia en cada apertura.
- **Si no basta:** prueba cables HDMI cortos a ambos lados de la caja.

Probado con una sola PS5 y una TV HDMI 1.4, en 1080p HDR.

## Límites

- La caja da 10 imágenes de 16 × 16 píxeles por segundo: un pequeño retraso es normal.
- No indica si la imagen es HDR.
- La app no controla el paso de la imagen hacia la TV, así que no puede evitar una pantalla negra: mira la solución para PS5 más arriba.
- Probado con una sola caja y una TV de 32 pulgadas.

## Créditos

Basado en [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), que a su vez parte del trabajo de [matiserv](https://github.com/matiserv/action-hdmi-sync-box). Licencia MIT, ver [LICENSE](LICENSE).
Proyecto independiente, sin relación con Action, LSC ni Sony.
