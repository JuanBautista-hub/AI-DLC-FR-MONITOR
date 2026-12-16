# language: es
@archivo-terminal
Característica: Archivos junto a la terminal
  Para trabajar sin perder cambios ni acceder a archivos restringidos
  Como persona que utiliza el visor
  Quiero abrir y editar archivos de la sesión y el archivo seleccionado

  Escenario: Recuperación tras eliminar el original
    Dado que «notas.md» tiene cambios locales sin cambio externo
    Y el guardado falla
    Cuando rescato el borrador en otra ruta
    Entonces solo existe la copia con el texto local

  Escenario: Reiniciar la terminal mantiene las ediciones del trabajo activo
    Dado una herramienta de edición del agente completa la modificación de «notas.md»
    Cuando reinicio el proceso de terminal
    Entonces «notas.md» aparece como archivo del agente

  Escenario: No hay archivo disponible
    Dado que no hay archivo seleccionado ni archivos atribuidos al agente
    Cuando consulto los archivos de la terminal
    Entonces se muestra «No hay ningún archivo seleccionado»

  Escenario: Selección del visor y edición del agente son fuentes distintas
    Dado que el visor selecciona «notas.md»
    Y una herramienta de edición del agente completa la modificación de «codigo.ts»
    Cuando consulto los archivos de la terminal
    Entonces «notas.md» aparece como selección del visor
    Y «codigo.ts» aparece como archivo del agente

  Escenario: El watcher no acredita autoría
    Dado que el watcher detecta un cambio en «externo.md»
    Cuando consulto los archivos de la terminal
    Entonces «externo.md» no aparece como archivo del agente

  Escenario: Acciones disponibles sobre un archivo permitido
    Dado que está abierto el archivo permitido «notas.md»
    Cuando consulto sus acciones
    Entonces puedo ver, editar, guardar, recargar, descartar y copiar la ruta
    Y puedo analizar el archivo y preguntar sobre él con IA

  Escenario: Cancelar un cambio de archivo conserva la edición
    Dado que «notas.md» tiene cambios locales sin cambio externo
    Cuando intento abrir otro archivo y cancelo
    Entonces «notas.md» y su edición local permanecen intactos

  Escenario: Un conflicto impide sobrescribir los cambios externos
    Dado que «notas.md» tiene cambios locales y cambios externos
    Cuando intento guardar o cambiar de archivo
    Entonces solo se ofrecen recargar descartando, guardar como copia o cancelar
    Y el contenido externo no se sobrescribe

  Escenario: Un fallo de guardado no pierde la edición
    Dado que «notas.md» tiene cambios locales sin cambio externo
    Y el guardado falla
    Cuando intento guardar antes de cambiar de archivo
    Entonces «notas.md» y su edición local permanecen intactos
    Y se muestra una alerta con el error

  Escenario: Guardar copia requiere confirmación para un destino existente
    Dado que «notas.md» tiene cambios locales y cambios externos
    Cuando guardo una copia en un destino permitido existente
    Entonces se solicita confirmación antes de sobrescribir el destino
    Y el archivo original no se sobrescribe

  Esquema del escenario: Se rechazan rutas restringidas y archivos binarios
    Dado que intento abrir o copiar en «<ruta>»
    Cuando se comprueba el acceso al archivo
    Entonces se deniega el acceso y se muestra un mensaje claro

    Ejemplos:
      | ruta                 |
      | ../fuera.md          |
      | .git/config          |
      | node_modules/a.txt   |
      | .env.local           |
      | privada.pem          |
      | privada.key          |
      | id_rsa.pub           |
      | credentials.json     |
      | secrets.txt          |
      | enlace-fuera/a.txt   |
      | imagen-binaria.dat   |
