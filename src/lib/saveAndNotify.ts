// Once persistence succeeds, notification failure must not invite a duplicate submission.
export async function saveAndNotify(save: () => Promise<void>, notify: () => Promise<unknown>): Promise<boolean> {
    await save();
    try {
        await notify();
        return true;
    } catch {
        return false;
    }
}
