# Feasibility & Constraints — Preguntas de Clarificación

## Q1. [Arquitectura] Integraciones existentes: ¿qué backend reutilizamos y qué no tocamos?

A. Reutilizar los endpoints actuales (`/api/file`, `/api/stage`, `/api/ai/analyze`) y los servicios de IA existentes; no tocar el motor `aidlc`.
B. Además se permiten endpoints de backend nuevos (p. ej. para versiones/diff), pero el motor `aidlc` no se modifica.
C. Se permite modificar el motor `aidlc` si hace falta.
D. Not yet defined
X. Other (please specify)

[Answer]:b

## Q2. [Arquitectura] "Comparar Cambios": ¿de dónde salen las versiones previas de una etapa?

A. Del historial de git del proyecto (el árbol `aidlc/` está versionado).
B. De snapshots que el visor guarde en disco al guardar/cambiar (requiere endpoint nuevo).
C. No hace falta historial completo; basta comparar etapas distintas (p. ej. Construcción vs Operación) leyendo sus archivos.
D. Not yet defined
X. Other (please specify)

[Answer]:a

## Q3. [Arquitectura] Librerías nuevas: ¿se permiten dependencias npm ligeras?

A. Sí, añadir librerías ligeras (p. ej. un parser Markdown y/o una librería de diff con licencia permisiva).
B. Preferir implementación propia sin nuevas dependencias (extender el renderer actual).
C. Solo librerías ya presentes (mermaid, xterm, @angular/cdk).
D. Not yet defined
X. Other (please specify)

[Answer]:a

## Q4. [Arquitectura] Parsing de Markdown: el renderer actual es propio y limitado. ¿Cómo evolucionamos el parseo?

A. Mantener el renderer propio y extenderlo (índice por encabezados, contadores de invariantes, anclas).
B. Adoptar una librería de Markdown estándar para una vista previa fiel.
C. No importa; decidirlo en Diseño.
D. Not yet defined
X. Other (please specify)

[Answer]:B

## Q5. [Producto] Cumplimiento y datos: ¿hay requisitos regulatorios o de datos (PII, residencia, auditoría)?

A. Ninguno: herramienta local, sin datos regulatorios.
B. Sí, hay requisitos (especifícalos).
C. Not applicable
X. Other (please specify)

[Answer]:A

## Q6. [Gestión] Restricciones de equipo, presupuesto o calendario.

A. Un solo desarrollador, sin fecha límite; entregas incrementales por fase.
B. Hay una fecha o presupuesto que condiciona el alcance.
C. Not applicable
X. Other (please specify)

[Answer]:A

## Q7. [Gestión] Bloqueadores organizativos (change freeze, prioridades en competencia).

A. Ninguno.
B. Sí, hay un bloqueo (especifícalo).
C. Not applicable
X. Other (please specify)

[Answer]:A

## Q8. [Gestión] Servicios cloud/AWS en uso y perfil técnico del equipo.

A. No aplica: solo local en `127.0.0.1`, sin AWS ni cloud; equipo conoce Angular/TypeScript/Node.
B. Sí hay servicios cloud/AWS (especifícalos).
C. Not applicable
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: se permiten endpoints de backend nuevos; el motor `aidlc` no se modifica.
- Q2: el historial de versiones para "Comparar Cambios" sale del git del proyecto.
- Q3: se permiten librerías npm ligeras (parser Markdown y/o diff con licencia permisiva).
- Q4: adoptar una librería de Markdown estándar para una vista previa fiel.
- Q5: sin requisitos regulatorios ni de datos; herramienta local.
- Q6: un solo desarrollador, sin fecha límite; entregas incrementales por fase.
- Q7: sin bloqueadores organizativos.
- Q8: solo local en 127.0.0.1, sin AWS ni cloud; equipo conoce Angular/TypeScript/Node.

- Looks correct
- Request changes

[Answer]: Looks correct
