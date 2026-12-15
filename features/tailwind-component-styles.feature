# language: es
Característica: Estilos de componentes con Tailwind
  Como persona que mantiene el visor
  quiero que los componentes Angular usen solo clases utilitarias de Tailwind
  para no mantener CSS propio duplicado dentro de cada componente

  Escenario: Ningún componente declara CSS propio
    Dado que los componentes Angular están en "src/app"
    Cuando reviso los archivos "*.component.ts"
    Entonces ningún componente declara "styles", "styleUrl" ni "styleUrls"
