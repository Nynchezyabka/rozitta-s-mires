export function missingSaveFunction(message: string) {
  return /k_save_box_checked/i.test(message) && /schema cache|could not find|does not exist/i.test(message);
}
export const UPDATE_STORAGE = "Хранилище этой копии приложения не обновлено: отсутствует защищённое сохранение сундука. Нужно применить обновление 0013_box_revision_guard.sql; фото и список пока остаются в черновике.";