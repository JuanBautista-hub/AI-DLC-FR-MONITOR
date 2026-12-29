# language: es
Característica: Transporte compartido al regresar a Terminal
  Escenario: Consumidores simultáneos
    Dado el transporte de retorno con dos consumidores
    Entonces existe una sola conexión física de retorno
    Cuando llega un cambio al transporte de retorno
    Entonces ambos consumidores reciben el cambio de retorno

  Escenario: Salir de una vista no desconecta las demás
    Dado el transporte de retorno con dos consumidores
    Cuando se retira el primer consumidor de retorno
    Entonces existe una sola conexión física de retorno
    Cuando llega un cambio al transporte de retorno
    Entonces el segundo consumidor recibe el cambio de retorno

  Escenario: Cambio de space sin eventos tardíos
    Dado el transporte de retorno con dos consumidores
    Cuando el transporte de retorno cambia a beta
    Entonces la conexión anterior de retorno está cerrada
    Y existe una sola conexión física de retorno
    Cuando llega un cambio tardío del space anterior de retorno
    Entonces ningún consumidor recibe el cambio tardío de retorno
