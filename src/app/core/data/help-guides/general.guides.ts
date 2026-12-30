import { ModuleGuide, RouteGuideEntry } from './help-guide.model';

export const GENERAL_GUIDE: ModuleGuide = {
  key: 'general',
  title: 'Guía rápida del sistema',
  subtitle: 'Un recorrido corto por los accesos principales.',
  steps: [
    {
      title: 'Menú lateral',
      description: 'Desde acá accedés al catálogo, ventas, compras, lista de reposición y presupuestos.',
      icon: 'menu',
      selector: 'app-sidebar nav'
    },
    {
      title: 'Búsqueda global',
      description: 'Encontrá cualquier producto, cliente o proveedor sin cambiar de pantalla.',
      icon: 'search',
      selector: '.btn-search-trigger',
      tip: 'Atajo rápido: Ctrl + K.'
    },
    {
      title: 'Tu perfil y configuración',
      description: 'Desde tu avatar podés ver tu perfil de Peak Auth, cambiar el tema o abrir la configuración del negocio.',
      icon: 'account_circle',
      selector: '.profile-trigger'
    }
  ]
};

export const SYSTEM_ROUTE_GUIDES: RouteGuideEntry[] = [
  {
    prefix: '/profile',
    guide: {
      key: 'profile',
      title: 'Tu perfil y preferencias',
      subtitle: 'Consultá tu cuenta de Peak Auth y personalizá la aplicación.',
      steps: [
        {
          title: 'Datos de tu cuenta',
          description: 'Acá ves tu nombre, correo, roles y el estado de tu sesión autenticada con Peak Auth.',
          icon: 'account_circle',
          selector: '.profile-card'
        },
        {
          title: 'Gestioná tu cuenta en Peak Auth',
          description: 'Si necesitás cambiar tu contraseña o datos personales, abrí el portal de Peak Auth desde este botón.',
          icon: 'open_in_new',
          selector: '.account-link'
        }
      ]
    }
  },
  {
    prefix: '/settings',
    guide: {
      key: 'settings',
      title: 'Configuración del negocio',
      subtitle: 'Personalizá los datos de presupuestos y alertas de stock.',
      steps: [
        {
          title: 'Datos de presupuestos e inventario',
          description: 'Ajustá teléfono, dirección, validez del PDF, umbral de alerta de stock bajo y margen por defecto.',
          icon: 'settings',
          selector: '.settings-card'
        },
        {
          title: 'Guardá los cambios',
          description: 'Al guardar, los nuevos valores se aplican automáticamente en alertas, productos nuevos y PDFs.',
          icon: 'save',
          selector: '.save-actions'
        }
      ]
    }
  }
];
