export const ACCESS_TOKEN = 'Access';

export const SEEN_GUIDES_KEY = 'libreria_seen_guides';

export const GUIDES_DISABLED_KEY = 'libreria_guides_disabled';

export const ROLES = {
    OWNER: 'OWNER',
    ADMIN: 'ADMIN',
    USER: 'USER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALLOWED_ROLES: string[] = [
    ROLES.OWNER,
    ROLES.ADMIN,
    ROLES.USER,
];

export const ROLE_LABELS: Record<string, string> = {
    [ROLES.OWNER]: 'Propietario',
    [ROLES.ADMIN]: 'Administrador',
    [ROLES.USER]: 'Usuario',
};

export function getRoleLabel(role: string): string {
    return ROLE_LABELS[role] ?? role;
}

export function getPrimaryRoleLabel(roles: string[]): string {
    if (roles.includes(ROLES.OWNER)) return ROLE_LABELS[ROLES.OWNER];
    if (roles.includes(ROLES.ADMIN)) return ROLE_LABELS[ROLES.ADMIN];
    return ROLE_LABELS[ROLES.USER];
}

export interface PaymentMethodOption {
    value: string;
    label: string;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
    { value: 'cash', label: 'Efectivo' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'mercadopago', label: 'Mercado Pago' },
    { value: 'card', label: 'Tarjeta' },
];

export function getPaymentMethodLabel(method?: string): string {
    return PAYMENT_METHODS.find(m => m.value === method)?.label ?? 'Efectivo';
}
