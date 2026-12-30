import { RouteGuideEntry } from './help-guide.model';

export const COMMERCIAL_ROUTE_GUIDES: RouteGuideEntry[] = [
  {
    prefix: '/sells/create',
    guide: {
      key: 'sell-create',
      title: 'Cómo registrar una venta',
      subtitle: 'Armá el ticket, calculá el vuelto y actualizá el stock.',
      steps: [
        {
          title: 'Elegí cliente y forma de pago',
          description: 'Podés dejar consumidor final o seleccionar un cliente, y elegir cómo te paga (solo informativo).',
          icon: 'person',
          selector: '.customer-card'
        },
        {
          title: 'Agregá productos al ticket',
          description: 'Seleccioná el producto, revisá su stock disponible y precio vigente, y sumalo al ticket.',
          icon: 'add_shopping_cart',
          selector: '.product-card'
        },
        {
          title: 'Revisá el ticket y finalizá',
          description: 'Verificá el total; si paga en efectivo podés ingresar con cuánto abona para ver el vuelto al instante.',
          icon: 'point_of_sale',
          selector: '.ticket-card'
        }
      ]
    }
  },
  {
    prefix: '/sells',
    guide: {
      key: 'sells',
      title: 'Historial de ventas',
      subtitle: 'Consultá tus ventas registradas o abrí el punto de venta.',
      steps: [
        {
          title: 'Abrí el punto de venta',
          description: 'Tocá acá para registrar una nueva venta y descontar automáticamente el stock.',
          icon: 'add_shopping_cart',
          selector: '.btn-create-sale'
        },
        {
          title: 'Métricas rápidas',
          description: 'Visualizá el total vendido, cantidad de operaciones, unidades y ticket promedio.',
          icon: 'trending_up',
          selector: '.kpi-grid'
        },
        {
          title: 'Buscá o anulá ventas',
          description: 'Filtrá por cliente, producto o SKU, o anulá una venta para devolver las unidades al stock.',
          icon: 'receipt',
          selector: '.table-card'
        }
      ]
    }
  },
  {
    prefix: '/budgets/create',
    guide: {
      key: 'budget-create',
      title: 'Cómo armar un presupuesto en PDF',
      subtitle: 'Prepará una propuesta clara lista para enviar al cliente.',
      steps: [
        {
          title: 'Datos del cliente y concepto',
          description: 'Escribí el nombre del cliente (o elegilo de las sugerencias) y una descripción opcional.',
          icon: 'person',
          selector: '.budget-card'
        },
        {
          title: 'Agregá los artículos',
          description: 'Elegí productos del catálogo para traer su precio vigente, o escribí artículos de texto libre.',
          icon: 'playlist_add',
          selector: '.items-card'
        },
        {
          title: 'Guardá o descargá el PDF',
          description: 'Revisá el total presupuestado y guardá o descargá el PDF listo para compartir por WhatsApp.',
          icon: 'picture_as_pdf',
          selector: '.summary-card'
        }
      ]
    }
  },
  {
    prefix: '/budgets',
    guide: {
      key: 'budgets',
      title: 'Presupuestos',
      subtitle: 'Creá, consultá y descargá presupuestos en PDF.',
      steps: [
        {
          title: 'Creá un nuevo presupuesto',
          description: 'Iniciá un presupuesto desde cero usando los precios vigentes de tu catálogo o ítems libres.',
          icon: 'add',
          selector: '.header-actions'
        },
        {
          title: 'Historial de presupuestos',
          description: 'Buscá presupuestos guardados, volvé a descargar el PDF o eliminá los que ya no necesites.',
          icon: 'receipt_long',
          selector: '.table-card'
        }
      ]
    }
  },
  {
    prefix: '/purchases',
    guide: {
      key: 'purchases',
      title: 'Cómo registrar una compra',
      subtitle: 'Seguí estos pasos para registrar el ingreso de mercadería.',
      steps: [
        {
          title: 'Elegí producto, proveedor y costos',
          description: 'Seleccioná el producto y el proveedor (podés crearlos directo desde el botón +), cargá el costo unitario y las unidades.',
          icon: 'inventory_2',
          selector: '.purchase-form',
          tip: 'Si dejás el precio de venta vacío, se conserva el precio actual del producto.'
        },
        {
          title: 'Registrá el ingreso al stock',
          description: 'Confirmá la compra para sumar las unidades al inventario y actualizar el precio de venta si cargaste uno nuevo.',
          icon: 'add_shopping_cart',
          selector: '.purchase-form .submit-button'
        },
        {
          title: 'Consultá o anulá compras',
          description: 'En el historial podés revisar todas las compras registradas y anular una si necesitás revertir el stock.',
          icon: 'history',
          selector: '.history-card'
        }
      ]
    }
  },
  {
    prefix: '/prices',
    guide: {
      key: 'prices',
      title: 'Cómo manejar tu lista de precios',
      subtitle: 'Actualizá precios de venta de forma manual o usando el margen.',
      steps: [
        {
          title: 'Publicá un precio nuevo',
          description: 'Elegí el producto, escribí el precio final que querés cobrar o cargá el costo de referencia para calcularlo automáticamente con su margen.',
          icon: 'sell',
          selector: '.price-form-card',
          tip: 'Cada publicación reemplaza el precio vigente sin perder el historial.'
        },
        {
          title: 'Controlá la cobertura del catálogo',
          description: 'Acá ves cuántos productos ya tienen un precio vigente listo para usar en ventas y presupuestos.',
          icon: 'check_circle_outline',
          selector: '.coverage-badge'
        },
        {
          title: 'Revisá el historial',
          description: 'Consultá los precios anteriores, costos de referencia y cuál es el precio activo actual de cada producto.',
          icon: 'history',
          selector: '.history-card'
        }
      ]
    }
  },
  {
    prefix: '/restock',
    guide: {
      key: 'restock',
      title: 'Cómo usar la lista de reposición',
      subtitle: 'Reemplazá el papelito del mayorista y convertilo en compra.',
      steps: [
        {
          title: 'Creá o elegí una lista',
          description: 'Armá una lista nueva para tu próximo pedido al proveedor o seleccioná una abierta.',
          icon: 'add',
          selector: '.title-row > button'
        },
        {
          title: 'Anotá faltantes rápido',
          description: 'Agregá productos del catálogo o texto libre con la cantidad que necesitás reponer.',
          icon: 'playlist_add',
          selector: '.quick-add-form'
        },
        {
          title: 'Traé stock bajo o convertí en compra',
          description: 'Podés traer automáticamente los productos con poco stock, y cuando termines convertir los tildados en una compra real.',
          icon: 'shopping_cart_checkout',
          selector: '.detail-actions'
        },
        {
          title: 'Tildá y cargá costos en el mayorista',
          description: 'A medida que conseguís cada artículo, tildalo y completá la cantidad y el costo unitario real.',
          icon: 'checklist',
          selector: '.items-list'
        }
      ]
    }
  }
];
