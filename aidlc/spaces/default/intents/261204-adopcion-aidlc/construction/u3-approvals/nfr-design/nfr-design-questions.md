# NFR Design — U3 (u3-approvals)

Diseño de los patrones NFR de la vista de aprobaciones. Ajusta cada `[Answer]:`.

## Q1. [Architecture] Cómo se implementa el tope de 100 decisiones del historial

Decidiste que el historial muestra las 100 decisiones más recientes y que el resto queda accesible bajo demanda. Hoy no hay por dónde: el contrato C1 declara `GET /api/approvals/history` sin `limit`/`offset`, el diseño funcional de esta unidad solo contempla los estados vacío, carga, éxito y error (sin estado parcial ni control para pedir más), y ninguna de las cuatro unidades del plan es dueña del backend (todas son de tipo `ui`). Los mockups, en cambio, sí prevén el «historial parcial».

A. **Con carga bajo demanda**: el historial muestra las 100 más recientes y ofrece un control para pedir más; hay que añadir `limit`/`offset` al contrato C1, el estado parcial y ese control al diseño funcional de U3, y asignar la modificación del backend a una unidad con dueño.
B. **Tope del servidor sin acceso bajo demanda**: el backend devuelve como máximo las 100 decisiones más recientes y la vista no ofrece «ver más»; se ajusta el texto del requisito NFR4.2 y el estado «historial parcial» de los mockups.
X. Other (please specify)

[Answer]:a

## Q2. [Architecture] Componentes lógicos y dominios de fallo

La vista tiene dos listas (pendientes e historial) y abre el visor de documentos de U2 (`DocumentViewerComponent`, contrato C4). Hay que fijar el aislamiento entre ellas y el radio de impacto de un fallo.

A. Cada lista es un componente aislado con su propio ciclo de carga y error; el fallo de una lista no afecta a la otra ni al shell de navegación; `DocumentViewerComponent` queda aislado por C4 y su error no bloquea el panel; el historial se monta en modo solo lectura.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:a

## Q3. [DevSecOps] Diseño de seguridad de la vista de aprobaciones

Esta vista abre documentos del workspace y muestra decisiones del flujo. La revisión dejó cinco huecos: el contenido renderizado no está declarado como saneado, el confinamiento de rutas se daba por cubierto sin nombrar el mecanismo ni al dueño, la frontera de origen del servicio no está registrada, el alcance de los datos se apoyaba en un supuesto de «único workspace» que el repositorio desmiente (la raíz se puede cambiar en caliente), y faltaban las declaraciones explícitas de autenticación, uso del token de escritura y cumplimiento.

A. Defensa en profundidad en cuatro capas: **cliente** (el visor de U2 sanea Markdown/HTML y mantiene Mermaid en `securityLevel: strict`; U3 no renderiza contenido por su cuenta), **servidor** (los endpoints mantienen la comprobación de origen `sameOrigin` y el confinamiento de rutas con el mecanismo ya existente en el repositorio, `resolveSafe`), **datos** (solo lectura, sin autenticación para esta vista, sin usar ni persistir el token de escritura, sin requisitos de cumplimiento en una herramienta local) y **alcance** (las listas cubren la raíz activa; al cambiar de raíz, el panel se recarga).
B. Otra política (describir).
X. Other (please specify)

[Answer]:a
