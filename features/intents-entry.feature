# language: es
Característica: Entrada y navegación de la experiencia Intents
  Escenario: La ruta raíz conduce a Intents en Angular
    Dado una petición local a la ruta raíz
    Cuando el servidor resuelve la página inicial
    Entonces la respuesta redirige a "/app/intents"
