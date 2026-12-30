export interface ModuleGuideStep {
  title: string;
  description: string;
  icon: string;
  selector?: string;
  tip?: string;
}

export interface ModuleGuide {
  key: string;
  title: string;
  subtitle: string;
  steps: ModuleGuideStep[];
}

export interface RouteGuideEntry {
  prefix: string;
  guide: ModuleGuide;
}

export function createCrudListGuide(
  key: string,
  title: string,
  subtitle: string,
  entityPlural: string,
  icon: string,
  tip?: string
): ModuleGuide {
  return {
    key,
    title,
    subtitle,
    steps: [
      {
        title: `Creá o exportá ${entityPlural}`,
        description: 'Usá el botón de nuevo registro (atajo N), exportá a Excel/CSV o elegí qué columnas ver.',
        icon,
        selector: '.header-actions-left'
      },
      {
        title: `Filtrá ${entityPlural} al instante`,
        description: 'Escribí en el buscador para encontrar cualquier registro sin recorrer toda la lista.',
        icon: 'search',
        selector: '.search',
        tip
      },
      {
        title: 'Editá o eliminá registros',
        description: 'Desde la tabla podés editar datos, seleccionar varios ítems a la vez o eliminar los que ya no necesites.',
        icon: 'table_rows',
        selector: '.mat-elevation-z8'
      }
    ]
  };
}

export function createDetailGuide(
  key: string,
  title: string,
  subtitle: string,
  entityName: string,
  extraSteps: ModuleGuideStep[] = []
): ModuleGuide {
  return {
    key,
    title,
    subtitle,
    steps: [
      ...extraSteps,
      {
        title: `Completá los datos de ${entityName}`,
        description: 'Llená los campos obligatorios marcados con asterisco (*) y los datos opcionales que quieras guardar.',
        icon: 'edit',
        selector: '.card-form'
      },
      {
        title: 'Guardá o cancelá',
        description: 'Confirmá con Guardar cuando termines, o presioná Esc para volver al listado sin guardar.',
        icon: 'save',
        selector: '.form-actions-row'
      }
    ]
  };
}
