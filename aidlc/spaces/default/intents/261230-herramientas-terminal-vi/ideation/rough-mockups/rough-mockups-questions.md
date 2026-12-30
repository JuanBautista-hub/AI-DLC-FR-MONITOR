# Rough Mockups & Concept Visualization — Questions

## Q1. [Diseño] ¿Cuáles son los puntos de entrada y vistas clave del operador para estas mejoras?

La ventana flotante actual de terminal del agente vive dentro de `/app/terminal`, y el botón "Revisar artefacto" abre artefactos del visor; necesito confirmar las vistas implicadas.

- A. La ventana flotante de la terminal del agente en `/app/terminal` (header, barra de comandos y xterm), con el botón de inicio/menú de launchers y el botón "Revisar artefacto" en el header.
- B. Una vista nueva dedicada de terminal/lanzadores separada de la ventana flotante actual.
- C. La vista de intents/actividad (donde se ven los gates) como punto principal, con acceso al artefacto.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (La ventana flotante de la terminal del agente en /app/terminal, manteniendo el header, la barra de comandos y el área de xterm con los nuevos controles).

## Q2. [Diseño] ¿Cuál es el flujo feliz principal que quieres para el operador?

Define el recorrido de extremo a extremo que deben reflejar los bocetos.

- A. Abrir `/app/terminal` → pulsar inicio → elegir un launcher permitido → el backend valida y abre la sesión → la terminal muestra la sesión → el chip de estado muestra CPU/RAM → cuando el agente espera respuesta aparece el aviso → el operador responde con un clic.
- B. Primero revisar el artefacto desde el header y luego iniciar la terminal.
- C. Otro orden (especificar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Flujo feliz completo: abrir /app/terminal → pulsar inicio → elegir launcher permitido → abrir sesión → ver chip CPU/RAM → recibir aviso cuando el agente espera → responder con un clic).

## Q3. [Diseño] ¿Qué jerarquía de información debe tener el header de la terminal?

Orienta la disposición de estado, contexto AI-DLC y controles en el header.

- A. Título y estado (CPU/RAM) a la izquierda; chips de Gate y contexto AI-DLC al centro; controles de ventana y "Revisar artefacto" a la derecha.
- B. Chips de Gate y "Revisar artefacto" primero; luego estado; controles al final.
- C. Mantener el header actual y añadir solo el chip de estado y un botón "Revisar artefacto", sin chips de Gate.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Título y chip de estado CPU/RAM a la izquierda; chips de Gate y contexto AI-DLC al centro; controles de ventana y botón "Revisar artefacto" a la derecha).

## Q4. [Diseño] ¿Qué patrones visuales y sistema de diseño existentes hay que respetar?

El proyecto ya usa Tailwind + Font Awesome y componentes Angular; quiero confirmar si esas son las guías a seguir.

- A. Tailwind + Font Awesome local, clases `btn` existentes, tema claro/oscuro, textos de UI en español, componentes Angular standalone con signals.
- B. Introducir un sistema de diseño nuevo o una librería de componentes externa.
- C. Sin guías definidas.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Tailwind + Font Awesome local, clases btn existentes, tema claro/oscuro, textos en español y componentes Angular standalone con signals).

## Q5. [Diseño] ¿Qué factores de dispositivo y tamaño hay que soportar?

Acota los bocetos de layout y estados responsive.

- A. Solo escritorio en Windows con Chrome/Edge; ventana flotante redimensionable y minimizable; no hace falta móvil.
- B. Escritorio y móvil/tablet con diseño responsive.
- C. Solo pantalla completa / maximizada.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Solo escritorio en Windows con Chrome/Edge; ventana flotante redimensionable y minimizable).

## Q6. [Diseño] ¿Qué requisitos de accesibilidad se deben cumplir?

Define el nivel de accesibilidad que deben anotar los bocetos.

- A. WCAG 2.1 AA como línea base: navegación por teclado, foco visible, contraste, roles/etiquetas ARIA y estados que no dependen solo del color.
- B. Solo lo básico: teclado y etiquetas, sin auditoría WCAG formal.
- C. Sin requisitos de accesibilidad definidos.
- D. No aplica.
- X. Other (please specify)

[Answer]: A (WCAG 2.1 AA como línea base: navegación por teclado, foco visible, contraste, roles/etiquetas ARIA y estados que no dependan solo del color).

## Q7. [Diseño] ¿Cómo deben comportarse el aviso de "esperando tu respuesta" y los chips de Gate?

Concreta el estado visible cuando el agente espera una respuesta del operador.

- A. Aviso visible en el header o barra con estado accesible (`aria-live`) y un chip por Gate pendiente; el botón "Revisar artefacto" abre el artefacto asociado.
- B. Solo un indicador visual sin chip por Gate; el botón abre el artefacto.
- C. Solo texto en el área de la terminal, sin botón en el header.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Aviso visible en el header/barra con aria-live, un chip por Gate pendiente y botón "Revisar artefacto" que abre el archivo asociado).

## Q8. [Diseño] ¿Cómo deben presentarse la búsqueda, enlaces de rutas y exportar buffer en xterm, y el historial/último launcher?

Ubica los controles de productividad y de lanzadores en la interfaz.

- A. Búsqueda en barra superior del xterm; rutas clicables en la salida; exportar buffer desde el menú de la ventana; historial y último launcher dentro del menú de inicio.
- B. Controles en una barra lateral separada.
- C. Solo atajos de teclado, sin controles visibles.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Búsqueda en barra superior del xterm, rutas clicables en la salida, exportar buffer desde el menú de la ventana, e historial/último launcher dentro del menú de inicio).

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
