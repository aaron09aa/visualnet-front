export function hasAdminRole(user: { app_metadata?: Record<string, unknown> } | null): boolean {
    return user?.app_metadata?.role === 'admin';
}
