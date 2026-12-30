import { createCrudListGuide, createDetailGuide, RouteGuideEntry } from './help-guide.model';

export const CATALOG_ROUTE_GUIDES: RouteGuideEntry[] = [
  {
    prefix: '/products/detail',
    guide: createDetailGuide(
      'product-detail',
      'Cargar o editar producto',
      'Cargá un producto individual o importá varios desde Excel.',
      'el producto',
      [
        {
          title: 'Importá o exportá desde Excel',
          description: 'Si tenés muchos productos, descargá el modelo Excel y subí todo tu catálogo de una sola vez.',
          icon: 'cloud',
          selector: '.card-file'
        }
      ]
    )
  },
  {
    prefix: '/products',
    guide: createCrudListGuide(
      'products',
      'Cómo organizar tu catálogo',
      'Mantené tus productos ordenados y fáciles de encontrar.',
      'productos',
      'add',
      'También podés buscar desde cualquier pantalla con Ctrl + K.'
    )
  },
  {
    prefix: '/suppliers/detail',
    guide: createDetailGuide('supplier-detail', 'Cargar o editar proveedor', 'Guardá el nombre y contacto de tu proveedor.', 'el proveedor')
  },
  {
    prefix: '/suppliers',
    guide: createCrudListGuide('suppliers', 'Gestión de proveedores', 'Administrá tus proveedores mayoristas y sus datos de contacto.', 'proveedores', 'shopping_bag')
  },
  {
    prefix: '/customers/detail',
    guide: createDetailGuide('customer-detail', 'Cargar o editar cliente', 'Guardá el nombre y contacto de tu cliente.', 'el cliente')
  },
  {
    prefix: '/customers',
    guide: createCrudListGuide('customers', 'Gestión de clientes', 'Guardá tus clientes frecuentes para ventas y presupuestos.', 'clientes', 'person_add')
  },
  {
    prefix: '/brands/detail',
    guide: createDetailGuide('brand-detail', 'Cargar o editar marcas', 'Podés añadir una o hasta 10 marcas a la vez.', 'la marca')
  },
  {
    prefix: '/brands',
    guide: createCrudListGuide('brands', 'Gestión de marcas', 'Organizá las marcas de tus productos.', 'marcas', 'local_offer')
  },
  {
    prefix: '/categories/detail',
    guide: createDetailGuide('category-detail', 'Cargar o editar categorías', 'Podés añadir una o hasta 10 categorías a la vez.', 'la categoría')
  },
  {
    prefix: '/categories',
    guide: createCrudListGuide('categories', 'Gestión de categorías', 'Clasificá tus productos para encontrarlos más fácil.', 'categorías', 'category')
  }
];
